/** Certify strict positivity of a tensor-product Bernstein polynomial.
 * Unresolved cells are rejected after a bounded number of subdivisions. */
export function positiveBernstein(
  net: number[],
  { lines, vertices }: { lines: number[][][]; vertices: number[] }
) {
  let budget = 1024;
  function check(c: number[], depth: number): boolean {
    if (!c.every(Number.isFinite)) return false;
    if (c.every((x) => x > 0)) return true;
    if (depth >= 24 || --budget < 0 || vertices.some((i) => c[i]! <= 0)) return false;
    // Bisect along the axis with the greatest departure from linearity.
    let curvature = -1,
      chosen = lines[0]!;
    for (const axis of lines)
      for (const line of axis)
        for (let i = 0; i < line.length - 2; i++) {
          const magnitude = Math.abs(c[line[i]!]! - 2 * c[line[i + 1]!]! + c[line[i + 2]!]!);
          if (magnitude > curvature) {
            curvature = magnitude;
            chosen = axis;
          }
        }
    const a = c.slice(),
      b = c.slice();
    for (const line of chosen) {
      const n = line.length;
      const temp = line.map((i) => c[i]!);
      for (let level = 1; level < n; level++) {
        for (let i = 0; i < n - level; i++) temp[i] = 0.5 * (temp[i]! + temp[i + 1]!);
        a[line[level]!] = temp[0]!;
        b[line[n - 1 - level]!] = temp[n - 1 - level]!;
      }
    }
    return check(a, depth + 1) && check(b, depth + 1);
  }
  return check(net, 0);
}
