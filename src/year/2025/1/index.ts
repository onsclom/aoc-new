import * as _ from "@utils";
import input from "./input.txt" with { type: "text" };

let cur = 50;
let timesEndingAt0 = 0;
let timesTouched0 = 0;

const lines = input.trim().split("\n");

lines.forEach((line) => {
  const dir = line[0]! === "R" ? 1 : -1;
  const amount = +line.slice(1);
  const reflected = _.mod(100 - dir * cur, 100);
  timesTouched0 += Math.floor((reflected + amount) / 100);
  cur = _.mod(cur + dir * amount, 100);
});

console.log({
  timesEndingAt0,
  timesTouched0,
});
