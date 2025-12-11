import * as _ from "@utils";
import input from "./test.txt";

let [nums, ops] = input.split("\n\n");
_.assert(nums && ops);

const opData = [];
{
  for (let i = 0; i < ops.length; ) {
    // either + or *
    const cur = {
      op: ops[i]!,
      spaces: 0,
      nums: [] as number[],
    };
    i++;

    // some number of spaces
    while (ops[i] === " ") {
      i++;
      cur.spaces++;
    }

    if (i === ops.length) {
      cur.spaces++;
    }

    opData.push(cur);
  }
}

const numLines = nums.split("\n");

const part = 2 as 2 | 1;
if (part === 1) {
  for (const numLine of numLines) {
    let start = 0;
    for (const op of opData) {
      const slice = numLine.slice(start, op.spaces + start);
      start += op.spaces + 1;
      const parsedNum = +slice.trim();
      op.nums.push(parsedNum);
    }
  }
} else {
  let start = 0;
  for (const op of opData) {
    const nums = op.spaces;
    const numStrings = _.range(nums).map((_) => "");

    for (const line of numLines) {
      for (let i = 0; i < nums; i++) {
        const cur = line[start + i];
        if (cur) {
          numStrings[i]! += line[start + i];
        }
      }
    }
    start += nums + 1;

    const numsAsNums = numStrings.map((s) => +s.trim());
    op.nums.push(...numsAsNums);
  }
}

const results = opData.map((op) =>
  op.op === "*" ? op.nums.reduce((a, b) => a * b, 1) : _.sum(op.nums),
);
console.log(_.sum(results));
