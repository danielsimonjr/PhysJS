/** Serendipity surface with an independent quadratic thickness field.
 * Position, first and second through-thickness derivatives are interpolated
 * by the same eight surface basis functions. The local coordinates u,v in
 * [0,1] follow the 3443 convention, z is a physical coordinate in metres. */
import type { ShellGeometry } from './ancf-shell-element';

const sites = [
  [-1, -1],
  [1, -1],
  [1, 1],
  [-1, 1],
  [0, -1],
  [1, 0],
  [0, 1],
  [-1, 0],
] as const;
type V = number[];
function trio(out: V, a: number, z: number) {
  out.push(a, a * z, 0.5 * a * z * z);
}

export function serendipity(g: ShellGeometry, u: number, v: number, z: number, second = false) {
  const r = 2 * u - 1,
    s = 2 * v - 1;
  const x = 2 / g.lengthX,
    y = 2 / g.lengthY;
  const N: V = [],
    dx: V = [],
    dy: V = [],
    dz: V = [];
  const xx: V = [],
    xy: V = [],
    yy: V = [],
    xz: V = [],
    yz: V = [];
  for (const [a, b] of sites) {
    const R = a * r,
      S = b * s;
    let q: number, qr: number, qs: number;
    if (!a) {
      q = 0.5 * (1 - r * r) * (1 + S);
      qr = -r * (1 + S);
      qs = 0.5 * b * (1 - r * r);
      if (second) {
        trio(xx, -x * x * (1 + S), z);
        trio(xy, -x * y * b * r, z);
        trio(yy, 0, z);
      }
    } else if (!b) {
      q = 0.5 * (1 - s * s) * (1 + R);
      qr = 0.5 * a * (1 - s * s);
      qs = -s * (1 + R);
      if (second) {
        trio(xx, 0, z);
        trio(xy, -x * y * a * s, z);
        trio(yy, -y * y * (1 + R), z);
      }
    } else {
      q = 0.25 * (1 + R) * (1 + S) * (R + S - 1);
      qr = 0.25 * a * (1 + S) * (2 * R + S);
      qs = 0.25 * b * (1 + R) * (2 * S + R);
      if (second) {
        trio(xx, 0.5 * x * x * (1 + S), z);
        trio(xy, 0.25 * x * y * a * b * (2 * R + 2 * S + 1), z);
        trio(yy, 0.5 * y * y * (1 + R), z);
      }
    }
    trio(N, q, z);
    trio(dx, x * qr, z);
    trio(dy, y * qs, z);
    dz.push(0, q, q * z);
    if (second) {
      xz.push(0, x * qr, x * qr * z);
      yz.push(0, y * qs, y * qs * z);
    }
  }
  return { N, dx, dy, dz, xx, xy, yy, xz, yz };
}
