/** Nearest points on bicubic, biquadratic and triangulated ANCF surface patches. */
import { bilinear } from './ancf-shell-bilinear';
import { brickInterpolation } from './ancf-brick-shape';
import { serendipity } from './ancf-shell-3833';
import { cubic } from './ancf-contact';
import { blend } from './ancf-beam-kinematics';
import { interpolation, type AncfShellPanel } from './ancf-shell-element';
import { closestTriangles, inner } from './shell-distance';
import { shape } from './ancf-shape';
import { InvalidDeformation } from './nonlinear';

type V = number[];
const axes = [0, 1, 2],
  four = [0, 1, 2, 3],
  sign = [0, 1, -1, 0];
export type AncfShellGeometry = 'hermite' | 'triangles' | 'serendipity' | 'bilinear';
export interface Projection {
  u: number;
  v: number;
  distance: number;
  delta: V;
  linear?: { weights: V; du: V; dv: V };
}
const corners = [
  [0, 0],
  [1, 0],
  [1, 1],
  [0, 1],
] as const;

// The 16 controls vary linearly in the position and gradient DOFs.
// End controls along an edge are the endpoint positions, interior
// controls are displaced by ± one third of the scaled edge derivative.
export function shellNet(e: AncfShellPanel, q: V[], surface: AncfShellGeometry, z: number) {
  if (e.family === '3423') {
    if (surface === 'triangles') return four.map((i) => q[2 * i]!);
    // Degree-elevate both linear directions exactly.
    return four.flatMap((j) => four.map((i) => blend(q, bilinear(e, i / 3, j / 3, z).N)));
  }
  if (e.boundary) {
    const b = e.boundary;
    if (surface === 'triangles') return b.corners.map((i) => q[4 * i]!);
    // Restrict the volume map to the exact cubic face. Tangential
    // gradients follow the cyclic material directions of this chart.
    q = b.corners.flatMap((i) => [
      q[4 * i]!,
      q[4 * i + 1 + b.axes[0]]!,
      q[4 * i + 1 + b.axes[1]]!,
      q[4 * i + 1 + b.axes[2]]!,
    ]);
  }
  if (surface === 'triangles') return four.map((i) => q[(e.family === '3833' ? 3 : 4) * i]!);
  if (e.family === '3833') {
    // Convert the 3 × 3 quadratic samples exactly to a degree-elevated
    // cubic Bernstein net. This preserves existing sweep and distance
    // bounds even for a curved edge that protrudes past both corners.
    const sample = [0, 0.5, 1].map((v) =>
      [0, 0.5, 1].map((u) => blend(q, interpolation(e, u, v, z).N))
    );
    const elevate = (row: V[]) => [
      row[0]!,
      blend(row, [0, 4 / 3, -1 / 3]),
      blend(row, [-1 / 3, 4 / 3, 0]),
      row[2]!,
    ];
    const rows = sample.map(elevate);
    const cols = four.map((i) => elevate(rows.map((r) => r[i]!)));
    return four.flatMap((j) => four.map((i) => cols[i]![j]!));
  }
  const net: V[] = [];
  for (const j of four)
    for (const i of four) {
      const u = i / 3,
        v = j / 3;
      const p = [0, 0, 0];
      for (const [n, [a, b]] of corners.entries()) {
        const x = a ? u : 1 - u,
          y = b ? v : 1 - v;
        const rx = Number(a === Number(i >= 2)) * y,
          ry = Number(b === Number(j >= 2)) * x;
        const w = [
          rx + ry - x * y,
          (rx * sign[i]! * e.lengthX) / 3,
          (ry * sign[j]! * e.lengthY) / 3,
          z * x * y,
        ];
        for (const l of four) for (const k of axes) p[k]! += w[l]! * q[4 * n + l]![k]!;
      }
      net.push(p);
    }
  return net;
}
function basis(t: number) {
  const s = 1 - t;
  return [
    [s ** 3, 3 * s * s * t, 3 * s * t * t, t ** 3],
    [-3 * s * s, 3 * s * (s - 2 * t), 3 * t * (2 * s - t), 3 * t * t],
    [6 * s, 6 * (3 * t - 2), 6 * (1 - 3 * t), 6 * t],
  ] as const;
}
function station(net: V[], u: number, v: number) {
  const a = basis(u),
    b = basis(v);
  function at(i: number, j: number) {
    const w = b[j]!.flatMap((y) => a[i]!.map((x) => x * y));
    return blend(net, w);
  }
  const r = at(0, 0),
    x = at(1, 0),
    y = at(0, 1);
  return {
    delta: r,
    du: inner(x, r),
    dv: inner(y, r),
    xx: inner(x, x) + inner(at(2, 0), r),
    yy: inner(y, y) + inner(at(0, 2), r),
    xy: inner(x, y) + inner(at(1, 1), r),
  };
}
const c3 = [1, 3, 3, 1],
  c6 = [1, 6, 15, 20, 15, 6, 1];
