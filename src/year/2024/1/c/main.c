#include "base.c"
#include <stdio.h>
#include <stdlib.h>

String ReadTextFile(Arena *a, String path) {
  FILE *file = fopen(path.data, "rb");
  if (!file) {
    return (String){0};
  }

  fseek(file, 0, SEEK_END);
  size_t file_size = ftell(file);
  fseek(file, 0, SEEK_SET);

  char *buffer = ArenaPushArray(a, file_size + 1, char);
  fread(buffer, 1, file_size, file);
  buffer[file_size] = '\0'; // should i do actually do this? idk

  fclose(file);

  return (String){buffer, (i32)file_size};
}

int u32Compare(const void *a, const void *b) {
  u32 va = *(u32 *)a;
  u32 vb = *(u32 *)b;
  if (va < vb) {
    return -1;
  } else if (va > vb) {
    return 1;
  } else {
    return 0;
  }
}

int main() {
  Arena arena = ArenaCreateFromHeap(1024 * 1024 * 16); // 16 MB arena

  typedef struct {
    _ArrayHeader_;
    u32 *v;
  } U32Array;

  {
    String input = ReadTextFile(&arena, s8("input.txt"));

    U32Array leftList = {0};
    U32Array rightList = {0};

    // each row is two numbers separated by '   '
    for (u64 i = 0; i < input.length;) {
      u32 left = 0;
      u32 right = 0;
      while (input.data[i] >= '0' && input.data[i] <= '9') {
        left = left * 10 + (input.data[i] - '0');
        i++;
      }
      i += 3; // skip '   '
      while (input.data[i] >= '0' && input.data[i] <= '9') {
        right = right * 10 + (input.data[i] - '0');
        i++;
      }
      if (input.data[i] == '\n') {
        i++; // skip newline
      }
      ArrayPush(&arena, leftList, left);
      ArrayPush(&arena, rightList, right);
    }

    qsort(rightList.v, rightList.count, sizeof(u32), u32Compare);
    qsort(leftList.v, leftList.count, sizeof(u32), u32Compare);

    U32Array distances = {0};
    ArrayReserve(&arena, distances, leftList.count);
    for (u64 i = 0; i < leftList.count; i++) {
      u32 dist = leftList.v[i] > rightList.v[i]
                     ? leftList.v[i] - rightList.v[i]
                     : rightList.v[i] - leftList.v[i];
      ArrayPush(&arena, distances, dist);
    }

    u64 sum = 0;
    for (u64 i = 0; i < distances.count; i++) {
      sum += distances.v[i];
    }
    printf("part 1: %llu\n", sum);
  }

  {
    Arena arena = ArenaCreateFromHeap(1024 * 1024 * 16); // 16 MB arena
    String input = ReadTextFile(&arena, s8("input.txt"));

    typedef struct {
      _ArrayHeader_;
      u32 *v;
    } U32Array;
    U32Array leftList = {0};
    U32Array rightList = {0};

    // each row is two numbers separated by '   '
    for (u64 i = 0; i < input.length;) {
      u32 left = 0;
      u32 right = 0;
      while (input.data[i] >= '0' && input.data[i] <= '9') {
        left = left * 10 + (input.data[i] - '0');
        i++;
      }
      i += 3; // skip '   '
      while (input.data[i] >= '0' && input.data[i] <= '9') {
        right = right * 10 + (input.data[i] - '0');
        i++;
      }
      if (input.data[i] == '\n') {
        i++; // skip newline
      }
      ArrayPush(&arena, leftList, left);
      ArrayPush(&arena, rightList, right);
    }

    // ArraySort(rightList, u32Compare);
    qsort(rightList.v, rightList.count, sizeof(u32), u32Compare);
    // ArraySort(leftList, u32Compare);
    qsort(leftList.v, leftList.count, sizeof(u32), u32Compare);

    U32Array distances = {0};
    ArrayReserve(&arena, distances, leftList.count);
    for (u64 i = 0; i < leftList.count; i++) {
      u32 dist = leftList.v[i] > rightList.v[i]
                     ? leftList.v[i] - rightList.v[i]
                     : rightList.v[i] - leftList.v[i];
      ArrayPush(&arena, distances, dist);
    }

    u64 sum = 0;
    for (u64 i = 0; i < distances.count; i++) {
      sum += distances.v[i];
    }
    printf("part 2: %llu\n", sum);
  }
}
