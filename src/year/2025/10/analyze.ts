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

const machine = machines[0]!;
const numButtons = machine.buttons.length;
const goals = machine.part2Goal;

console.log("=== Constraint Analysis ===\n");
console.log("Goals:", goals);
console.log("Sum of goals:", goals.reduce((a, b) => a + b, 0));

// Analyze button coverage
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

// Find critical indices (those with few button options)
console.log("\n=== Critical Indices ===");
const criticalIndices = [];
for (let i = 0; i < goals.length; i++) {
  if (buttonsPerIndex[i]!.length <= 3) {
    console.log(`Index ${i}: target=${goals[i]}, buttons=[${buttonsPerIndex[i]!.join(",")}]`);
    criticalIndices.push(i);
  }
}

// Check for potential conflicts
console.log("\n=== Button Overlap Analysis ===");
for (let b1 = 0; b1 < numButtons; b1++) {
  for (let b2 = b1 + 1; b2 < numButtons; b2++) {
    const overlap = machine.buttons[b1]!.filter(idx =>
      machine.buttons[b2]!.includes(idx)
    );
    if (overlap.length > 0) {
      console.log(`Buttons ${b1} and ${b2} overlap on indices: [${overlap.join(",")}]`);
    }
  }
}

// Try a systematic approach: start with minimal button usage
console.log("\n=== Attempting Systematic Solution ===");

function findMinimalSolution(): number {
  // Use a priority queue approach - try to use buttons that affect the most constrained indices first
  const buttonPriority = new Array(numButtons).fill(0).map((_, i) => ({
    button: i,
    score: 0
  }));

  // Score buttons by how many constrained indices they affect
  for (let b = 0; b < numButtons; b++) {
    let score = 0;
    for (const idx of machine.buttons[b]!) {
      // More points for indices with fewer button options
      score += 10 / buttonsPerIndex[idx]!.length;
      // More points for higher targets
      score += goals[idx]! / 1000;
    }
    buttonPriority[b]!.score = score;
  }

  buttonPriority.sort((a, b) => b.score - a.score);
  console.log("Button priority order:", buttonPriority.map(p => p.button));

  // Try to find a solution using linear programming relaxation
  console.log("\n=== Attempting Approximate Solution ===");

  // Start with a fractional solution and round
  const approxUses = new Array(numButtons).fill(0);
  const remaining = goals.slice();

  // Iteratively satisfy constraints
  for (let iter = 0; iter < 100; iter++) {
    // Find the index with the largest remaining value
    let maxIdx = -1;
    let maxVal = 0;
    for (let i = 0; i < remaining.length; i++) {
      if (remaining[i]! > maxVal) {
        maxVal = remaining[i]!;
        maxIdx = i;
      }
    }

    if (maxIdx === -1) break; // All done

    // Find best button for this index
    let bestButton = -1;
    let bestEfficiency = 0;

    for (const b of buttonsPerIndex[maxIdx]!) {
      const button = machine.buttons[b]!;

      // Check how much we can use this button
      let maxUse = remaining[maxIdx]!;
      for (const idx of button) {
        if (idx !== maxIdx && remaining[idx]! >= 0) {
          maxUse = Math.min(maxUse, remaining[idx]! + remaining[maxIdx]!);
        }
      }

      if (maxUse > 0) {
        // Efficiency = progress per unit cost
        const efficiency = button.length;
        if (efficiency > bestEfficiency) {
          bestEfficiency = efficiency;
          bestButton = b;
        }
      }
    }

    if (bestButton === -1) {
      console.log(`Stuck at iteration ${iter}, index ${maxIdx} has remaining value ${remaining[maxIdx]}`);
      break;
    }

    // Use the button
    const button = machine.buttons[bestButton]!;
    let useAmount = remaining[maxIdx]!;
    for (const idx of button) {
      if (idx !== maxIdx) {
        useAmount = Math.min(useAmount, remaining[idx]! >= 0 ? remaining[idx]! : remaining[maxIdx]!);
      }
    }

    approxUses[bestButton] += useAmount;
    for (const idx of button) {
      remaining[idx]! -= useAmount;
    }
  }

  console.log("Approximate uses:", approxUses);
  console.log("Remaining after approx:", remaining);
  console.log("Total steps in approx:", approxUses.reduce((a, b) => a + b, 0));

  // Try to fix the approximate solution
  console.log("\n=== Fixing Approximate Solution ===");

  // If we have negative values, try to fix them
  for (let i = 0; i < remaining.length; i++) {
    if (remaining[i]! < 0) {
      console.log(`Index ${i} is negative: ${remaining[i]}`);

      // Find buttons that can reduce this index without affecting positive ones
      for (let b = 0; b < numButtons; b++) {
        if (machine.buttons[b]!.includes(i) && approxUses[b]! > 0) {
          const button = machine.buttons[b]!;

          // Check if we can reduce usage of this button
          let canReduce = Math.min(approxUses[b]!, Math.abs(remaining[i]!));
          for (const idx of button) {
            if (idx !== i && remaining[idx]! > 0) {
              canReduce = Math.min(canReduce, remaining[idx]!);
            }
          }

          if (canReduce > 0) {
            console.log(`  Reducing button ${b} by ${canReduce}`);
            approxUses[b] -= canReduce;
            for (const idx of button) {
              remaining[idx]! += canReduce;
            }
          }
        }
      }
    }
  }

  console.log("After fixing negatives:", remaining);

  // Now try to satisfy remaining positive values
  for (let i = 0; i < remaining.length; i++) {
    if (remaining[i]! > 0) {
      console.log(`Index ${i} still needs ${remaining[i]}`);

      // Find a button that can help
      for (const b of buttonsPerIndex[i]!) {
        const button = machine.buttons[b]!;

        let canUse = remaining[i]!;
        for (const idx of button) {
          if (idx !== i && remaining[idx]! <= 0) {
            canUse = Math.min(canUse, -remaining[idx]!);
          }
        }

        if (canUse > 0) {
          console.log(`  Using button ${b} ${canUse} more times`);
          approxUses[b] += canUse;
          for (const idx of button) {
            remaining[idx]! -= canUse;
          }
          break;
        }
      }
    }
  }

  console.log("\nFinal uses:", approxUses);
  console.log("Final remaining:", remaining);
  console.log("Total steps:", approxUses.reduce((a, b) => a + b, 0));

  if (remaining.every(v => v === 0)) {
    return approxUses.reduce((a, b) => a + b, 0);
  }

  return Infinity;
}

const result = findMinimalSolution();
console.log(`\n=== RESULT: ${result} ===`);
