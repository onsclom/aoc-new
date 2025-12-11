/*
parseExpress("-4abc+a+ad+ab+ca+ac") -> [
  { amount: -4, variable: "abc" },
  { amount: 1, variable: "a" },
  { amount: 1, variable: "ad" },
  { amount: 1, variable: "ab" },
  { amount: 1, variable: "ca" },
  { amount: 1, variable: "ac" }
]

- ignores error handling
*/

const isDigit = (char: string) => char >= "0" && char <= "9";
const isLetter = (char: string) => char >= "a" && char <= "z";

function parseExpression(input: string) {
  const terms = [];
  let i = 0;

  while (i < input.length) {
    const sign = input[i] === "-" ? -1 : 1;
    if (input[i] === "+" || input[i] === "-") i++;

    const digitStart = i;
    while (i < input.length && isDigit(input[i]!)) i++;
    const amount =
      i > digitStart ? sign * Number(input.slice(digitStart, i)) : sign;

    const varStart = i;
    while (i < input.length && isLetter(input[i]!)) i++;
    const variable = input.slice(varStart, i);

    terms.push({ amount, variable });
  }

  return terms;
}
