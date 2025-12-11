import * as _ from "@utils";
import input from "./input.txt";

const lines = input.trim().split("\n");
const digits = 12;

const joltages = lines.map((line) => {
  const chars = line.split("");
  let joltage = 0;
  let starting = 0;
  for (let digit = 0; digit < digits; digit++) {
    const digitsAfterThis = digits - digit - 1;
    const digitCandidates = chars.slice(
      starting,
      chars.length - digitsAfterThis,
    );
    const largest = Math.max(...digitCandidates.map((c) => +c));
    joltage = joltage * 10 + largest;
    starting = digitCandidates.indexOf(largest.toString()) + starting + 1;
  }
  return joltage;
});

console.log(_.sum(joltages));
