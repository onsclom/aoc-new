import * as _ from "@utils";
import input from "./input.txt" with { type: "text" };

const idRanges = input.split(",").map((idRangeString) => {
  const [startStr, endStr] = idRangeString.split("-");
  _.assert(startStr !== undefined && endStr !== undefined);
  return { start: +startStr, end: +endStr };
});

const possibleIds = idRanges.flatMap((idRanges) =>
  _.range(idRanges.start, idRanges.end + 1),
);

const invalidIds = possibleIds.filter((id) => {
  const idStr = id.toString();
  const segments = _.range(1, idStr.length / 2 + 1).map((segLength) =>
    idStr.slice(0, segLength),
  );

  return segments.some((segment) => {
    // return _.range(idStr.length).every(
    //   (_, i) => idStr[i] === segment[i % segment.length],
    // );
    return segment.repeat(idStr.length / segment.length) === idStr;
  });
});

const sum = _.sum(invalidIds);

// console.log("Part 1:", sum);
