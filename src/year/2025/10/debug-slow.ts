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

// Debug the structure
for (const machine of machines) {
  console.log("Machine:");
  console.log("  Goal pattern:", machine.goal.map(v => v ? "#" : ".").join(""));
  console.log("  Part2 targets:", machine.part2Goal);
  console.log("  Number of buttons:", machine.buttons.length);
  console.log("  Buttons:");
  for (let i = 0; i < machine.buttons.length; i++) {
    console.log(`    Button ${i}: [${machine.buttons[i]!.join(",")}]`);
  }

  // Analyze the problem
  console.log("\nAnalysis:");
  console.log("  Max target value:", Math.max(...machine.part2Goal));
  console.log("  Sum of targets:", machine.part2Goal.reduce((a, b) => a + b, 0));

  // Check which indices are covered by which buttons
  const indexCoverage = new Map<number, number[]>();
  for (let i = 0; i < machine.part2Goal.length; i++) {
    const coveredBy: number[] = [];
    for (let b = 0; b < machine.buttons.length; b++) {
      if (machine.buttons[b]!.includes(i)) {
        coveredBy.push(b);
      }
    }
    indexCoverage.set(i, coveredBy);
  }

  console.log("  Index coverage:");
  for (let i = 0; i < machine.part2Goal.length; i++) {
    const buttons = indexCoverage.get(i)!;
    console.log(`    Index ${i} (target=${machine.part2Goal[i]}): covered by ${buttons.length} buttons: [${buttons.join(",")}]`);
  }

  // Find indices with limited coverage
  const rareCoverage = [];
  for (let i = 0; i < machine.part2Goal.length; i++) {
    const buttons = indexCoverage.get(i)!;
    if (buttons.length <= 3) {
      rareCoverage.push({ index: i, target: machine.part2Goal[i], buttons });
    }
  }

  console.log("\n  Indices with limited button coverage (<=3):");
  for (const rare of rareCoverage) {
    console.log(`    Index ${rare.index} (target=${rare.target}): buttons [${rare.buttons.join(",")}]`);
  }

  // Try to find a simple greedy solution
  console.log("\nAttempting simple greedy solution:");
  const remaining = machine.part2Goal.slice();
  const buttonUses = new Array(machine.buttons.length).fill(0);
  let totalSteps = 0;
  let iterations = 0;
  const maxIterations = 100;

  while (remaining.some(v => v > 0) && iterations < maxIterations) {
    iterations++;

    // Find best button to use
    let bestButton = -1;
    let bestScore = -1;
    let bestUses = 0;

    for (let b = 0; b < machine.buttons.length; b++) {
      const button = machine.buttons[b]!;

      // Calculate max uses
      let maxUses = Infinity;
      for (const idx of button) {
        if (remaining[idx]! <= 0) {
          maxUses = 0;
          break;
        }
        maxUses = Math.min(maxUses, remaining[idx]!);
      }

      if (maxUses === 0) continue;

      // Try different amounts
      for (let uses = Math.min(maxUses, 50); uses >= 1; uses--) {
        // Score based on progress
        let score = 0;
        for (const idx of button) {
          score += Math.min(uses, remaining[idx]!);
        }

        if (score > bestScore) {
          bestScore = score;
          bestButton = b;
          bestUses = uses;
        }
      }
    }

    if (bestButton === -1) {
      console.log(`  Stuck at iteration ${iterations}`);
      console.log(`  Remaining: ${remaining.map((v, i) => v > 0 ? `${i}:${v}` : "").filter(s => s).join(", ")}`);
      break;
    }

    // Apply the best button
    buttonUses[bestButton] += bestUses;
    for (const idx of machine.buttons[bestButton]!) {
      remaining[idx]! -= bestUses;
    }
    totalSteps += bestUses;

    console.log(`  Iteration ${iterations}: Used button ${bestButton} ${bestUses} times (total steps: ${totalSteps})`);
  }

  if (remaining.every(v => v === 0)) {
    console.log(`  SUCCESS! Found solution with ${totalSteps} steps`);
    console.log(`  Button uses: ${buttonUses.map((u, i) => u > 0 ? `b${i}:${u}` : "").filter(s => s).join(", ")}`);
  } else {
    console.log(`  FAILED after ${iterations} iterations`);
    console.log(`  Remaining targets: ${remaining.map((v, i) => v > 0 ? `${i}:${v}` : "").filter(s => s).join(", ")}`);
  }
}
