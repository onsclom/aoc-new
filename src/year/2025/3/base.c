#include <stddef.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

typedef uint8_t u8;
typedef int8_t i8;
typedef uint16_t u16;
typedef int16_t i16;
typedef uint32_t u32;
typedef int32_t i32;
typedef uint64_t u64;
typedef int64_t i64;
typedef float f32;
typedef double f64;
typedef int32_t rune;
typedef int b32;

typedef struct {
  char *data;
  u64 length;
} String;

#define s8(s) (String){s, sizeof(s) - 1}

#define DefaultAlignment 8

typedef struct Arena {
  u64 reserved;
  u64 used;
  void *base;
} Arena;

//-----------------------------------------------------
// Helpers
//-----------------------------------------------------

u64 arena_align_forward_u64(u64 value, u64 alignment) {
  // alignment must be power of two
  u64 mask = alignment - 1;
  return (value + mask) & ~mask;
}

//-----------------------------------------------------
// Initialization
//-----------------------------------------------------

// Init an arena from an existing memory block (e.g. global array)
void ArenaInitFromMemory(Arena *arena, void *memory, u64 size) {
  arena->base = memory;
  arena->reserved = size;
  arena->used = 0;
}

Arena ArenaCreateFromHeap(u64 size) {
  Arena arena = {0};

  void *memory = malloc((size_t)size);
  if (memory) {
    arena.base = memory;
    arena.reserved = size;
    arena.used = 0;
  }

  return arena;
}

void *_ArenaPush(Arena *arena, u64 size, u64 alignment, b32 clearToZero) {
  if (alignment == 0) {
    alignment = DefaultAlignment;
  }

  u64 current = arena->used;
  u64 aligned = arena_align_forward_u64(current, alignment);
  u64 end = aligned + size;

  if (end > arena->reserved) {
    fprintf(stderr,
            "ArenaPush: Out of memory (requested %llu bytes, %llu "
            "bytes reserved, %llu bytes used)\n",
            size, arena->reserved, arena->used);
    exit(1);
  }

  uint8_t *ptr = (uint8_t *)arena->base + aligned;
  arena->used = end;

  if (clearToZero) {
    memset(ptr, 0, (size_t)size);
  }

  return ptr;
}

#define ArenaPush(arena, size) _ArenaPush((arena), (size), DefaultAlignment, 1)

#define ArenaPushStruct(arena, type)                                           \
  (type *)_ArenaPush((arena), sizeof(type), _Alignof(type), 1)

#define ArenaPushArray(arena, count, type)                                     \
  (type *)_ArenaPush((arena), (u64)(count) * (u64)sizeof(type),                \
                     _Alignof(type), 1)

void ArenaClear(Arena *arena) { arena->used = 0; }

void ArenaRelease(Arena *arena) {
  if (arena->base) {
    free(arena->base);
  }

  arena->base = NULL;
  arena->reserved = 0;
  arena->used = 0;
}

void *_ArenaPush(struct Arena *arena, u64 size, u64 alignment, b32 clearToZero);

#define ArrayHeader                                                            \
  u64 count;                                                                   \
  u64 capacity

#define _ArrayHeader_ ArrayHeader

static void _ArrayReserve(struct Arena *arena, void **v, u64 *capacity,
                          u64 elemSize, u64 n) {
  if (*capacity >= n)
    return;

  u64 newCap = (*capacity == 0 ? 8 : *capacity);
  while (newCap < n) {
    newCap <<= 1;
  }

  void *newMem = _ArenaPush(arena, newCap * elemSize, 8, 1);

  if (*v && *capacity > 0) {
    memcpy(newMem, *v, (*capacity) * elemSize);
  }

  *v = newMem;
  *capacity = newCap;
}

static void _ArrayInsert(struct Arena *arena, void **v, u64 *count,
                         u64 *capacity, u64 elemSize, u64 index,
                         const void *elem) {
  if (index > *count)
    index = *count;

  if (*count + 1 > *capacity) {
    _ArrayReserve(arena, v, capacity, elemSize, *count + 1);
  }

  uint8_t *base = (uint8_t *)(*v);

  memmove(base + (index + 1) * elemSize, base + (index)*elemSize,
          (*count - index) * elemSize);

  memcpy(base + index * elemSize, elem, elemSize);

  (*count)++;
}

static void _ArrayAdd(struct Arena *arena, void **v, u64 *count, u64 *capacity,
                      u64 elemSize, u64 n) {
  if (*count + n > *capacity) {
    _ArrayReserve(arena, v, capacity, elemSize, *count + n);
  }

  uint8_t *base = (uint8_t *)(*v) + (*count) * elemSize;
  memset(base, 0, n * elemSize);

  (*count) += n;
}

static void _ArrayPush(struct Arena *arena, void **v, u64 *count, u64 *capacity,
                       u64 elemSize, const void *elem) {
  if (*count + 1 > *capacity) {
    _ArrayReserve(arena, v, capacity, elemSize, *count + 1);
  }

  uint8_t *base = (uint8_t *)(*v) + (*count) * elemSize;
  memcpy(base, elem, elemSize);

  (*count)++;
}

#define ArrayReserve(arena, arr, n)                                            \
  _ArrayReserve((arena), (void **)&(arr).v, &(arr).capacity, sizeof(*(arr).v), \
                (n))

#define ArrayPush(arena, arr, value)                                           \
  do {                                                                         \
    _ArrayPush((arena), (void **)&(arr).v, &(arr).count, &(arr).capacity,      \
               sizeof(*(arr).v), &value);                                      \
  } while (0)

#define ArrayInsert(arena, arr, index, value)                                  \
  do {                                                                         \
    _ArrayInsert((arena), (void **)&(arr).v, &(arr).count, &(arr).capacity,    \
                 sizeof(*(arr).v), (index), &value);                           \
  } while (0)

#define ArraySort(arr, compare)                                                \
  qsort((arr).v, (arr).count, sizeof(*(arr).v), compare)

typedef struct {
  _ArrayHeader_;
  String *v;
} StringArray;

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

StringArray StringSplit(Arena *a, String str, char delimiter) {
  StringArray result = {0};

  u64 start = 0;
  for (u64 i = 0; i < str.length; i++) {
    if (str.data[i] == delimiter) {
      String part = {str.data + start, i - start};
      ArrayPush(a, result, part);
      start = i + 1;
    }
  }

  // Add the last part if there's any content remaining
  if (start < str.length) {
    String part = {str.data + start, str.length - start};
    ArrayPush(a, result, part);
  }

  return result;
}
