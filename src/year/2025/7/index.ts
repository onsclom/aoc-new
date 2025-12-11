import * as _ from "@utils";
import input from "./input.txt";

let a = input.split("\n");

const startingChar = "S";
const startingPositionX = a[0]!.split("").findIndex((c) => c === startingChar);

let startingX = startingPositionX;
const startingY = 0;

const width = a[0]!.length;
const height = a.length;

const beams = _.range(height).map(() => _.range(width).map(() => false));
beams[startingY]![startingX] = true;

const splitterCharacter = "^";

let splitTimes = 0;

for (let y = 1; y < a.length; y++) {
  const previousRow = y - 1;
  // bring all the beams from above down
  for (let x = 0; x < width; x++) {
    if (beams[previousRow]![x]) {
      // console.log("beam exists above!");
      // beam exists above
      if (a[y]![x] === splitterCharacter) {
        // create one on left and right
        const left = x - 1;
        if (left >= 0) {
          beams[y]![left] = true;
        }
        const right = x + 1;
        if (right < width) {
          beams[y]![right] = true;
        }
        splitTimes++;
      } else {
        // bring it straight down
        beams[y]![x] = true;
      }
    }
  }
}

console.log(splitTimes);

const getPathsForSand = _.createCache((x: number, y: number): number => {
  let curx = x;
  let cury = y;

  if (cury + 1 === height) {
    return 1;
  }
  if (a[cury + 1]![curx] !== splitterCharacter) {
    return getPathsForSand(curx, cury + 1);
  }
  if (a[cury + 1]![curx] === splitterCharacter) {
    return (
      getPathsForSand(curx - 1, cury + 1) + getPathsForSand(curx + 1, cury + 1)
    );
  }
  _.unreachable("cant get here");
});

console.log(getPathsForSand(startingX, startingY));
