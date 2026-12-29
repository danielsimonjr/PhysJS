/** Predicates operate after translation and scaling by the longest side.
 * Every vertical slab of non-intersecting loops is a set of trapezoids. */
export const EPS = 1e-11;
type Point = number[];
type Edge = [Point, Point];
const orient = (a: Point, b: Point, c: Point, x = 0, y = 1) =>
  (b[x]! - a[x]!) * (c[y]! - a[y]!) - (b[y]! - a[y]!) * (c[x]! - a[x]!);

/** CCW convex boundary in a coordinate projection. Also orders the cut
 * polygon of a 3D plane by dropping its dominant normal coordinate. */
export function boundary(points: Point[], x = 0, y = 1) {
  const sorted = [...points].sort((a, b) => a[x]! - b[x]! || a[y]! - b[y]!);
  const half = (list: Point[]) => {
    const side: Point[] = [];
    for (const p of list) {
      const last = side.at(-1);
      if (last && Math.abs(last[x]! - p[x]!) <= EPS && Math.abs(last[y]! - p[y]!) <= EPS) continue;
      while (side.length > 1) {
        const a = side.at(-2)!,
          b = side.at(-1)!;
        if (orient(a, b, p, x, y) > EPS * Math.hypot(p[x]! - a[x]!, p[y]! - a[y]!)) break;
        side.pop();
      }
      side.push(p);
    }
    side.pop();
    return side;
  };
  return [...half(sorted), ...half(sorted.reverse())];
}

function validate(edges: Edge[]) {
  const degree = new Map<Point, number>();
  for (const [a, b] of edges) {
    if (Math.hypot(a[0]! - b[0]!, a[1]! - b[1]!) <= EPS)
      throw new RangeError('degenerate polygon edge');
    for (const p of [a, b]) degree.set(p, (degree.get(p) ?? 0) + 1);
  }
  if ([...degree.values()].some((d) => d !== 2))
    throw new RangeError('expected closed polygon loops');
  const segments = edges
    .map<Edge>(([a, b]) => (a[0]! < b[0]! ? [a, b] : [b, a]))
    .sort((p, q) => p[0]![0]! - q[0]![0]!);
  for (let i = 0; i < segments.length; i++) {
    const [a, b] = segments[i]!;
    for (let j = i + 1; j < segments.length; j++) {
      const [c, d] = segments[j]!;
      if (c[0]! > b[0]! + EPS) break;
      if (
        Math.max(a[1]!, b[1]!) + EPS < Math.min(c[1]!, d[1]!) ||
        Math.min(a[1]!, b[1]!) - EPS > Math.max(c[1]!, d[1]!)
      )
        continue;
      const shared = a === c || a === d ? a : b === c || b === d ? b : undefined;
      if (shared) {
        const u = shared === a ? b : a,
          v = shared === c ? d : c;
        if (
          Math.abs(orient(shared, u, v)) <= EPS * EPS &&
          (u[0]! - shared[0]!) * (v[0]! - shared[0]!) +
            (u[1]! - shared[1]!) * (v[1]! - shared[1]!) >
            0
        )
          throw new RangeError('overlapping polygon edges');
        continue;
      }
      const sameSide = (s: number, t: number) => (s > EPS && t > EPS) || (s < -EPS && t < -EPS);
      if (
        !sameSide(orient(a, b, c), orient(a, b, d)) &&
        !sameSide(orient(c, d, a), orient(c, d, b))
      )
        throw new RangeError('polygon loops must not intersect or touch');
    }
  }
}

function inside(loop: Point[], p: Point) {
  let inLoop = false;
  for (let i = 0; i < loop.length; i++) {
    const a = loop[i]!,
      b = loop[(i + 1) % loop.length]!;
    if (
      a[1]! > p[1]! !== b[1]! > p[1]! &&
      p[0]! < a[0]! + ((p[1]! - a[1]!) * (b[0]! - a[0]!)) / (b[1]! - a[1]!)
    )
      inLoop = !inLoop;
  }
  return inLoop;
}

interface Strip {
  low: Point[];
  high: Point[];
}
const at = (e: Edge, x: number) => {
  const [a, b] = e;
  if (x === a[0]) return a[1]!;
  if (x === b[0]) return b[1]!;
  return a[1]! + ((x - a[0]!) * (b[1]! - a[1]!)) / (b[0]! - a[0]!);
};

/** Pair sorted crossings by parity. A strip can extend only over a complete
 * shared side, with nondecreasing lower and nonincreasing upper slopes. */
export function partitionLoops(edges: Edge[], rings?: Point[][]) {
  // Symmetric vertices generated with sin/cos often differ by only a
  // rounding unit in X. Snap those cuts before constructing thin slabs.
  const vertices = [...new Set(edges.flat())].sort((a, b) => a[0]! - b[0]!);
  let cut = -Infinity;
  for (const p of vertices) {
    if (p[0]! - cut > EPS) cut = p[0]!;
    else p[0] = cut;
  }
  validate(edges);
  if (rings) {
    for (const hole of rings.slice(1)) {
      if (
        !inside(rings[0]!, hole[0]!) ||
        rings.slice(1).some((other) => other !== hole && inside(other, hole[0]!))
      )
        throw new RangeError('holes must lie inside the outer loop and outside one another');
    }
  }
  const xs = [...new Set(vertices.map((p) => p[0]!))];
  const events = new Map<number, Edge[]>();
  for (const e of edges) {
    if (e[0][0] === e[1][0]) continue;
    for (const p of e) {
      const list = events.get(p[0]!) ?? [];
      list.push(e);
      events.set(p[0]!, list);
    }
  }
  const current = new Set<Edge>();
  const strips: Strip[] = [];
  let prev = new Map<number, Strip>();
  let measure = 0;
  for (let i = 1; i < xs.length; i++) {
    const left = xs[i - 1]!,
      right = xs[i]!,
      mid = (left + right) / 2;
    for (const e of events.get(left) ?? []) {
      if (!current.delete(e)) current.add(e);
    }
    const active = [...current].sort((a, b) => at(a, mid) - at(b, mid));
    if (active.length % 2) throw new RangeError('incomplete polygon section');
    const next = new Map<number, Strip>();
    for (let j = 0; j < active.length; j += 2) {
      const low = active[j]!,
        high = active[j + 1]!;
      const l = at(low, left),
        h = at(high, left);
      const lo = [right, at(low, right)],
        hi = [right, at(high, right)];
      measure += (right - left) * (at(high, mid) - at(low, mid));
      let s = prev.get(l);
      if (
        !s ||
        s.high.at(-1)![1] !== h ||
        orient(s.low.at(-2)!, s.low.at(-1)!, lo) < -EPS * (right - s.low.at(-2)![0]!) ||
        orient(s.high.at(-2)!, s.high.at(-1)!, hi) > EPS * (right - s.high.at(-2)![0]!)
      ) {
        s = { low: [[left, l]], high: [[left, h]] };
        strips.push(s);
      }
      s.low.push(lo);
      s.high.push(hi);
      next.set(lo[1]!, s);
    }
    prev = next;
  }
  return { parts: strips.map((s) => boundary([...s.low, ...s.high])), measure };
}
