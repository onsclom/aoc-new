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
  // part2 - Ultra-optimized recursive solution
  const stepsToSolveMachines = [];
  let machineNum = 1;
  for (const machine of machines) {
    console.log(`solving machine ${machineNum++}...`);
    const stepsToSolve = (() => {
      const numButtons = machine.buttons.length;
      const goals = machine.part2Goal;

      // Build coverage info for optimization
      const buttonCoverage = machine.buttons.map((b) => new Set(b));
      const indexToButtons = new Map<number, number[]>();
      for (let i = 0; i < goals.length; i++) {
        indexToButtons.set(i, []);
      }
      for (let bIdx = 0; bIdx < numButtons; bIdx++) {
        for (const idx of machine.buttons[bIdx]!) {
          indexToButtons.get(idx)!.push(bIdx);
        }
      }

      // Sort buttons by criticality (rarest indices first)
      const buttonOrder = Array.from({ length: numButtons }, (_, i) => i).sort(
        (a, b) => {
          const minFreqA = Math.min(
            ...machine.buttons[a]!.map(
              (idx) => indexToButtons.get(idx)!.length,
            ),
          );
          const minFreqB = Math.min(
            ...machine.buttons[b]!.map(
              (idx) => indexToButtons.get(idx)!.length,
            ),
          );
          if (minFreqA !== minFreqB) return minFreqA - minFreqB;
          return machine.buttons[b]!.length - machine.buttons[a]!.length;
        },
      );

      let bestSolution = Infinity;
      const cache = new Map<string, number>();

      function solveRecursive(
        bIdx: number,
        remaining: number[],
        steps: number,
      ): number {
        if (steps >= bestSolution) return Infinity;

        if (bIdx >= buttonOrder.length) {
          if (remaining.every((v) => v === 0)) {
            console.log(`Found solution with ${steps} steps!`);
            bestSolution = Math.min(bestSolution, steps);
            return 0;
          }
          if (bIdx === buttonOrder.length && steps < 100) {
            console.log(
              `Failed at end, remaining: ${remaining.filter((v) => v > 0)}`,
            );
          }
          return Infinity;
        }

        // Create cache key
        const key = `${bIdx}:${remaining.join(",")}`;
        if (cache.has(key)) {
          return cache.get(key)!;
        }

        const buttonIdx = buttonOrder[bIdx]!;
        const button = machine.buttons[buttonIdx]!;

        // Find constraints
        let maxPossible = Math.min(...button.map((i) => remaining[i]!));
        if (maxPossible <= 0) {
          if (bIdx < 3)
            console.log(`Button ${buttonIdx} skipped (maxPossible=0)`);
          const result = solveRecursive(bIdx + 1, remaining, steps);
          cache.set(key, result);
          return result;
        }

        let minRequired = 0;
        // Check if this button is last chance for any index
        for (const idx of button) {
          if (remaining[idx]! > 0) {
            let hasLaterButton = false;
            for (
              let futureIdx = bIdx + 1;
              futureIdx < buttonOrder.length;
              futureIdx++
            ) {
              if (machine.buttons[buttonOrder[futureIdx]!]!.includes(idx)) {
                hasLaterButton = true;
                break;
              }
            }
            if (!hasLaterButton) {
              minRequired = Math.max(minRequired, remaining[idx]!);
            }
          }
        }

        if (minRequired > maxPossible) {
          if (bIdx < 5)
            console.log(
              `Button ${buttonIdx}: impossible - min ${minRequired} > max ${maxPossible}`,
            );
          cache.set(key, Infinity);
          return Infinity;
        }

        // If forced to use exact amount
        if (minRequired === maxPossible) {
          const newRemaining = remaining.slice();
          for (const idx of button) {
            newRemaining[idx]! -= minRequired;
          }
          const result =
            minRequired +
            solveRecursive(bIdx + 1, newRemaining, steps + minRequired);
          cache.set(key, result);
          return result;
        }

        // Smart value selection
        const testValues = new Set<number>();

        // Always test boundaries
        testValues.add(minRequired);
        testValues.add(maxPossible);

        // Test values where indices reach 0
        for (const idx of button) {
          const val = remaining[idx]!;
          if (val > minRequired && val < maxPossible) {
            testValues.add(val);
          }
        }

        // If range is huge, use binary search approach
        if (maxPossible - minRequired > 50) {
          // Try a few strategic points
          const mid = Math.floor((minRequired + maxPossible) / 2);
          testValues.add(mid);
          testValues.add(Math.floor((minRequired + mid) / 2));
          testValues.add(Math.floor((mid + maxPossible) / 2));
        } else if (maxPossible - minRequired <= 10) {
          // Small range, try all
          for (let v = minRequired; v <= maxPossible; v++) {
            testValues.add(v);
          }
        }

        // Try values in descending order (greedy bias)
        const sortedValues = Array.from(testValues).sort((a, b) => b - a);

        if (bIdx < 3) {
          console.log(
            `Button ${buttonIdx}: trying values ${sortedValues.slice(0, 10).join(", ")}... (${sortedValues.length} total)`,
          );
          console.log(`  Remaining: ${remaining}`);
          console.log(`  Min: ${minRequired}, Max: ${maxPossible}`);
        }

        let best = Infinity;
        for (const uses of sortedValues) {
          const newRemaining = remaining.slice();
          for (const idx of button) {
            newRemaining[idx]! -= uses;
          }

          // Quick feasibility check using lower bound
          let lowerBound = 0;
          for (let i = 0; i < newRemaining.length; i++) {
            if (newRemaining[i]! > 0) {
              const buttonsForIdx = indexToButtons
                .get(i)!
                .filter((b) => buttonOrder.indexOf(b) > bIdx);
              if (buttonsForIdx.length === 0) {
                lowerBound = Infinity;
                break;
              }
              // Optimistic: assume best button can be used maximally
              const maxCoverage = Math.max(
                ...buttonsForIdx.map((b) => machine.buttons[b]!.length),
              );
              lowerBound += Math.ceil(newRemaining[i]! / maxCoverage);
            }
          }

          if (steps + uses + lowerBound >= bestSolution) continue;

          const subResult = solveRecursive(
            bIdx + 1,
            newRemaining,
            steps + uses,
          );
          if (subResult !== Infinity) {
            best = Math.min(best, uses + subResult);
          }
        }

        cache.set(key, best);
        return best;
      }

      console.log(`Starting with goals: ${goals}`);
      console.log(`Button order: ${buttonOrder}`);
      console.log(
        `Buttons: ${buttonOrder.map((i) => `[${machine.buttons[i]!.join(",")}]`).join(" ")}`,
      );

      const result = solveRecursive(0, goals.slice(), 0);
      console.log(
        `Final result: ${result === Infinity ? "No solution" : bestSolution}`,
      );
      return result === Infinity ? Infinity : bestSolution;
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
