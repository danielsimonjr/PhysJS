import { add, cross, dot, scale, sub } from '../collision/vector';

/** Volume data for a soft body. */
export interface Volume {
  value: number;
  gradient: number[][];
}

/** Signed measure and all its particle derivatives, in the current configuration. */
export function simplex(x: number[][]): Volume {
  const u = sub(x[1]!, x[0]!),
    v = sub(x[2]!, x[0]!);
  let g: number[][];
  if (x.length === 3) {
    g = [
      [v[1]! / 2, -v[0]! / 2],
      [-u[1]! / 2, u[0]! / 2],
    ];
  } else {
    const w = sub(x[3]!, x[0]!);
    g = [cross(v, w), cross(w, u), cross(u, v)].map((y) => scale(y, 1 / 6));
  }
  return { value: dot(u, g[0]!), gradient: [scale(g.reduce(add), -1), ...g] };
}

/** Outward-oriented exposed facets. Duplicate internal facets cancel. */
export function exterior(cells: readonly (readonly number[])[]): number[][] {
  const faces = new Map<string, number[]>();
  const seen = new Set<string>();
  for (const nodes of cells) {
    const a = nodes[0]!,
      b = nodes[1]!,
      c = nodes[2]!,
      d = nodes[3]!;
    const local =
      nodes.length === 3
        ? [
            [a, b],
            [b, c],
            [c, a],
          ]
        : [
            [b, c, d],
            [a, d, c],
            [a, b, d],
            [a, c, b],
          ];
    for (const face of local) {
      const key = [...face].sort((i, j) => i - j).join(',');
      if (seen.has(key)) throw new RangeError('nonmanifold soft cell facet');
      const prior = faces.get(key);
      if (prior) {
        const opposite =
          face.length === 2
            ? prior[0] !== face[0]
            : prior[(prior.indexOf(face[1]!) + 1) % 3] === face[0];
        if (!opposite) throw new RangeError('inconsistent soft cell orientation');
        faces.delete(key);
        seen.add(key);
      } else faces.set(key, face);
    }
  }
  return [...faces.values()];
}

/** Check that the oriented faces form a closed surface. */
export function isClosed(surface: readonly (readonly number[])[]): boolean {
  const balance = new Map<string, number>();
  function count(key: string, sign: number) {
    balance.set(key, (balance.get(key) ?? 0) + sign);
  }
  for (const face of surface) {
    if (face.length === 2) {
      count(String(face[0]), 1);
      count(String(face[1]), -1);
    } else
      for (let k = 0; k < 3; k++) {
        const i = face[k]!,
          j = face[(k + 1) % 3]!;
        count(i < j ? i + ',' + j : j + ',' + i, i < j ? 1 : -1);
      }
  }
  return balance.size > 0 && [...balance.values()].every((x) => x === 0);
}

/** The signed area or volume of a closed surface, evaluated relative to a nearby point. */
export function enclosed(positions: number[][], surface: readonly (readonly number[])[]): Volume {
  const origin = positions[surface[0]![0]!]!;
  const x = positions.map((p) => sub(p, origin));
  const gradient = positions.map((p) => p.map(() => 0));
  let value = 0;
  for (const face of surface) {
    const i = face[0]!,
      j = face[1]!,
      k = face[2]!;
    const a = x[i]!,
      b = x[j]!;
    if (face.length === 2) {
      value += (a[0]! * b[1]! - a[1]! * b[0]!) / 2;
      gradient[i]![0]! += b[1]! / 2;
      gradient[i]![1]! -= b[0]! / 2;
      gradient[j]![0]! -= a[1]! / 2;
      gradient[j]![1]! += a[0]! / 2;
    } else {
      const c = x[k]!,
        da = scale(cross(b, c), 1 / 6);
      value += dot(a, da);
      gradient[i] = add(gradient[i]!, da);
      gradient[j] = add(gradient[j]!, scale(cross(c, a), 1 / 6));
      gradient[k] = add(gradient[k]!, scale(cross(a, b), 1 / 6));
    }
  }
  return { value, gradient };
}

/** Return the same key for either ordering of a particle pair. */
export function softPair(a: number, b: number) {
  return a < b ? a + ',' + b : b + ',' + a;
}
