// A bilinear panel cut by a plane can have two disjoint wet regions.
// Split at edge crossings before integrating along the wet part of each
// parametric column. This also resolves a very narrow immersed strip.
import { surfaceQuadrature } from './ancf-shell-element';

type Visit = (r: number, s: number, weight: number) => void;
export function wetQuadrature(head: number[], visit: Visit, area = false) {
  const [a, b, c, d] = head as [number, number, number, number];
  if (Math.max(a, b, c, d) <= 0) return;
  const edge = (x: number, y: number, r: number) => 0.5 * ((1 - r) * x + (1 + r) * y);
  const lower = (r: number) => edge(a, b, r),
    upper = (r: number) => edge(d, c, r);
  const cuts = [-1, 1];
  for (const [x, y] of [
    [a, b],
    [d, c],
  ] as const) {
    if ((x > 0 && y <= 0) || (y > 0 && x <= 0))
      cuts.push(Math.max(-1, Math.min(1, (x + y) / (x - y))));
  }
  cuts.sort((x, y) => x - y);

  function strip(l: number, h: number, depth: number) {
    if (h <= l) return;
    const m = (l + h) * 0.5;
    const bottom = lower(m),
      top = upper(m);
    if (Math.max(bottom, top) <= 0) return;
    const full = Math.min(bottom, top) >= 0;
    if (!full && depth < 30) {
      // A hyperbolic waterline has a linear denominator. Bound its
      // variation across a Gauss interval. Simultaneous zero endpoints
      // correspond to a constant crossing on the open strip.
      const dl = Math.abs(upper(l) - lower(l)),
        dh = Math.abs(upper(h) - lower(h));
      const low = Math.min(dl, dh),
        high = Math.max(dl, dh);
      if (low < 0.6 * high && low > 1e-14 * high && m !== l && m !== h) {
        strip(l, m, depth + 1);
        strip(m, h, depth + 1);
        return;
      }
    }
    for (const [r, w] of surfaceQuadrature[full && !area ? 3 : 7]) {
      const x = m + 0.5 * (h - l) * r,
        b = lower(x),
        t = upper(x);
      if (b <= 0 && t <= 0) continue;
      const y0 = b >= 0 ? -1 : (b + t) / (b - t),
        y1 = t >= 0 ? 1 : (b + t) / (b - t);
      for (const [s, v] of surfaceQuadrature[area ? 7 : 2]) {
        const y = 0.5 * ((1 - s) * y0 + (1 + s) * y1);
        visit(x, y, 0.25 * (h - l) * (y1 - y0) * w * v);
      }
    }
  }
  for (let i = 1; i < cuts.length; i++) strip(cuts[i - 1]!, cuts[i]!, 0);
}
