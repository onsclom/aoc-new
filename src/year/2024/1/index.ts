import * as _ from "@utils";
import input from "./input.txt" with { type: "text" };

{
  const parsed = input.split("\n").map((line) => line.split("  ").map(Number));
  const leftList = parsed.map((pair) => pair[0]!).toSorted();
  const rightList = parsed.map((pair) => pair[1]!).toSorted();
  const distances = leftList.map((left, i) => Math.abs(left! - rightList[i]!));
  console.log("Part 1:", _.sum(distances));
}

{
  const parsed = input.split("\n").map((line) => line.split("  ").map(Number));
  const leftList = parsed.map((pair) => pair[0]!).toSorted();
  const rightList = parsed.map((pair) => pair[1]!).toSorted();
  const rightCount = _.count(rightList);
  const simScore = leftList.map((left) => (rightCount.get(left) ?? 0) * left);
  console.log("Part 2:", _.sum(simScore));
}
