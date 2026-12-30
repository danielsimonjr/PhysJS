import type { Proxy } from './collision/proxy';
import { add, dot, scale } from './collision/vector';

// Proxies may be unordered, flat or of zero radius. No solid mass or centering is required.
export function cloud(vertices: number[][], radius: number, planar: boolean): Proxy {
  const n = vertices.length;
  const center = scale(
    vertices.reduce((a, b) => add(a, b)),
    1 / n
  );
  return {
    core: n === 1 ? 'point' : n === 2 ? 'segment' : 'polytope',
    radius,
    center,
    ...(planar && { planar: vertices }),
    ...(n <= 2 && { ends: [vertices[0]!, vertices[n - 1]!] as const }),
    support: (d) => [...vertices.reduce((p, q) => (dot(p, d) >= dot(q, d) ? p : q))],
    feature(d) {
      const height = dot(this.support(d), d);
      return vertices.filter((p) => dot(p, d) === height);
    },
  };
}
