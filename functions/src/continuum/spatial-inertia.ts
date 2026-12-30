import { quaternionConjugate, quaternionRotate } from '@danielsimonjr/mathts-functions';
import { cross, dot, sub } from '../collision/vector';
import { shape, type Facet } from './shell';
import type { SpatialState } from './spatial-system';
import type { SpatialAdd } from './spatial-linear';

// One Gauss cell per corner, using the element center tangents for the
// dimensions of its equivalent half-size parallelepiped. The second
// moment through the thickness also covers nonuniform laminate density.
export function addPanelMass(
  e: Facet,
  areas: readonly number[],
  mass: Float64Array,
  products: Float64Array
) {
  const { xr, yr, xs, ys } = shape(e, 0, 0);
  const edge = (x: number, y: number) => e.x.map((a, k) => 2 * (a * x + e.y[k]! * y));
  const t = Math.sqrt((12 * e.secondMoment) / e.massPerArea);
  const spans = [edge(xr, yr), edge(xs, ys), e.z.map((a) => a * t)];
  // The centroidal inertia tensor of a cell with edge vectors v/2 is
  // m/48 * sum[(v·v)I − vvᵀ], expressed in the reference frame.
  for (let k = 0; k < 4; k++) {
    const i = e.dofs[6 * k]!;
    const m = e.massPerArea * areas[k]!;
    for (let a = 0; a < 3; a++) {
      mass[i + a]! += m;
      const b = (a + 1) % 3;
      for (const v of spans) {
        mass[i + 3 + a]! += (m * (v[b]! ** 2 + v[(a + 2) % 3]! ** 2)) / 48;
        products[i / 2 + a]! -= (m * v[a]! * v[b]!) / 48;
      }
    }
  }
}

type Inertia = Pick<SpatialState, 'mass' | 'rotaryProducts'>;

/** Moment of momentum about the node, in the same inertial axes as w. */
export function rotaryMomentum(s: Inertia, node: number, q: number[], w: number[]) {
  const k = 6 * node + 3;
  const products = s.rotaryProducts;
  if (!products) return w.map((x, i) => x * s.mass[k + i]!);
  const v = quaternionRotate(quaternionConjugate(q), w);
  const p = v.map((x, i) => {
    const b = (i + 2) % 3;
    return (
      s.mass[k + i]! * x +
      products[3 * node + i]! * v[(i + 1) % 3]! +
      products[3 * node + b]! * v[b]!
    );
  });
  return quaternionRotate(q, p);
}

export function shellKinetic(s: SpatialState, rotation: Float64Array) {
  if (!s.rotaryProducts) return s.velocity.reduce((sum, v, i) => sum + 0.5 * s.mass[i]! * v * v, 0);
  let sum = 0;
  for (let i = 0; i < s.mass.length; i += 6) {
    const q = Array.from(rotation.subarray((i * 2) / 3, (i * 2) / 3 + 4));
    const w = Array.from(s.velocity.subarray(i + 3, i + 6));
    const v = Array.from(s.velocity.subarray(i, i + 3));
    sum += s.mass[i]! * dot(v, v) + dot(w, rotaryMomentum(s, i / 6, q, w));
  }
  return sum / 2;
}

// Residual contribution I(q) r / h², r = log(q q_old⁻¹).
// Left perturbation δ gives δ × (I r) + I (Dlog δ − δ × r).
export function addRotaryInertia(
  s: Inertia,
  i: number,
  q: number[],
  r: number[],
  jacobian: number[][],
  factor: number,
  internal: Float64Array,
  add: SpatialAdd
) {
  const moment = rotaryMomentum(s, i / 6, q, r);
  for (let a = 0; a < 3; a++) {
    internal[i + 3 + a]! += factor * moment[a]!;
    const axis = [0, 0, 0];
    axis[a] = 1;
    const spin = cross(axis, moment);
    const local = sub(
      jacobian.map((row) => row[a]!),
      cross(axis, r)
    );
    const derivative = rotaryMomentum(s, i / 6, q, local);
    for (let b = 0; b < 3; b++) add(i + 3 + b, i + 3 + a, factor * (spin[b]! + derivative[b]!));
  }
}

// Recover world angular velocity from a prescribed world momentum after
// rotating the reference frame. The inertia is symmetric positive definite.
// Scale the 3x3 Cholesky solve by its largest diagonal entry.
export function rotaryVelocity(s: Inertia, node: number, q: number[], momentum: number[]) {
  const k = 6 * node + 3,
    offset = 3 * node;
  const j = s.rotaryProducts!;
  const p = quaternionRotate(quaternionConjugate(q), momentum);
  const norm = Math.max(s.mass[k]!, s.mass[k + 1]!, s.mass[k + 2]!);
  const a = Math.sqrt(s.mass[k]! / norm);
  const b = j[offset]! / norm / a;
  const c = Math.sqrt(s.mass[k + 1]! / norm - b * b);
  const d = j[offset + 2]! / norm / a;
  const e = (j[offset + 1]! / norm - d * b) / c;
  const f = Math.sqrt(s.mass[k + 2]! / norm - d * d - e * e);
  if (!(a > 0 && c > 0 && f > 0)) throw new RangeError('Expected positive definite rotary inertia');
  const x = p[0]! / norm / a;
  const y = (p[1]! / norm - b * x) / c;
  const z = (p[2]! / norm - d * x - e * y) / f;
  const w = z / f,
    v = (y - e * w) / c,
    u = (x - b * v - d * w) / a;
  return quaternionRotate(q, [u, v, w]);
}