const product = four.map((i) => four.map((j) => (c3[i]! * c3[j]!) / c6[i + j]!));
// Exact coefficients of |x(u,v)-center|² in degree (6,6) Bernstein form.
function squared(net: V[]) {
  const p = Array<number>(49).fill(0);
  for (const j of four)
    for (const i of four)
      for (const b of four)
        for (const a of four)
          p[7 * (j + b) + i + a]! +=
            product[i]![a]! * product[j]![b]! * inner(net[4 * j + i]!, net[4 * b + a]!);
  return p;
}
function halves(p: V, x: boolean) {
  const left = p.slice(),
    right = p.slice();
  for (let row = 0; row < 7; row++) {
    const index = (i: number) => (x ? 7 * row + i : 7 * i + row);
    const t = Array.from({ length: 7 }, (_, i) => p[index(i)]!);
    for (let k = 1; k < 7; k++) {
      for (let i = 0; i < 7 - k; i++) t[i] = 0.5 * (t[i]! + t[i + 1]!);
      left[index(k)] = t[0]!;
      right[index(6 - k)] = t[6 - k]!;
    }
  }
  return [left, right] as const;
}
function hermite(net: V[]): Projection {
  let best: Projection | undefined;
  for (const j of [0, 3]) {
    for (const horizontal of [true, false]) {
      const foot = cubic(four.map((i) => net[horizontal ? 4 * j + i : 4 * i + j]!));
      if (!best || foot.distance < best.distance)
        best = {
          u: horizontal ? foot.parameter : j / 3,
          v: horizontal ? j / 3 : foot.parameter,
          delta: foot.delta,
          distance: foot.distance,
        };
    }
  }
  const p = squared(net);
  if (!p.every(Number.isFinite) || !best)
    throw new InvalidDeformation('Invalid Hermite shell projection');
  const tolerance = 64 * Number.EPSILON * Math.max(...p.map(Math.abs));
  // Newton accelerates regular interior projections. Bernstein lower bounds
  // and derivative sign tests eliminate other cells globally. No fixed grid
  // of contact stations is used to accept or exclude an impact.
  function refine(u: number, v: number) {
    for (let iter = 0; iter < 15; iter++) {
      const { delta, du, dv, xx, xy, yy } = station(net, u, v),
        det = xx * yy - xy * xy;
      if (!(xx > 0 && det > 1e-13 * xx * yy)) return false;
      const a = (xy * dv - yy * du) / det,
        b = (xy * du - xx * dv) / det;
      if (Math.max(Math.abs(a), Math.abs(b)) < 1e-13) {
        const distance = Math.hypot(...delta);
        if (distance < best!.distance) best = { u, v, delta, distance };
        return true;
      }
      u += a;
      v += b;
      if (!(u > 0 && u < 1 && v > 0 && v < 1)) return false;
    }
    return false;
  }
  let budget = 4096;
  function visit(c: V, x: number, y: number, w: number, h: number, depth: number) {
    if (Math.min(...c) >= best!.distance ** 2 - tolerance) return;
    if (--budget < 0 || depth >= 80)
      throw new InvalidDeformation('Unresolved ANCF shell projection');
    let xmin = Infinity,
      ymin = Infinity,
      xmax = -Infinity,
      ymax = -Infinity;
    for (let j = 0; j < 7; j++)
      for (let i = 0; i < 7; i++) {
        const k = 7 * j + i;
        if (i < 6) {
          const d = c[k + 1]! - c[k]!;
          xmin = Math.min(xmin, d);
          xmax = Math.max(xmax, d);
        }
        if (j < 6) {
          const d = c[k + 7]! - c[k]!;
          ymin = Math.min(ymin, d);
          ymax = Math.max(ymax, d);
        }
      }
    if (xmin > 0 || xmax < 0 || ymin > 0 || ymax < 0) return;
    if (depth % 6 === 0) refine(x + 0.5 * w, y + 0.5 * h);
    const split = w >= h;
    const [a, b] = halves(c, split);
    const dw = split ? w / 2 : w,
      dh = split ? h : h / 2;
    visit(a, x, y, dw, dh, depth + 1);
    visit(b, x + (w - dw), y + (h - dh), dw, dh, depth + 1);
  }
  visit(p, 0, 0, 1, 1, 0);
  return best;
}
export function projectShell(net: V[], triangle?: 0 | 1): Projection {
  if (net.length === 16) return hermite(net);
  const { linear, weights, u, v, delta, distance } = closestTriangles(net, undefined, triangle);
  return { u, v, delta, distance, linear: { weights, ...linear! } };
}
/** Shape and first and second derivatives on the active feature.
 * For a triangle use the independent coordinates of its face or edge. */
