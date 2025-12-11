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

// Solve the challenging machine
const machine = machines[0]!;
const numButtons = machine.buttons.length;
const goals = machine.part2Goal;

console.log("Solving challenging machine...");
console.log("Goals:", goals);
console.log("Buttons:", machine.buttons);

// This is essentially solving: A * x = b
// where A is the button matrix, x is the uses vector, b is the goals
// We need non-negative integer solutions

let bestSolution = Infinity;

// Use iterative deepening with aggressive sampling
function iterativeDeepening(): number {
  // Try increasing depth limits until we find a solution
  for (let maxDepth = 10; maxDepth <= 50; maxDepth += 5) {
    console.log(`Trying with max depth ${maxDepth}...`);

    const result = depthLimitedSearch(goals.slice(), 0, maxDepth, new Map());
    if (result < Infinity) {
      console.log(`Found solution with ${result} steps at depth ${maxDepth}`);
      return result;
    }
  }
  return Infinity;
}

function depthLimitedSearch(
  remaining: number[],
  steps: number,
  depthLeft: number,
  memo: Map<string, number>
): number {
  if (remaining.every(v => v === 0)) {
    return steps;
  }

  if (depthLeft === 0) {
    return Infinity;
  }

  if (steps >= bestSolution) {
    return Infinity;
  }

  // Memoization
  const key = `${depthLeft}:${remaining.join(",")}`;
  if (memo.has(key)) {
    return memo.get(key)!;
  }

  let best = Infinity;

  // Try each button
  for (let b = 0; b < numButtons; b++) {
    const button = machine.buttons[b]!;

    // Calculate max uses
    let maxUses = Infinity;
    let canUse = false;
    for (const idx of button) {
      if (remaining[idx]! > 0) {
        canUse = true;
        maxUses = Math.min(maxUses, remaining[idx]!);
      }
    }

    if (!canUse || maxUses === 0) continue;

    // Generate values to try
    const valuesToTry = new Set<number>();

    // Always try small values
    valuesToTry.add(1);
    if (maxUses >= 2) valuesToTry.add(2);
    if (maxUses >= 5) valuesToTry.add(5);
    if (maxUses >= 10) valuesToTry.add(10);

    // Try values that exactly reach some index
    for (const idx of button) {
      if (remaining[idx]! > 0 && remaining[idx]! <= maxUses) {
        valuesToTry.add(remaining[idx]!);
      }
    }

    // For large values, try fractions
    if (maxUses > 20) {
      valuesToTry.add(20);
      valuesToTry.add(Math.floor(maxUses / 2));
      valuesToTry.add(Math.floor(maxUses / 3));
      valuesToTry.add(Math.floor(maxUses / 4));
      valuesToTry.add(Math.floor(maxUses / 5));
      valuesToTry.add(Math.floor(maxUses / 10));

      // Try values around common divisors of the targets
      for (const idx of button) {
        if (remaining[idx]! > 20) {
          const target = remaining[idx]!;
          // Try to get close to half, third, quarter of target
          for (const frac of [2, 3, 4, 5]) {
            const candidate = Math.floor(target / frac);
            if (candidate > 0 && candidate <= maxUses) {
              valuesToTry.add(candidate);
            }
          }
        }
      }
    }

    // Limit the number of values we try per button
    const sortedValues = Array.from(valuesToTry).sort((a, b) => b - a);
    const limitedValues = sortedValues.slice(0, Math.min(sortedValues.length, 15));

    for (const uses of limitedValues) {
      const newRemaining = remaining.slice();
      let valid = true;

      for (const idx of button) {
        newRemaining[idx]! -= uses;
        if (newRemaining[idx]! < 0) {
          valid = false;
          break;
        }
      }

      if (valid) {
        const subResult = depthLimitedSearch(
          newRemaining,
          steps + uses,
          depthLeft - 1,
          memo
        );

        if (subResult < Infinity) {
          best = Math.min(best, subResult);
          if (best < bestSolution) {
            bestSolution = best;
          }
        }
      }
    }
  }

  memo.set(key, best);
  return best;
}

// Alternative: Try a randomized search if iterative deepening is too slow
function randomizedSearch(timeLimit: number): number {
  const startTime = Date.now();
  let best = Infinity;
  let iterations = 0;

  while (Date.now() - startTime < timeLimit) {
    iterations++;

    const remaining = goals.slice();
    const uses = new Array(numButtons).fill(0);
    let totalSteps = 0;
    let stuck = false;

    // Random greedy approach
    while (remaining.some(v => v > 0) && !stuck) {
      // Find valid buttons
      const validButtons: { button: number; maxUse: number }[] = [];

      for (let b = 0; b < numButtons; b++) {
        const button = machine.buttons[b]!;
        let maxUse = Infinity;
        let canUse = false;

        for (const idx of button) {
          if (remaining[idx]! > 0) {
            canUse = true;
            maxUse = Math.min(maxUse, remaining[idx]!);
          } else if (remaining[idx]! < 0) {
            maxUse = 0;
            break;
          }
        }

        if (canUse && maxUse > 0) {
          validButtons.push({ button: b, maxUse });
        }
      }

      if (validButtons.length === 0) {
        stuck = true;
        break;
      }

      // Pick a random button
      const choice = validButtons[Math.floor(Math.random() * validButtons.length)]!;

      // Use a random amount
      const amount = Math.floor(Math.random() * Math.min(choice.maxUse, 50)) + 1;

      uses[choice.button] += amount;
      for (const idx of machine.buttons[choice.button]!) {
        remaining[idx]! -= amount;
      }
      totalSteps += amount;
    }

    if (!stuck && remaining.every(v => v === 0)) {
      best = Math.min(best, totalSteps);
      console.log(`Iteration ${iterations}: Found solution with ${totalSteps} steps`);
    }
  }

  console.log(`Randomized search: ${iterations} iterations, best = ${best}`);
  return best;
}

// Try iterative deepening first
let result = iterativeDeepening();

// If that fails, try randomized search
if (result === Infinity) {
  console.log("Iterative deepening failed, trying randomized search...");
  result = randomizedSearch(5000); // 5 second time limit
}

console.log(`Final result: ${result}`);
