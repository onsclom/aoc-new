import * as _ from "@utils";
import input from "./input.txt" with { type: "text" };

const levels = input.split("\n").map((line) => line.split(" ").map(Number));

// part 1
{
  const levelSafeties = levels.map((level) => {
    const dir = level[0]! > level[1]! ? -1 : 1;
    for (let i = 0; i < level.length - 1; i++) {
      const current = level[i]!;
      const next = level[i + 1]!;
      const diff = next - current;
      const absDiff = Math.abs(diff);

      if (absDiff > 3 || absDiff <= 0) return 0;
      if (Math.sign(diff) !== dir) return 0;
    }
    return 1;
  });

  _.t(levelSafeties.filter((s) => s === 1).length);
}

// part 2
{
  const levelSafeties = levels.map((level) => {
    const levelsToTry = [
      [...level],
      ..._.range(level.length).map((i) => level.toSpliced(i, 1)),
    ];
    const levelResults = levelsToTry.map((level) => {
      const dir = level[0]! > level[1]! ? -1 : 1;
      for (let i = 0; i < level.length - 1; i++) {
        const current = level[i]!;
        const next = level[i + 1]!;
        const diff = next - current;
        const absDiff = Math.abs(diff);

        if (absDiff > 3 || absDiff <= 0) return false;
        if (Math.sign(diff) !== dir) return false;
      }
      return true;
    });
    return levelResults.some((r) => r) ? 1 : 0;
  });

  _.t(levelSafeties.filter((s) => s === 1).length);
}
