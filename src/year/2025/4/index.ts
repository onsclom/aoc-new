import * as _ from "@utils";
import input from "./input.txt";

const lines = input.trim().split("\n");

const toiletPaper = "@";
const empty = ".";

let accessible = 0;

for (;;) {
  const toRemove: [number, number][] = [];
  lines.forEach((line, y) => {
    for (let x = 0; x < line.length; x++) {
      if (line[x] == empty) continue;
      let toiletPaperNeighbors = 0;
      for (let dx = -1; dx <= 1; dx++) {
        for (let dy = -1; dy <= 1; dy++) {
          if (dx == 0 && dy == 0) continue;
          const nx = x + dx;
          const ny = y + dy;
          if (nx < 0 || ny < 0 || ny >= lines.length) continue;
          const neighborChar = lines[ny]![nx];
          if (neighborChar === toiletPaper) {
            toiletPaperNeighbors++;
          }
        }
      }
      if (toiletPaperNeighbors < 4) {
        accessible++;
        toRemove.push([x, y]);
      }
    }
  });

  if (toRemove.length === 0) break;
  toRemove.forEach(([x, y]) => {
    const lineArray = lines[y]!.split("");
    lineArray[x] = empty;
    lines[y] = lineArray.join("");
  });
}

console.log(accessible);
