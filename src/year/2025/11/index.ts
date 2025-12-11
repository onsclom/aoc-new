import * as a from "@utils";
import input from "./input.txt";

const nodes = input
  .trim()
  .split("\n")
  .map((line) => {
    const [node, neighbors] = line.split(": ");
    return { node: node!, neighbors: neighbors!.split(" ") };
  });

const end = "out";

const paths = new Map<string, Set<string>>();
for (const { node, neighbors } of nodes) {
  if (!paths.has(node)) {
    paths.set(node, new Set<string>());
  }
  for (const neighbor of neighbors) {
    paths.get(node)!.add(neighbor);
  }
}

// part 1
{
  const toExplore: string[] = ["you"];
  let pathCount = 0;
  while (toExplore.length > 0) {
    const current = toExplore.pop()!;
    if (current === end) pathCount++;
    for (const neighbor of paths.get(current) ?? []) {
      toExplore.push(neighbor);
    }
  }
  console.log(`part1: ${pathCount}`);
}

// part 2
{
  const uniquePaths = a.createCachedFunction(
    (cur: string, seenFft = false, seenDac = false) => {
      if (cur === "dac") seenDac = true;
      if (cur === "fft") seenFft = true;
      if (cur === end) return seenFft && seenDac ? 1 : 0;
      let totalPaths = 0;
      for (const neighbor of paths.get(cur) ?? []) {
        totalPaths += uniquePaths(neighbor, seenFft, seenDac);
      }
      return totalPaths;
    },
  );
  console.log(`part2: ${uniquePaths("svr")}`);
}
