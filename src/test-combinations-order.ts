import { combinations } from "./util";

// Let's trace through what happens with a simple example: [1, 2, 3] with k=2

console.log("=== Understanding Combination Processing Order ===\n");

// The original recursive version processes like this:
console.log("RECURSIVE PROCESSING (conceptually):");
console.log("Start with path=[] at index 0");
console.log("  Choose 1 → path=[1], recurse from index 1");
console.log("    Choose 2 → path=[1,2] ✓ (length 2, add to result)");
console.log("    Choose 3 → path=[1,3] ✓ (length 2, add to result)");
console.log("  Choose 2 → path=[2], recurse from index 2");
console.log("    Choose 3 → path=[2,3] ✓ (length 2, add to result)");
console.log("  Choose 3 → path=[3], recurse from index 3");
console.log("    (no more elements, path length < 2, skip)");
console.log("\nExpected order: [[1,2], [1,3], [2,3]]\n");

// Let's see what our iterative version produces
const result = combinations([1, 2, 3], 2);
console.log("Actual result from iterative version:");
console.log(result);
console.log();

// Now let's trace the STACK operations to see why we reverse
console.log("=== Why We Reverse When Pushing to Stack ===\n");

console.log("WRONG WAY (without reversing):");
console.log("If we pushed indices 0→1→2 in that order:");
console.log("Stack: [{start:0, path:[]}]");
console.log("Pop → process index 0, push:");
console.log("  - {start:1, path:[1]}  ← pushed first");
console.log("  - {start:2, path:[2]}  ← pushed second");
console.log("  - {start:3, path:[3]}  ← pushed third (top)");
console.log("Stack is now: [bottom ... {[1]}, {[2]}, {[3]} ... top]");
console.log("Next pop gets {[3]} first! Wrong order!\n");

console.log("CORRECT WAY (with reversing):");
console.log("We push indices 2→1→0 (reversed):");
console.log("Stack: [{start:0, path:[]}]");
console.log("Pop → process index 0, push in reverse:");
console.log("  - {start:3, path:[3]}  ← pushed first");
console.log("  - {start:2, path:[2]}  ← pushed second");
console.log("  - {start:1, path:[1]}  ← pushed third (top)");
console.log("Stack is now: [bottom ... {[3]}, {[2]}, {[1]} ... top]");
console.log("Next pop gets {[1]} first! Correct order!");
console.log();

// Let's create a version WITHOUT reversing to show the difference
function combinationsWrongOrder<T>(arr: T[], k: number | undefined): T[][] {
  const result: T[][] = [];
  const nk = k === undefined ? arr.length : k;

  const stack: Array<{ start: number; path: T[] }> = [{ start: 0, path: [] }];

  while (stack.length > 0) {
    const { start, path } = stack.pop()!;

    if (path.length === nk) {
      result.push([...path]);
      continue;
    }

    // WRONG: Not reversing the order
    for (let i = start; i < arr.length; i++) {
      stack.push({ start: i + 1, path: [...path, arr[i]!] });
    }
  }

  return result;
}

console.log("=== Comparison of Results ===\n");
const correctOrder = combinations([1, 2, 3, 4], 2);
const wrongOrder = combinationsWrongOrder([1, 2, 3, 4], 2);

console.log("Correct order (with reversal):");
console.log(JSON.stringify(correctOrder));
console.log("\nWrong order (without reversal):");
console.log(JSON.stringify(wrongOrder));
console.log();

// The key insight:
console.log("=== Key Insight ===");
console.log("Stacks are LIFO (Last In, First Out).");
console.log("To process elements in order 1→2→3, we must push them as 3→2→1.");
console.log("This way, when we pop, we get 1 first, then 2, then 3.");
console.log("\nThis maintains the same left-to-right processing order");
console.log("as the original recursive version, ensuring identical output!");
