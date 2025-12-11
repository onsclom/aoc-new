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

void ArenaClear(Arena *arena) {
  arena->used = 0;
}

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

#define ArrayInit() {0, 0, NULL}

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
    typeof(value) _tmp = (value);                                              \
    _ArrayPush((arena), (void **)&(arr).v, &(arr).count, &(arr).capacity,      \
               sizeof(*(arr).v), &_tmp);                                       \
  } while (0)

#define ArrayAdd(arena, arr, n)                                                \
  _ArrayAdd((arena), (void **)&(arr).v, &(arr).count, &(arr).capacity,         \
            sizeof(*(arr).v), (n))

#define ArrayInsert(arena, arr, index, value)                                  \
  do {                                                                         \
    typeof(value) _tmp = (value);                                              \
    _ArrayInsert((arena), (void **)&(arr).v, &(arr).count, &(arr).capacity,    \
                 sizeof(*(arr).v), (index), &_tmp);                            \
  } while (0)

// array quick sort
void _ArrayQuickSort(void *base, u64 elemSize, i64 left, i64 right,
                     int (*compare)(const void *, const void *)) {
  i64 i = left;
  i64 j = right;

  uint8_t *bytes = (uint8_t *)base;

  // Copy pivot value into a temp buffer so it doesn't change when we swap
  uint8_t *pivot = alloca(elemSize); // or a fixed-size buffer if you prefer
  memcpy(pivot, bytes + ((left + right) / 2) * elemSize, elemSize);

  while (i <= j) {
    while (compare(bytes + i * elemSize, pivot) < 0)
      i++;
    while (compare(bytes + j * elemSize, pivot) > 0)
      j--;

    if (i <= j) {
      if (i != j) {
        uint8_t *a = bytes + i * elemSize;
        uint8_t *b = bytes + j * elemSize;
        for (u64 k = 0; k < elemSize; k++) {
          uint8_t tmp = a[k];
          a[k] = b[k];
          b[k] = tmp;
        }
      }
      i++;
      j--;
    }
  }

  if (left < j)
    _ArrayQuickSort(base, elemSize, left, j, compare);
  if (i < right)
    _ArrayQuickSort(base, elemSize, i, right, compare);
}

#define ArraySort(arr, compare)                                                \
  _ArrayQuickSort((arr).v, sizeof(*(arr).v), 0, (i64)(arr).count - 1, (compare))