export function projectionShape(e: AncfShellPanel, foot: Projection, z: number) {
  const { linear, u, v } = foot;
  const xx = Array<number>(e.initial.length).fill(0),
    xy = xx.slice(),
    yy = xx.slice();
  if (linear) {
    const slots = (w: V) => {
      const result = Array<number>(e.initial.length).fill(0);
      for (const [i, a] of w.entries())
        result[
          (e.family === '3423' ? 2 : e.family === '3833' ? 3 : 4) * (e.boundary?.corners[i] ?? i)
        ] = a;
      return result;
    };
    return {
      N: slots(linear.weights),
      x: slots(linear.du),
      y: slots(linear.dv),
      xx,
      xy,
      yy,
      activeX: linear.du.some(Boolean),
      activeY: linear.dv.some(Boolean),
    };
  }
  if (e.boundary || e.family === '3423') {
    const { N, dx, dy, xx, xy, yy } = e.boundary
      ? brickInterpolation(e, u, v, z, true)
      : bilinear(e, u, v, z, true);
    return { N, x: dx, y: dy, xx, xy, yy, activeX: u > 0 && u < 1, activeY: v > 0 && v < 1 };
  }
  if (e.family === '3833') {
    const { N, dx, dy, xx, xy, yy } = serendipity(e, u, v, z, true);
    return { N, x: dx, y: dy, xx, xy, yy, activeX: u > 0 && u < 1, activeY: v > 0 && v < 1 };
  }
  const { N, dx, dy } = interpolation(e, u, v, z);
  const L = e.lengthX,
    W = e.lengthY,
    h = shape(u, L),
    b = shape(v, W);
  for (const [id, [a, c]] of corners.entries()) {
    const i = 4 * id,
      rx = a ? u : 1 - u,
      ry = c ? v : 1 - v,
      s = a ? 1 : -1,
      t = c ? 1 : -1;
    xx[i] = h.R[2 * a]! * ry;
    xx[i + 1] = h.R[2 * a + 1]! * ry;
    yy[i] = b.R[2 * c]! * rx;
    yy[i + 2] = b.R[2 * c + 1]! * rx;
    xy[i] = (h.T[2 * a]! * t) / W + (b.T[2 * c]! * s) / L - (s * t) / (L * W);
    xy[i + 1] = (h.T[2 * a + 1]! * t) / W;
    xy[i + 2] = (b.T[2 * c + 1]! * s) / L;
    xy[i + 3] = (z * s * t) / (L * W);
  }
  return { N, x: dx, y: dy, xx, xy, yy, activeX: u > 0 && u < 1, activeY: v > 0 && v < 1 };
}
