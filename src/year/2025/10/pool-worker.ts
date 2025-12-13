import { createCachedFunction } from "@utils";

type Machine = {
  buttons: number[][];
  goal: number[];
};

type WorkerMessage = {
  id: number;
  machine: Machine;
};

const minStepsToSolveMachine = createCachedFunction(
  (machine: Machine): number => {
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
      let runningTotal = machine.goal.slice();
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

self.onmessage = (event: MessageEvent<WorkerMessage>) => {
  const { id, machine } = event.data;
  const steps = minStepsToSolveMachine(machine);
  self.postMessage({ id, steps });
};
