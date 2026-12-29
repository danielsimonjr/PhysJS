type Pair = (i: number, j: number, distance: number) => void;

/** Traverse one copy of each pair with overlapping support in deterministic order. */
export function neighbors(x: Float64Array, h: number, visit: Pair, inclusive = false): void {
  const cells = new Map<string, number[]>();
  for (let i = 0; i < x.length / 3; i++) {
    const a = Math.floor(x[3 * i]! / h),
      b = Math.floor(x[3 * i + 1]! / h),
      c = Math.floor(x[3 * i + 2]! / h);
    if (!Number.isSafeInteger(a) || !Number.isSafeInteger(b) || !Number.isSafeInteger(c))
      throw new RangeError('Position outside grid index range');
    for (let u = -1; u <= 1; u++)
      for (let v = -1; v <= 1; v++)
        for (let w = -1; w <= 1; w++) {
          const indices = cells.get(`${a + u},${b + v},${c + w}`);
          if (!indices) continue;
          for (const j of indices) {
            const distance = Math.hypot(
              x[3 * i]! - x[3 * j]!,
              x[3 * i + 1]! - x[3 * j + 1]!,
              x[3 * i + 2]! - x[3 * j + 2]!
            );
            if (distance < h || (inclusive && distance === h)) visit(i, j, distance);
          }
        }
    const key = `${a},${b},${c}`;
    const group = cells.get(key);
    if (group) group.push(i);
    else cells.set(key, [i]);
  }
}
