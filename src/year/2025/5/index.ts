import * as _ from "@utils";
import input from "./input.txt";

const [rangeInput, testInput] = input.trim().split("\n\n");
_.assert(rangeInput && testInput);

let ranges = rangeInput.split("\n").map((line) => {
  const [minStr, maxStr] = line.split("-");
  _.assert(minStr && maxStr);
  return { min: +minStr, max: +maxStr };
});

let simplificationRounds = 0;
while (true) {
  simplificationRounds++;
  const previousRangeAmount = ranges.length;
  const simpliedRanges: { min: number; max: number }[] = [];
  for (const range of ranges) {
    let existed = false;
    for (const simplifiedRange of simpliedRanges) {
      if (
        range.min <= simplifiedRange.max &&
        range.max >= simplifiedRange.min
      ) {
        simplifiedRange.min = Math.min(simplifiedRange.min, range.min);
        simplifiedRange.max = Math.max(simplifiedRange.max, range.max);
        existed = true;
        break;
      }
    }
    if (!existed) {
      simpliedRanges.push(range);
    }
  }
  ranges = simpliedRanges;
  if (simpliedRanges.length === previousRangeAmount) break;
}

let valid = 0;
for (const range of ranges) {
  valid += range.max - range.min + 1;
}
console.log({ valid, simplificationRounds });

let withinRanges = 0;

testInput
  .split("\n")
  .map(Number)
  .forEach((num) => {
    for (const range of ranges) {
      if (num >= range.min && num <= range.max) {
        withinRanges++;
        break;
      }
    }
  });

console.log(withinRanges);
