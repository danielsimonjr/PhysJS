import { dot, length } from '../collision/vector';

export interface PressureSample {
  depth: number;
  g: number[];
  position: number[];
}
type Samples = Map<number, PressureSample>;
type Cell = { a: Samples; b: Samples };

// Split an area estimate in its tangent plane. Each sample belongs to
// one cell, including its full vector gradient and its depth term.
export function pressureGrid(
  first: Samples,
  second: Samples,
  direction: number[],
  dims: number,
  split: number
) {
  const x = direction[0]!,
    y = direction[1]!,
    z = direction[2] ?? 0;
  // Duff et al., Building an Orthonormal Basis, Revisited. Choose
  // the pole with the larger denominator to avoid cancellation.
  const sign = z < 0 ? -1 : 1;
  const a = -1 / (sign + z);
  const b = x * y * a;
  const u = dims === 2 ? [-y, x, 0] : [1 + sign * x * x * a, sign * b, -sign * x];
  const v = dims === 2 ? [0, 0, 0] : [b, sign + y * y * a, -y];
  let lo = Infinity,
    hi = -Infinity,
    bottom = Infinity,
    top = -Infinity;
  const points = [];
  for (const [side, vertices] of [
    ['a', first],
    ['b', second],
  ] as const) {
    for (const [id, sample] of vertices) {
      if (!length(sample.g)) continue;
      const s = dot(sample.position, u);
      const t = dot(sample.position, v);
      lo = Math.min(lo, s);
      hi = Math.max(hi, s);
      bottom = Math.min(bottom, t);
      top = Math.max(top, t);
      points.push({ side, id, sample, s, t });
    }
  }
  function bin(value: number, min: number, max: number) {
    return max > min ? Math.min(split - 1, Math.floor(((value - min) / (max - min)) * split)) : 0;
  }
  const cells = new Map<number, Cell>();
  for (const p of points) {
    const key = bin(p.t, bottom, top) + split * bin(p.s, lo, hi);
    let cell = cells.get(key);
    if (!cell) {
      cell = { a: new Map(), b: new Map() };
      cells.set(key, cell);
    }
    cell[p.side].set(p.id, p.sample);
  }
  // A row needs support on both bodies. Merge otherwise isolated
  // gradients into the closest cell with samples on both sides.
  const active = [...cells].filter(([, c]) => c.a.size && c.b.size);
  if (active.length < 2) return [];
  active.sort(([i], [j]) => i - j);
  for (const [key, cell] of cells) {
    if (cell.a.size && cell.b.size) continue;
    let best = Infinity;
    let target = active[0]![1];
    for (const [i, other] of active) {
      const distance =
        ((key % split) - (i % split)) ** 2 + (Math.floor(key / split) - Math.floor(i / split)) ** 2;
      if (distance < best) {
        target = other;
        best = distance;
      }
    }
    for (const side of ['a', 'b'] as const)
      for (const [id, value] of cell[side]) target[side].set(id, value);
  }
  return active.map(([, c]) => c);
}
