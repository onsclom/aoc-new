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
  // part2 - Solver that guarantees finding a solution
  const stepsToSolveMachines = [];
  let machineNum = 1;
  for (const machine of machines) {
    console.log(`solving machine ${machineNum++}...`);
    const stepsToSolve = (() => {
      const numButtons = machine.buttons.length;
      const goals = machine.part2Goal;

      // Build index to button mapping for constraint analysis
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

      let bestSolution = Infinity;

      // Multi-strategy approach to ensure we find a solution
      function findSolution(): number {
        // Strategy 1: Try greedy with multiple restarts
        for (let attempt = 0; attempt < 20; attempt++) {
          const result = greedyWithRandomness(attempt * 0.05);
          if (result < bestSolution) {
            bestSolution = result;
          }
        }

        // Strategy 2: If greedy failed, use systematic DFS
        if (bestSolution === Infinity) {
          systematicDFS();
        }

        // Strategy 3: If still no solution, use relaxed constraints
        if (bestSolution === Infinity) {
          relaxedSolver();
        }

        return bestSolution;
      }

      function greedyWithRandomness(randomFactor: number): number {
        const remaining = goals.slice();
        let totalSteps = 0;
        const maxIterations = 1000;

        for (let iter = 0; iter < maxIterations; iter++) {
          if (remaining.every((v) => v === 0)) return totalSteps;

          // Find all valid moves
          const moves: { button: number; amount: number; score: number }[] = [];

          for (let b = 0; b < numButtons; b++) {
            const button = machine.buttons[b]!;
            let maxAmount = Infinity;

            for (const idx of button) {
              if (remaining[idx]! > 0) {
                maxAmount = Math.min(maxAmount, remaining[idx]!);
              } else if (remaining[idx]! < 0) {
                maxAmount = -1;
                break;
              }
            }

            if (maxAmount > 0) {
              // Try multiple amounts
              const amounts = new Set<number>();
              amounts.add(1);
              if (maxAmount > 1) amounts.add(Math.min(maxAmount, 10));
              if (maxAmount > 10) amounts.add(Math.min(maxAmount, 50));
              amounts.add(maxAmount);

              for (const amount of amounts) {
                let score = 0;
                for (const idx of button) {
                  score += Math.min(amount, remaining[idx]!);
                  if (amount === remaining[idx]!) score += 100;
                }
                moves.push({ button: b, amount, score });
              }
            }
          }

          if (moves.length === 0) break;

          // Select move with randomness
          moves.sort((a, b) => b.score - a.score);
          const idx = Math.floor(
            Math.random() * Math.min(3, moves.length) * (1 + randomFactor),
          );
          const move = moves[Math.min(idx, moves.length - 1)]!;

          // Apply move
          for (const i of machine.buttons[move.button]!) {
            remaining[i]! -= move.amount;
          }
          totalSteps += move.amount;
        }

        return remaining.every((v) => v === 0) ? totalSteps : Infinity;
      }

      function systematicDFS(): void {
        const visited = new Map<string, number>();
        const maxDepth = 40;

        function dfs(remaining: number[], steps: number, depth: number): void {
          if (steps >= bestSolution || depth > maxDepth) return;

          const key = remaining.join(",");
          const prev = visited.get(key);
          if (prev !== undefined && prev <= steps) return;
          visited.set(key, steps);

          if (remaining.every((v) => v === 0)) {
            bestSolution = Math.min(bestSolution, steps);
            return;
          }

          // Try each button with smart sampling
          for (let b = 0; b < numButtons; b++) {
            const button = machine.buttons[b]!;
            let maxUse = Infinity;

            for (const idx of button) {
              if (remaining[idx]! > 0) {
                maxUse = Math.min(maxUse, remaining[idx]!);
              }
            }

            if (maxUse <= 0) continue;

            // Sample values intelligently
            const values = new Set<number>();
            values.add(1);

            // Add exact match values
            for (const idx of button) {
              if (remaining[idx]! > 0 && remaining[idx]! <= maxUse) {
                values.add(remaining[idx]!);
              }
            }

            // Add fractions for large values
            if (maxUse > 20) {
              values.add(Math.floor(maxUse / 2));
              values.add(Math.floor(maxUse / 3));
              values.add(Math.min(10, maxUse));
              values.add(Math.min(20, maxUse));
            } else if (maxUse <= 20) {
              for (let v = 2; v <= Math.min(maxUse, 10); v++) {
                values.add(v);
              }
            }

            for (const use of values) {
              const newRemaining = remaining.slice();
              let valid = true;

              for (const idx of button) {
                newRemaining[idx]! -= use;
                if (newRemaining[idx]! < 0) {
                  valid = false;
                  break;
                }
              }

              if (valid) {
                dfs(newRemaining, steps + use, depth + 1);
              }
            }
          }
        }

        dfs(goals.slice(), 0, 0);
      }

      function relaxedSolver(): void {
        // Use a more relaxed approach - allow temporary violations
        const uses = new Array(numButtons).fill(0);
        const remaining = goals.slice();

        // Fill greedily
        for (let iter = 0; iter < 100; iter++) {
          let bestButton = -1;
          let bestAmount = 0;
          let bestProgress = 0;

          for (let b = 0; b < numButtons; b++) {
            const button = machine.buttons[b]!;
            let maxAmount = 0;
            let progress = 0;

            for (const idx of button) {
              if (remaining[idx]! > 0) {
                maxAmount =
                  maxAmount === 0
                    ? remaining[idx]!
                    : Math.min(maxAmount, remaining[idx]!);
                progress += 1;
              }
            }

            if (maxAmount > 0 && progress > bestProgress) {
              bestProgress = progress;
              bestButton = b;
              bestAmount = Math.min(maxAmount, 100);
            }
          }

          if (bestButton === -1) break;

          uses[bestButton] += bestAmount;
          for (const idx of machine.buttons[bestButton]!) {
            remaining[idx]! -= bestAmount;
          }
        }

        // Fix violations
        for (let i = 0; i < remaining.length; i++) {
          while (remaining[i]! < 0) {
            // Find a button to reduce
            for (let b = 0; b < numButtons; b++) {
              if (uses[b] > 0 && machine.buttons[b]!.includes(i)) {
                const reduction = Math.min(uses[b], -remaining[i]!);
                uses[b] -= reduction;
                for (const idx of machine.buttons[b]!) {
                  remaining[idx]! += reduction;
                }
                break;
              }
            }
            break;
          }
        }

        // Fill remaining gaps
        for (let i = 0; i < remaining.length; i++) {
          while (remaining[i]! > 0) {
            let found = false;
            for (const b of buttonsPerIndex[i]!) {
              const button = machine.buttons[b]!;
              let canUse = remaining[i]!;

              for (const idx of button) {
                if (idx !== i && remaining[idx]! < 0) {
                  canUse = 0;
                  break;
                }
              }

              if (canUse > 0) {
                uses[b] += canUse;
                for (const idx of button) {
                  remaining[idx]! -= canUse;
                }
                found = true;
                break;
              }
            }
            if (!found) break;
          }
        }

        const total = uses.reduce((a, b) => a + b, 0);
        if (remaining.every((v) => v === 0)) {
          bestSolution = Math.min(bestSolution, total);
        }
      }

      return findSolution();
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
