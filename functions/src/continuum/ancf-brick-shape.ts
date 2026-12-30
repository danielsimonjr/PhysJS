/** Tricubic Hermite interpolation with corner values and three partials.
 * The mixed node derivatives are replaced by blending the three families
 * of cubic edges. Subtract two copies of the common trilinear field. */
import { shape } from './ancf-shape';
import type { ShellGeometry } from './ancf-shell-element';
type V = number[];
export type BrickDimensions = readonly [number, number, number];
const axes = [0, 1, 2] as const;
const corners = [
  [0, 0, 0],
  [1, 0, 0],
  [1, 1, 0],
  [0, 1, 0],
  [0, 0, 1],
  [1, 0, 1],
  [1, 1, 1],
  [0, 1, 1],
] as const;
export interface AncfBrickBoundary {
  /** Index in the model's bricks array. */
  readonly brick: number;
  /** −X, +X, −Y, +Y, −Z, +Z respectively. */
  readonly face: number;
  /** In-plane directions followed by the normal material axis. */
  readonly axes: readonly [number, number, number];
  /** Local brick corners in face order. */
  readonly corners: readonly number[];
  readonly dimensions: BrickDimensions;
}
export function boundary(
  brick: number,
  face: number,
  dimensions: BrickDimensions
): AncfBrickBoundary {
  const k = Math.floor(face / 2),
    i = (k + 1) % 3,
    j = (k + 2) % 3;
  const axes = (face % 2 ? [i, j, k] : [j, i, k]) as [number, number, number];
  const ids = [
    [0, 0],
    [1, 0],
    [1, 1],
    [0, 1],
  ].map(([a, b]) =>
    corners.findIndex((c) => c[axes[0]] === a && c[axes[1]] === b && c[k] === face % 2)
  );
  return { brick, face, axes, corners: ids, dimensions };
}
export function brickParameters(face: AncfBrickBoundary, u: number, v: number) {
  const at = [0, 0, 0];
  at[face.axes[0]] = u;
  at[face.axes[1]] = v;
  at[face.axes[2]] = face.face % 2;
  return at;
}
export function brickShape(
  dimensions: BrickDimensions,
  t: V,
  face?: AncfBrickBoundary,
  second = false
) {
  const basis = axes.map((i) => {
    const p = shape(t[i]!, dimensions[i]);
    const d = 1 / dimensions[i];
    return [
      { l: [1 - t[i]!, t[i]!], h: p.N },
      { l: [-d, d], h: p.T },
      { l: [0, 0], h: p.R },
    ];
  });
  const [ix, iy, iz] = face?.axes ?? axes;
  const normal = face && !(face.face % 2) ? -1 : 1;
  const order = [0, 0, 0];
  function row(x: number, y: number, z: number) {
    order[ix] = x;
    order[iy] = y;
    order[iz] = z;
    const A = basis[0]![order[0]!]!,
      B = basis[1]![order[1]!]!,
      C = basis[2]![order[2]!]!;
    const w: V = [];
    for (const [a, b, c] of corners) {
      const p = A.l[a]!,
        q = B.l[b]!,
        r = C.l[c]!;
      w.push(
        (A.h[2 * a]! - 2 * p) * q * r + B.h[2 * b]! * p * r + C.h[2 * c]! * p * q,
        A.h[2 * a + 1]! * q * r,
        B.h[2 * b + 1]! * p * r,
        C.h[2 * c + 1]! * p * q
      );
    }
    if (z && normal < 0) for (let i = 0; i < w.length; i++) w[i] = -w[i]!;
    return w;
  }
  return {
    N: row(0, 0, 0),
    dx: row(1, 0, 0),
    dy: row(0, 1, 0),
    dz: row(0, 0, 1),
    xx: second ? row(2, 0, 0) : [],
    xy: second ? row(1, 1, 0) : [],
    yy: second ? row(0, 2, 0) : [],
    xz: second ? row(1, 0, 1) : [],
    yz: second ? row(0, 1, 1) : [],
  };
}
export function brickInterpolation(
  e: ShellGeometry,
  u: number,
  v: number,
  z: number,
  second = false
) {
  const h = e.boundary;
  return h
    ? brickShape(h.dimensions, brickParameters(h, u, v), h, second)
    : brickShape(
        [e.lengthX, e.lengthY, e.thickness],
        [u, v, z / e.thickness + 0.5],
        undefined,
        second
      );
}
