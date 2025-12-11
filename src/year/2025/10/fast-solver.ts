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

// Solve the machine
const machine = machines[0]!;
const numButtons = machine.buttons.length;
const goals = machine.part2Goal;

console.log("Fast solver starting...");

// Strategy: Use multiple random restarts with intelligent local search
function solve(): number {
  let globalBest = Infinity;
  let bestUses: number[] = [];

  // Try multiple strategies in parallel
  const strategies = [
    () => greedyWithRandomization(0.1),
    () => greedyWithRandomization(0.3),
    () => greedyWithRandomization(0.5),
    () => targetFocusedSearch(),
    () => balancedSearch(),
  ];

  for (let attempt = 0; attempt < 100; attempt++) {
    for (const strategy of strategies) {
      const result = strategy();
      if (result.success && result.steps < globalBest) {
        globalBest = result.steps;
        bestUses = result.uses;
        console.log(`Found solution with ${globalBest} steps (attempt ${attempt})`);
      }
    }

    if (globalBest < Infinity) {
      // We found at least one solution, try to improve it
      const improved = localSearch(bestUses);
      if (improved.steps < globalBest) {
        globalBest = improved.steps;
        bestUses = improved.uses;
        console.log(`Improved to ${globalBest} steps`);
      }
      break;
    }
  }

  return globalBest;
}

// Greedy with randomization
function greedyWithRandomization(randomness: number): { success: boolean; steps: number; uses: number[] } {
  const remaining = goals.slice();
  const uses = new Array(numButtons).fill(0);
  let steps = 0;
  let iterations = 0;

  while (remaining.some(v => v > 0) && iterations < 1000) {
    iterations++;

    // Find all valid moves
    const validMoves: { button: number; amount: number; score: number }[] = [];

    for (let b = 0; b < numButtons; b++) {
      const button = machine.buttons[b]!;

      let maxAmount = Infinity;
      let hasPositive = false;
      for (const idx of button) {
        if (remaining[idx]! > 0) {
          hasPositive = true;
          maxAmount = Math.min(maxAmount, remaining[idx]!);
        } else if (remaining[idx]! < 0) {
          maxAmount = 0;
          break;
        }
      }

      if (hasPositive && maxAmount > 0) {
        // Try different amounts
        const amounts = [1];
        if (maxAmount > 1) amounts.push(Math.min(maxAmount, 5));
        if (maxAmount > 5) amounts.push(Math.min(maxAmount, 10));
        if (maxAmount > 10) amounts.push(Math.min(maxAmount, 20));
        if (maxAmount > 20) amounts.push(Math.min(maxAmount, 50));
        if (maxAmount > 50) amounts.push(maxAmount);

        for (const amount of amounts) {
          // Score based on progress
          let score = 0;
          for (const idx of button) {
            if (remaining[idx]! > 0) {
              score += Math.min(amount, remaining[idx]!);
              // Bonus for exactly reaching target
              if (amount === remaining[idx]!) score += 10;
            }
          }

          validMoves.push({ button: b, amount, score });
        }
      }
    }

    if (validMoves.length === 0) break;

    // Select move based on score with some randomness
    validMoves.sort((a, b) => b.score - a.score);

    let selectedMove;
    if (Math.random() < randomness && validMoves.length > 1) {
      // Random selection from top moves
      const topMoves = validMoves.slice(0, Math.min(5, validMoves.length));
      selectedMove = topMoves[Math.floor(Math.random() * topMoves.length)]!;
    } else {
      // Best move
      selectedMove = validMoves[0]!;
    }

    // Apply the move
    uses[selectedMove.button] += selectedMove.amount;
    for (const idx of machine.buttons[selectedMove.button]!) {
      remaining[idx]! -= selectedMove.amount;
    }
    steps += selectedMove.amount;
  }

  const success = remaining.every(v => v === 0);
  return { success, steps, uses };
}

