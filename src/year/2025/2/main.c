#include "base.c"

b32 isDigit(char c) { return c >= '0' && c <= '9'; }

u64 stringToU64(String str) {
  u64 result = 0;
  for (u64 i = 0; i < str.length; i++) {
    if (isDigit(str.data[i])) {
      result = result * 10 + (str.data[i] - '0');
    } else {
      break;
    }
  }
  return result;
}

int main() {
  Arena arena = ArenaCreateFromHeap(1024L * 1024L * 16L);
  String input = ReadTextFile(&arena, s8("src/year/2025/2/input.txt"));

  typedef struct {
    _ArrayHeader_;
    String *v;
  } StringArray;

  StringArray possibleIds = {0};
  printf("hello world!\n");
  u64 invalidIdSum = 0;

  for (u64 i = 0; i < input.length;) {
    // each line is a range like "100-200"
    u64 start = 0;
    u64 end = 0;

    while (isDigit(input.data[i])) {
      start = start * 10 + (input.data[i] - '0');
      i++;
    }
    i++; // skip '-'
    while (isDigit(input.data[i])) {
      end = end * 10 + (input.data[i] - '0');
      i++;
    }
    if (input.data[i] == ',') {
      i++; // skip ','
    }

    for (u64 id = start; id <= end; id++) {
      // printf("possible id #: %llu\n", id);
      char buffer[64];
      int len = snprintf(buffer, sizeof(buffer), "%llu", id);
      String idString = {0};
      idString.data = buffer;
      idString.length = (u64)len;

      // invalid check
      for (size_t segmentSize = 1; segmentSize <= idString.length / 2;
           segmentSize++) {
        if (idString.length % segmentSize != 0) {
          continue;
        }

        b32 isInvalid = 1;
        for (u64 j = 0; j < idString.length; j++) {
          if (idString.data[j] != idString.data[j % segmentSize]) {
            isInvalid = 0;
            break;
          }
        }

        if (isInvalid) {
          // printf("  -> Invalid ID detected: %.*s\n", (int)idString.length,
          //        idString.data);
          invalidIdSum += id;
          break;
        }
      }
    }
  }

  printf("Part 2: %llu\n", invalidIdSum);
}
