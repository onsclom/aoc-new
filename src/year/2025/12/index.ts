import * as a from "@utils";
import input from "./input.txt";

const parts = input.trim().split("\n\n");
const lastPart = parts[parts.length - 1]!;
const lines = lastPart.split("\n");

const toSolve = lines.map((line) => {
  const [areaStr, pieceAmountsStr] = line.split(": ");
  const [width, height] = areaStr!.split("x").map(Number);
  return {
    width: width!,
    height: height!,
    pieceAmounts: a.sum(pieceAmountsStr!.split(" ").map(Number)),
  };
});

const easilySolveable = toSolve.filter((p) => {
  const fitInWidth = Math.floor(p.width / 3);
  const fitInHeight = Math.floor(p.height / 3);
  return fitInWidth * fitInHeight >= p.pieceAmounts;
});

console.log(`part1: ${easilySolveable.length}`);
