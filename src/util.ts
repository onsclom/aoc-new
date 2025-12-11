export function range(
  a: number,
  b: number | undefined = undefined,
  c: number | undefined = undefined,
): number[] {
  let start: number;
  let end: number;
  let step: number;

  if (b === undefined) {
    start = 0;
    end = a;
    step = 1;
  } else if (c === undefined) {
    start = a;
    end = b;
    step = a < b ? 1 : -1;
  } else {
    start = a;
    end = b;
    step = c;
  }

  const result: number[] = [];
  if (step > 0) {
    for (let i = start; i < end; i += step) {
      result.push(i);
    }
  } else {
    for (let i = start; i > end; i += step) {
      result.push(i);
    }
  }

  return result;
}

export function sum(arr: number[]): number {
  return arr.reduce((a, b) => a + b, 0);
}

export function count<T>(arr: T[]): Map<T, number> {
  const counts = new Map<T, number>();
  for (const item of arr) {
    counts.set(item, (counts.get(item) ?? 0) + 1);
  }
  return counts;
}

export function combinations<T>(arr: T[], k: number | undefined): T[][] {
  const result: T[][] = [];
  const nk = k === undefined ? arr.length : k;

  const stack: Array<{ start: number; path: T[] }> = [{ start: 0, path: [] }];
  while (stack.length > 0) {
    const { start, path } = stack.pop()!;
    if (path.length === nk) {
      result.push([...path]);
      continue;
    }
    for (let i = arr.length - 1; i >= start; i--) {
      stack.push({ start: i + 1, path: [...path, arr[i]!] });
    }
  }

  return result;
}

export function permutations<T>(arr: T[], k: number | undefined): T[][] {
  const result: T[][] = [];
  const nk = k === undefined ? arr.length : k;

  function backtrack(path: T[], used: boolean[]) {
    if (path.length === nk) {
      result.push([...path]);
      return;
    }
    for (let i = 0; i < arr.length; i++) {
      if (used[i]) continue;
      used[i] = true;
      path.push(arr[i]!);
      backtrack(path, used);
      path.pop();
      used[i] = false;
    }
  }

  backtrack([], Array(arr.length).fill(false));
  return result;
}

export function t<T>(value: T): T {
  console.log(value);
  return value;
}

export function sort<T>(arr: T[], compareFn?: (a: T, b: T) => number): T[] {
  return [...arr].sort(
    compareFn ??
      ((a, b) => {
        if (a < b) return -1;
        if (a > b) return 1;
        return 0;
      }),
  );
}

export function unreachable(message: string): never {
  throw new Error("Unreachable code reached: " + message);
}

export function mod(n: number, m: number): number {
  return ((n % m) + m) % m;
}

export function assert(condition: any, msg?: string): asserts condition {
  if (!condition) {
    throw new Error(msg ?? "Assertion failed");
  }
}

export function createCachedFunction<Args extends any[], V>(
  fn: (...args: Args) => V,
): (...args: Args) => V {
  const cache = new Map<string, V>();
  return (...args: Args): V => {
    const keyString = JSON.stringify(args);
    if (cache.has(keyString)) {
      return cache.get(keyString)!;
    }
    const result = fn(...args);
    cache.set(keyString, result);
    return result;
  };
}

export function tap<T>(value: T): T {
  console.log(value);
  return value;
}
