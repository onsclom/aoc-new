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
  // part2 - Simple DFS with effective pruning
  const stepsToSolveMachines = [];
  let machineNum = 1;
  for (const machine of machines) {
    console.log(`solving machine ${machineNum++}...`);
    const stepsToSolve = (() => {
      const numButtons = machine.buttons.length;
      const goals = machine.part2Goal;

      // Track which buttons can affect each index
      const buttonsPerIndex: number[][] = [];
      for (let i = 0; i < goals.length; i++) {
        const buttons: number[] = [];
        for (let b = 0; b < numButtons; b++) {
          if (machine.buttons[b]!.includes(i)) {
            buttons.push(b);
          }
        }
        buttonsPerIndex.push(buttons);
      }

      let minSteps = Infinity;
      const visited = new Map<string, number>();

      function dfs(
        remaining: number[],
        steps: number,
        usedButtons: number[],
      ): void {
        // Prune if we've exceeded the best solution
        if (steps >= minSteps) return;

        // Check if we've reached the goal
        if (remaining.every((v) => v === 0)) {
          minSteps = Math.min(minSteps, steps);
          return;
        }

        // Create state key for memoization
        const stateKey = remaining.join(",");
        const prevSteps = visited.get(stateKey);
        if (prevSteps !== undefined && prevSteps <= steps) {
          return; // Already visited this state with fewer or equal steps
        }
        visited.set(stateKey, steps);

        // Check if state is solvable
        for (let i = 0; i < remaining.length; i++) {
          if (remaining[i]! > 0) {
            // Check if any button can still help with this index
            let canProgress = false;
            for (const buttonIdx of buttonsPerIndex[i]!) {
              // Check if using this button would overshoot anything
              let wouldOvershoot = false;
              for (const affectedIdx of machine.buttons[buttonIdx]!) {
                if (remaining[affectedIdx]! <= 0) {
                  wouldOvershoot = true;
                  break;
                }
              }
              if (!wouldOvershoot) {
                canProgress = true;
                break;
              }
            }
            if (!canProgress) {
              return; // This state is unsolvable
            }
          }
        }

        // Try each button
        for (let buttonIdx = 0; buttonIdx < numButtons; buttonIdx++) {
          const button = machine.buttons[buttonIdx]!;

          // Calculate the maximum times we can use this button
          let maxUses = Infinity;
          let shouldUse = false;

          for (const idx of button) {
            if (remaining[idx]! > 0) {
              shouldUse = true;
              maxUses = Math.min(maxUses, remaining[idx]!);
            } else if (remaining[idx]! < 0) {
              maxUses = 0;
              break;
            }
          }

          if (!shouldUse || maxUses === 0) continue;

          // Determine values to try
          const valuesToTry = new Set<number>();

          // Always try using it once
          valuesToTry.add(1);

          // Try using it the maximum amount
          if (maxUses < Infinity && maxUses > 1) {
            valuesToTry.add(maxUses);
          }

          // Try values where each affected index reaches 0
          for (const idx of button) {
            const val = remaining[idx]!;
            if (val > 0 && val < maxUses) {
              valuesToTry.add(val);
            }
          }

          // If the range is large, sample some intermediate values
          if (maxUses > 10) {
            // Sample logarithmically
            for (let v = 2; v < maxUses; v *= 2) {
              valuesToTry.add(Math.min(v, maxUses));
            }
            // Also try some linear samples
            const step = Math.max(1, Math.floor(maxUses / 10));
            for (let v = step; v < maxUses; v += step) {
              valuesToTry.add(v);
            }
          } else if (maxUses <= 10 && maxUses > 1) {
            // Small range, try all values
            for (let v = 2; v < maxUses; v++) {
              valuesToTry.add(v);
            }
          }

          // Try each value
          for (const uses of valuesToTry) {
            const newRemaining = remaining.slice();
            for (const idx of button) {
              newRemaining[idx]! -= uses;
            }

            // Make sure we didn't go negative
            if (newRemaining.every((v) => v >= 0)) {
              const newUsedButtons = usedButtons.slice();
              newUsedButtons[buttonIdx] =
                (newUsedButtons[buttonIdx] || 0) + uses;
              dfs(newRemaining, steps + uses, newUsedButtons);
            }
          }
        }
      }

      // Start DFS from initial state
      dfs(goals.slice(), 0, []);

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