// Focus on hardest targets first
function targetFocusedSearch(): { success: boolean; steps: number; uses: number[] } {
  const remaining = goals.slice();
  const uses = new Array(numButtons).fill(0);
  let steps = 0;

  // Sort indices by number of buttons that can affect them
  const indexDifficulty: { index: number; buttonCount: number }[] = [];
  for (let i = 0; i < goals.length; i++) {
    let count = 0;
    for (let b = 0; b < numButtons; b++) {
      if (machine.buttons[b]!.includes(i)) count++;
    }
    indexDifficulty.push({ index: i, buttonCount: count });
  }
  indexDifficulty.sort((a, b) => a.buttonCount - b.buttonCount);

  // Try to satisfy constraints in order of difficulty
  for (const { index } of indexDifficulty) {
    while (remaining[index]! > 0) {
      // Find best button for this index
      let bestButton = -1;
      let bestAmount = 0;
      let bestCost = Infinity;

      for (let b = 0; b < numButtons; b++) {
        if (!machine.buttons[b]!.includes(index)) continue;

        const button = machine.buttons[b]!;
        let maxAmount = remaining[index]!;

        // Check constraints
        for (const idx of button) {
          if (idx !== index) {
            const slack = remaining[idx]!;
            if (slack < 0) {
              maxAmount = 0;
              break;
            }
            maxAmount = Math.min(maxAmount, remaining[idx]! + (remaining[idx]! > 0 ? 0 : remaining[index]!));
          }
        }

        if (maxAmount > 0) {
          // Cost is number of indices affected negatively
          let cost = 0;
          for (const idx of button) {
            if (idx !== index && remaining[idx]! <= 0) {
              cost++;
            }
          }

          if (cost < bestCost || (cost === bestCost && maxAmount > bestAmount)) {
            bestCost = cost;
            bestButton = b;
            bestAmount = maxAmount;
          }
        }
      }

      if (bestButton === -1) break;

      // Apply the best move
      const amount = Math.min(bestAmount, Math.max(1, Math.floor(bestAmount / 2)));
      uses[bestButton] += amount;
      for (const idx of machine.buttons[bestButton]!) {
        remaining[idx]! -= amount;
      }
      steps += amount;
    }
  }

  const success = remaining.every(v => v === 0);
  return { success, steps, uses };
}

// Balanced approach
function balancedSearch(): { success: boolean; steps: number; uses: number[] } {
  const remaining = goals.slice();
  const uses = new Array(numButtons).fill(0);
  let steps = 0;

  while (remaining.some(v => v > 0) && steps < 10000) {
    // Find button that reduces variance the most
    let bestButton = -1;
    let bestAmount = 0;
    let bestVarianceReduction = -Infinity;

    for (let b = 0; b < numButtons; b++) {
      const button = machine.buttons[b]!;

      let maxAmount = Infinity;
      for (const idx of button) {
        if (remaining[idx]! > 0) {
          maxAmount = Math.min(maxAmount, remaining[idx]!);
        } else if (remaining[idx]! < 0) {
          maxAmount = 0;
          break;
        }
      }

      if (maxAmount > 0) {
        // Try different amounts and calculate variance reduction
        for (const amount of [1, Math.min(5, maxAmount), Math.min(10, maxAmount), maxAmount]) {
          if (amount <= 0 || amount > maxAmount) continue;

          const newRemaining = remaining.slice();
          for (const idx of button) {
            newRemaining[idx]! -= amount;
          }

          if (newRemaining.every(v => v >= 0)) {
            // Calculate variance reduction
            const oldVariance = variance(remaining.filter(v => v > 0));
            const newVariance = variance(newRemaining.filter(v => v > 0));
            const reduction = oldVariance - newVariance;

            if (reduction > bestVarianceReduction) {
              bestVarianceReduction = reduction;
              bestButton = b;
              bestAmount = amount;
            }
          }
        }
      }
    }

    if (bestButton === -1) break;

    uses[bestButton] += bestAmount;
    for (const idx of machine.buttons[bestButton]!) {
      remaining[idx]! -= bestAmount;
    }
    steps += bestAmount;
  }

  const success = remaining.every(v => v === 0);
  return { success, steps, uses };
}

function variance(arr: number[]): number {
  if (arr.length === 0) return 0;
  const mean = arr.reduce((a, b) => a + b, 0) / arr.length;
  return arr.reduce((sum, x) => sum + (x - mean) ** 2, 0) / arr.length;
}

// Local search to improve a solution
function localSearch(initialUses: number[]): { steps: number; uses: number[] } {
  const uses = initialUses.slice();
  let improved = true;

  while (improved) {
    improved = false;

    // Try reducing each button use
    for (let b = 0; b < numButtons; b++) {
      if (uses[b] === 0) continue;

      // Check if we can reduce this button's use
      const button = machine.buttons[b]!;
      let canReduce = 1;

      // Find how much we can reduce
      const remaining = goals.slice();
      for (let b2 = 0; b2 < numButtons; b2++) {
        for (const idx of machine.buttons[b2]!) {
          remaining[idx]! -= uses[b2]!;
        }
      }

      // Check if all affected indices have slack
      for (const idx of button) {
        if (remaining[idx]! !== 0) {
          canReduce = 0;
          break;
        }
      }

      if (canReduce > 0) {
        uses[b] -= canReduce;
        improved = true;
      }
    }
  }

  const steps = uses.reduce((a, b) => a + b, 0);
  return { steps, uses };
}

// Run the solver
const result = solve();
console.log(`Solution: ${result}`);
