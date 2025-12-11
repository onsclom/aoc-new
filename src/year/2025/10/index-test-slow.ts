import * as a from "@utils";
import input from "./test-slow.txt";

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
  // part2 - Meet-in-the-middle approach for efficiency
  const stepsToSolveMachines = [];
  let machineNum = 1;
  for (const machine of machines) {
    console.log(`solving machine ${machineNum++}...`);
    const stepsToSolve = (() => {
      const numButtons = machine.buttons.length;
      const goals = machine.part2Goal;

      // Meet in the middle approach
      const mid = Math.floor(numButtons / 2);
      const firstHalf = machine.buttons.slice(0, mid);
      const secondHalf = machine.buttons.slice(mid);

      // Generate all possible states from first half
      const firstStates = new Map<string, number>();

      function generateFirstHalf(
        idx: number,
        state: number[],
        steps: number,
      ): void {
        if (idx === firstHalf.length) {
          const key = state.join(",");
          const existing = firstStates.get(key);
          if (existing === undefined || steps < existing) {
            firstStates.set(key, steps);
          }
          return;
        }

        const button = firstHalf[idx]!;

        // Calculate max uses for this button
        let maxUses = Infinity;
        for (const i of button) {
          maxUses = Math.min(maxUses, goals[i]!);
        }

        // Try different number of uses (sample strategically)
        const valuesToTry = new Set<number>([0]);

        // Add critical values
        for (const i of button) {
          const val = Math.min(goals[i]!, maxUses);
          if (val > 0) valuesToTry.add(val);
        }

        // If range is large, sample some intermediate values
        if (maxUses > 20) {
          for (
            let v = Math.floor(maxUses / 4);
            v <= maxUses;
            v += Math.floor(maxUses / 4)
          ) {
            valuesToTry.add(Math.min(v, maxUses));
          }
        } else {
          for (let v = 1; v <= Math.min(maxUses, 20); v++) {
            valuesToTry.add(v);
          }
        }

        for (const uses of valuesToTry) {
          const newState = state.slice();
          for (const i of button) {
            newState[i]! += uses;
            if (newState[i]! > goals[i]!) {
              return; // Prune if exceeds goal
            }
          }
          generateFirstHalf(idx + 1, newState, steps + uses);
        }
      }

      // Generate all states from first half
      generateFirstHalf(0, new Array(goals.length).fill(0), 0);

      let minSteps = Infinity;

      // For each state from second half, find matching first half
      function searchSecondHalf(
        idx: number,
        contribution: number[],
        steps: number,
      ): void {
        if (steps >= minSteps) return; // Prune

        if (idx === secondHalf.length) {
          // Calculate what first half needs to contribute to reach goal
          const firstNeeded = goals.map((g, i) => g - contribution[i]!);

          // Check if all values are non-negative
          if (firstNeeded.some((v) => v < 0)) return;

          const key = firstNeeded.join(",");
          const firstSteps = firstStates.get(key);
          if (firstSteps !== undefined) {
            minSteps = Math.min(minSteps, steps + firstSteps);
          }
          return;
        }

        const button = secondHalf[idx]!;

        // Calculate max uses for this button
        let maxUses = Infinity;
        for (const i of button) {
          maxUses = Math.min(maxUses, goals[i]! - contribution[i]!);
        }

        if (maxUses < 0) return; // Can't use this button

        // Try different number of uses
        const valuesToTry = new Set<number>([0]);

        // Add critical values
        for (const i of button) {
          const remaining = goals[i]! - contribution[i]!;
          if (remaining > 0 && remaining <= maxUses) {
            valuesToTry.add(remaining);
          }
        }

        // Sample if range is large
        if (maxUses > 20) {
          for (
            let v = Math.floor(maxUses / 4);
            v <= maxUses;
            v += Math.floor(maxUses / 4)
          ) {
            valuesToTry.add(Math.min(v, maxUses));
          }
        } else {
          for (let v = 1; v <= Math.min(maxUses, 20); v++) {
            valuesToTry.add(v);
          }
        }

        for (const uses of valuesToTry) {
          const newContribution = contribution.slice();
          for (const i of button) {
            newContribution[i]! += uses;
            if (newContribution[i]! > goals[i]!) {
              break; // Skip if would exceed
            }
          }

          // Only continue if valid
          if (newContribution.every((c, i) => c <= goals[i]!)) {
            searchSecondHalf(idx + 1, newContribution, steps + uses);
          }
        }
      }

      // Start with zero contribution from second half
      const initialContribution = new Array(goals.length).fill(0);
      searchSecondHalf(0, initialContribution, 0);

      return minSteps;
    })();
    stepsToSolveMachines.push(stepsToSolve);
  }
  console.log(`part2: ${a.sum(stepsToSolveMachines)}`);
}

// try recursive solution later maybe?
// function stepsToSolveMachine(
//   machine: (typeof machines)[0],
//   state: boolean[],
//   steps: number,
// ): number {
//   // base case: is state equal to goal?
//   if (state.every((val, idx) => val === machine.goal[idx])) {
//     return steps;
//   }
// }
