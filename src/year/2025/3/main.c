#include "base.c"

int main() {
  Arena a = ArenaCreateFromHeap(1024 * 1024 * 16);
  String input = ReadTextFile(&a, s8("src/year/2025/3/input.txt"));
  StringArray lines = StringSplit(&a, input, '\n');

  const i32 digits = 12;
  u64 sum = 0;

  for (u64 lineNum = 0; lineNum < lines.count; lineNum++) {
    String line = lines.v[lineNum];
    u64 joltage = 0;
    u64 start = 0;

    for (i32 digitNum = 0; digitNum < digits; digitNum++) {
      u64 pos = start;

      for (u64 j = start; j < line.length - (digits - 1 - digitNum); j++) {
        i32 digit = line.data[j] - '0';
        if (digit >= 0 && digit <= 9 && digit > (line.data[pos] - '0')) {
          pos = j;
        }
      }

      joltage = joltage * 10 + (line.data[pos] - '0');
      start = pos + 1;
    }

    sum += joltage;
  }

  printf("%llu\n", sum);
}
