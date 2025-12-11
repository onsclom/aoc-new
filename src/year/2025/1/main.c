#include "base.c"
#include <stdio.h>
#include <stdlib.h>

int main() {
  Arena arena = ArenaCreateFromHeap(1024 * 1024 * 16); // 16 MB arena
  String input = ReadTextFile(&arena, s8("input.txt"));
  typedef struct {
    _ArrayHeader_;
    i32 *v;
  } I32Array;

  size_t line_count = 0;
  for (u64 i = 0; i < input.length; i++) {
    if (input.data[i] == '\n') {
      line_count++;
    }
  }

  I32Array turnAmounts = {0};
  ArrayReserve(&arena, turnAmounts, line_count);
  for (size_t i; i < input.length;) {
    i32 dir = 1;
    if (input.data[i] == 'L') {
      dir = -1;
    }
    i += 1;

    i32 amount = 0;
    while (input.data[i] >= '0' && input.data[i] <= '9') {
      amount = amount * 10 + (input.data[i] - '0');
      i++;
    }

    if (input.data[i] == '\n') {
      i++; // skip newline
    }

    ArrayPush(&arena, turnAmounts, (i32)(dir * amount));
  }

  i32 cur = 50;
  i32 timesEndedOn0 = 0;
  i32 timesTouched0 = 0;
  for (u64 i = 0; i < turnAmounts.count; i++) {

    for (i32 step = 1; step <= abs(turnAmounts.v[i]); step++) {
      cur += (turnAmounts.v[i] > 0) ? 1 : -1;
      cur = ((cur % 100) + 100) % 100;
      if (cur == 0) {
        timesTouched0++;
      }
    }
    if (cur == 0) {
      timesEndedOn0++;
    }
  }

  printf("new test\n");
  printf("big change!\n");
  printf("timesEndedOn0: %d\n", timesEndedOn0);
}
