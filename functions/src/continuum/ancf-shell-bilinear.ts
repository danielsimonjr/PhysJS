/** Independent bilinear fields for the reference surface and its director.
 * u and v run from 0 to 1. The outputs differentiate in metres. */
import type { ShellGeometry } from './ancf-shell-element';
type V = number[];
const corners = [
  [0, 0],
  [1, 0],
  [1, 1],
  [0, 1],
] as const;
export function bilinear(g: ShellGeometry, u: number, v: number, z: number, second = false) {
  const N: V = [],
    dx: V = [],
    dy: V = [],
    dz: V = [];
  const xx: V = [],
    xy: V = [],
    yy: V = [],
    xz: V = [],
    yz: V = [];
  for (const [a, b] of corners) {
    const x = a ? u : 1 - u,
      y = b ? v : 1 - v;
    const s = (a ? 1 : -1) / g.lengthX,
      t = (b ? 1 : -1) / g.lengthY;
    N.push(x * y, x * y * z);
    dx.push(s * y, s * y * z);
    dy.push(t * x, t * x * z);
    dz.push(0, x * y);
    if (second) {
      xx.push(0, 0);
      xy.push(s * t, s * t * z);
      yy.push(0, 0);
      xz.push(0, s * y);
      yz.push(0, t * x);
    }
  }
  return { N, dx, dy, dz, xx, xy, yy, xz, yz };
}
