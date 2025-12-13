import * as a from "@utils";
import input from "./input.txt";

const lines = input.trim().split("\n");

const machines = lines.map((line) => {
  const [goal, ...extra] = line.split(" ");
  const parsedGoal = goal!
    .slice(1, -1)
    .split("")
    .map((cur) => cur === "#");
  const buttons = extra.slice(0, -1);
  const parsedButtons = buttons.map((button) =>
    button.slice(1, -1).split(",").map(Number),
  );

  const part2Goal = extra[extra.length - 1]!.slice(1, -1)
    .split(",")
    .map(Number);

  return {
    goal: parsedGoal,
    buttons: parsedButtons,
    part2Goal,
  };
});

{
  // part1
  const stepsToSolveMachines = [];
  for (const machine of machines) {
    const stepsToSolve = (() => {
      const toExplore = [{ state: machine.goal.slice().fill(false), steps: 0 }];
      const seen = new Set<string>();

      while (toExplore.length > 0) {
        const current = toExplore.shift()!;

        for (const button of machine.buttons) {
          const newState = current.state.slice();
          for (const idx of button) {
            newState[idx] = !newState[idx];
          }

          if (newState.every((val, idx) => val === machine.goal[idx])) {
            return current.steps + 1;
          }

          const stateString = newState.map((val) => (val ? "1" : "0")).join("");
          if (!seen.has(stateString)) {
            toExplore.push({ state: newState, steps: current.steps + 1 });
            seen.add(stateString);
          }
        }
      }
      return Infinity;
    })();
    stepsToSolveMachines.push(stepsToSolve);
  }
  console.log(`part1: ${a.sum(stepsToSolveMachines)}`);
}

{
  const part2Machines = machines.map((machine) => ({
    buttons: machine.buttons,
    goal: machine.part2Goal,
  }));

  const minStepsToSolveMachine = a.createCachedFunction(
    (machine: (typeof part2Machines)[number]): number => {
      if (machine.goal.every((val) => val === 0)) {
        return 0;
      }

      const buttons = machine.buttons;
      const goalParities = machine.goal.map((val) => val % 2);

      const buttonCombinationAmount = 2 ** buttons.length;
      const buttonCombinationsAreCorrectParity: number[][][] = [];
      for (let i = 0; i < buttonCombinationAmount; i++) {
        const currentCombination: number[][] = [];
        for (let index = 0; index < buttons.length; index++) {
          const bitIs1 = (i & (1 << index)) !== 0;
          if (bitIs1) {
            currentCombination.push(buttons[index]!);
          }
        }
        buttonCombinationsAreCorrectParity.push(currentCombination);
      }

      const validButtonCombinations: number[][][] =
        buttonCombinationsAreCorrectParity.filter((buttons) => {
          const state = machine.goal.slice().fill(0);
          for (const button of buttons) {
            for (const idx of button) {
              state[idx] = state[idx] ? 0 : 1;
            }
          }
          const equalsGoal = state.every(
            (val, idx) => val === goalParities[idx],
          );
          return equalsGoal;
        });

      const possibleSolutions = [];
      for (const combination of validButtonCombinations) {
        let runningTotal = machine.goal.slice(); // every number is even
        for (const button of combination) {
          for (const idx of button) {
            runningTotal[idx]!--;
          }
        }
        const parityButtonAmount = combination.length;
        if (runningTotal.some((val) => val < 0)) {
          continue;
        }
        const dividedTotals = runningTotal.map((val) => val / 2);
        const stepsToSolveHalf = minStepsToSolveMachine({
          buttons: machine.buttons,
          goal: dividedTotals,
        });
        possibleSolutions.push(stepsToSolveHalf * 2 + parityButtonAmount);
      }

      if (possibleSolutions.length === 0) {
        return Infinity;
      }

      return Math.min(...possibleSolutions);
    },
  );

  let buttonPresses = 0;
  for (const m of part2Machines) {
    const steps = minStepsToSolveMachine(m);
    buttonPresses += steps;
    console.log(`steps for machine: ${steps}`);
  }
}
