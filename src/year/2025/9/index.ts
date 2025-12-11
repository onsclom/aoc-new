import * as a from "@utils";
import input from "./input.txt";

const lines = input.trim().split("\n");

const points = [];
for (const line of lines) {
  const [xStr, yStr] = line.split(",");
  points.push({ x: +xStr!, y: +yStr! });
}

const pointCombos = a.combinations(points, 2);

{
  const areas = [];
  for (const pointCombo of pointCombos) {
    areas.push(
      Math.abs(pointCombo[0]!.x - pointCombo[1]!.x + 1) *
        Math.abs(pointCombo[0]!.y - pointCombo[1]!.y + 1),
    );
  }
  console.log(`part1: ${Math.max(...areas)}`);
}

{
  const lineStarts = points.slice(1).concat([points[0]!]);
  const lineEnds = points.slice();
  const perimeterLines = a.range(points.length).map((i) => ({
    p1: lineStarts[i]!,
    p2: lineEnds[i]!,
  }));

  let biggestRect = 0;
  for (const pointCombo of pointCombos) {
    const rect = {
      minX: Math.min(pointCombo[0]!.x, pointCombo[1]!.x),
      maxX: Math.max(pointCombo[0]!.x, pointCombo[1]!.x),
      minY: Math.min(pointCombo[0]!.y, pointCombo[1]!.y),
      maxY: Math.max(pointCombo[0]!.y, pointCombo[1]!.y),
    };

    if (
      perimeterLines.every((line) => {
        return (
          (line.p1.x <= rect.minX && line.p2.x <= rect.minX) ||
          (line.p1.x >= rect.maxX && line.p2.x >= rect.maxX) ||
          (line.p1.y <= rect.minY && line.p2.y <= rect.minY) ||
          (line.p1.y >= rect.maxY && line.p2.y >= rect.maxY)
        );
      })
    ) {
      const area = (rect.maxX - rect.minX + 1) * (rect.maxY - rect.minY + 1);
      biggestRect = Math.max(biggestRect, area);
    }
  }
  console.log(`part2: ${biggestRect}`);
}
