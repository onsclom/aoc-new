import * as _ from "@utils";
import input from "./input.txt";

const lines = input.split("\n");
const positions = lines.map((line) => line.split(",").map(Number));
const possiblePairs = _.combinations(positions, 2);

const possiblePairsWithDistances = possiblePairs.map(([a, b]) => {
  _.assert(a && b);
  const dist =
    Math.sqrt(
      (a[0]! - b[0]!) ** 2 + (a[1]! - b[1]!) ** 2 + (a[2]! - b[2]!) ** 2,
    ) | 0;

  return {
    a,
    b,
    dist,
  };
});

const sortedPossiblePairs = possiblePairsWithDistances.toSorted(
  (p1, p2) => p1.dist - p2.dist,
);

// part 1:
{
  const connectionAmount = 1000;
  const connections = new Map<string, Set<string>>(); // x,y,z strings to x,y,z strings
  for (const connectionNum of _.range(connectionAmount)) {
    const pair = sortedPossiblePairs[connectionNum]!;
    const aKey = pair.a.join(",");
    const bKey = pair.b.join(",");
    if (!connections.has(aKey)) {
      connections.set(aKey, new Set<string>());
    }
    if (!connections.has(bKey)) {
      connections.set(bKey, new Set<string>());
    }
    connections.get(aKey)!.add(bKey);
    connections.get(bKey)!.add(aKey);
  }

  const groupSizes = [];
  const visited = new Set<string>();

  for (const [source, neighbors] of connections) {
    if (visited.has(source)) continue;

    const toVisit = [source];
    let groupSize = 0;
    while (toVisit.length > 0) {
      const current = toVisit.pop()!;
      visited.add(current);
      groupSize++;
      const currentNeighbors = connections.get(current);
      if (currentNeighbors) {
        for (const neighbor of currentNeighbors) {
          if (!visited.has(neighbor)) {
            toVisit.push(neighbor);
            visited.add(neighbor);
          }
        }
      }
    }
    groupSizes.push(groupSize);
  }
  console.log(
    groupSizes
      .toSorted((a, b) => b - a)
      .slice(0, 3)
      .reduce((a, b) => a * b, 1),
  );
}

{
  // part 2
  const connections = new Map<string, Set<string>>(); // x,y,z strings to x,y,z strings
  let connectionNum = 0;
  for (;;) {
    const pair = sortedPossiblePairs[connectionNum++]!;
    const aKey = pair.a.join(",");
    const bKey = pair.b.join(",");
    if (!connections.has(aKey)) {
      connections.set(aKey, new Set<string>());
    }
    if (!connections.has(bKey)) {
      connections.set(bKey, new Set<string>());
    }
    connections.get(aKey)!.add(bKey);
    connections.get(bKey)!.add(aKey);

    // test if all connected
    const visited = new Set<string>();
    const toVisit = [sortedPossiblePairs[0]!.a.join(",")];
    while (toVisit.length > 0) {
      const current = toVisit.pop()!;
      visited.add(current);
      const currentNeighbors = connections.get(current);
      if (currentNeighbors) {
        for (const neighbor of currentNeighbors) {
          if (!visited.has(neighbor)) {
            toVisit.push(neighbor);
            visited.add(neighbor);
          }
        }
      }
    }

    if (visited.size === positions.length) {
      console.log(pair.a[0]! * pair.b[0]!);
      break;
    }
  }
}
