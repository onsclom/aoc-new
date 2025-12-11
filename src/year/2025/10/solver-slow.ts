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

// Solve each machine
for (const machine of machines) {
  console.log("Solving machine...");

  const numButtons = machine.buttons.length;
  const goals = machine.part2Goal;

  // Build button coverage info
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

  // Find a solution using iterative refinement
  function findSolution(): number {
    // Start with a greedy approximation
    const buttonUses = new Array(numButtons).fill(0);
    const remaining = goals.slice();

    // Phase 1: Greedy fill
    let changed = true;
    while (changed && remaining.some(v => v > 0)) {
      changed = false;

      // Find button that makes most progress
      for (let b = 0; b < numButtons; b++) {
        const button = machine.buttons[b]!;

        // Calculate safe uses
        let safeUses = Infinity;
        for (const idx of button) {
          if (remaining[idx]! > 0) {
            safeUses = Math.min(safeUses, remaining[idx]!);
          } else if (remaining[idx]! === 0) {
            continue;
          } else {
            safeUses = 0;
            break;
          }
        }

        if (safeUses > 0) {
          // Use conservatively
          const uses = Math.min(safeUses, Math.max(1, Math.floor(safeUses / 2)));
          buttonUses[b] += uses;
          for (const idx of button) {
            remaining[idx]! -= uses;
          }
          changed = true;
        }
      }
    }

    console.log(`After greedy: remaining = ${remaining.filter(v => v > 0).length} indices`);

    // Phase 2: Solve remaining with backtracking
    function solveRemaining(rem: number[], uses: number[], depth: number): boolean {
      if (depth > 50) return false; // Limit depth

      if (rem.every(v => v === 0)) return true;

      // Find index with fewest button options
      let minOptions = Infinity;
      let targetIdx = -1;
      for (let i = 0; i < rem.length; i++) {
        if (rem[i]! > 0) {
          const options = buttonsPerIndex[i]!.filter(b => {
            // Check if button can be used
            for (const idx of machine.buttons[b]!) {
              if (idx !== i && rem[idx]! <= 0) return false;
            }
            return true;
          });
          if (options.length < minOptions) {
            minOptions = options.length;
            targetIdx = i;
          }
        }
      }

      if (targetIdx === -1) return true; // All done
      if (minOptions === 0) return false; // No valid buttons

      // Try buttons for this index
      const validButtons = buttonsPerIndex[targetIdx]!.filter(b => {
        for (const idx of machine.buttons[b]!) {
          if (rem[idx]! < 0) return false;
        }
        return true;
      });

      for (const b of validButtons) {
        const button = machine.buttons[b]!;

        // Calculate uses needed
        let maxUses = rem[targetIdx]!;
        for (const idx of button) {
          if (idx !== targetIdx && rem[idx]! >= 0) {
            maxUses = Math.min(maxUses, rem[idx]!);
          }
        }

        // Try different amounts
        const amounts = [maxUses];
        if (maxUses > 10) {
          amounts.push(Math.floor(maxUses / 2));
          amounts.push(Math.floor(maxUses / 3));
        }

        for (const amount of amounts) {
          if (amount <= 0) continue;

          const newRem = rem.slice();
          const newUses = uses.slice();

          newUses[b] += amount;
          for (const idx of button) {
            newRem[idx]! -= amount;
          }

          if (newRem.every(v => v >= 0)) {
            if (solveRemaining(newRem, newUses, depth + 1)) {
              // Copy back the uses
              for (let i = 0; i < numButtons; i++) {
                uses[i] = newUses[i];
              }
              return true;
            }
          }
        }
      }

      return false;
    }

    // Try to solve remaining
    if (!solveRemaining(remaining, buttonUses, 0)) {
      console.log("Backtracking failed, trying different approach...");

      // Reset and try pure DFS with sampling
      const bestSolution = { steps: Infinity, uses: [] as number[] };

      function dfs(rem: number[], uses: number[], steps: number, depth: number): void {
        if (depth > 30 || steps >= bestSolution.steps) return;

        if (rem.every(v => v === 0)) {
          if (steps < bestSolution.steps) {
            bestSolution.steps = steps;
            bestSolution.uses = uses.slice();
          }
          return;
        }

        // Try each button
        for (let b = 0; b < numButtons; b++) {
          const button = machine.buttons[b]!;

          let maxUse = Infinity;
          let shouldTry = false;
          for (const idx of button) {
            if (rem[idx]! > 0) {
              shouldTry = true;
              maxUse = Math.min(maxUse, rem[idx]!);
            }
          }

          if (!shouldTry || maxUse === 0) continue;

          // Sample values to try
          const values = new Set<number>();
          values.add(1);
          if (maxUse > 1) values.add(Math.min(maxUse, 10));
          if (maxUse > 10) values.add(Math.min(maxUse, 50));
          if (maxUse > 50) values.add(Math.min(maxUse, 100));

          for (const use of values) {
            const newRem = rem.slice();
            const newUses = uses.slice();

            let valid = true;
            for (const idx of button) {
              newRem[idx]! -= use;
              if (newRem[idx]! < 0) {
                valid = false;
                break;
              }
            }

            if (valid) {
              newUses[b] += use;
              dfs(newRem, newUses, steps + use, depth + 1);
            }
          }
        }
      }

      dfs(goals.slice(), new Array(numButtons).fill(0), 0, 0);

      if (bestSolution.steps < Infinity) {
        return bestSolution.steps;
      }
    }

    // Calculate total steps
    return buttonUses.reduce((a, b) => a + b, 0);
  }

  const result = findSolution();
  console.log(`Part 2: ${result}`);
}
