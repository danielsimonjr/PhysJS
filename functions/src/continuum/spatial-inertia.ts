import { quaternionConjugate, quaternionRotate } from '@danielsimonjr/mathts-functions';
import { cross, dot, sub } from '../collision/vector';
import { corners, shape, type Facet } from './shell';
import type { PanelReference } from './shell-reference';
import { localSection } from './shell-reissner';
import type { SpatialState } from './spatial-system';
import type { SpatialAdd } from './spatial-linear';

// One Gauss cell per corner, using the element center tangents for the
// dimensions of its equivalent half-size parallelepiped. The second
// moment through the thickness also covers nonuniform laminate density.
export function addPanelMass(
  e: Facet,
  areas: readonly number[],
  mass: Float64Array,
  products: Float64Array,
  orthogonal = false,
  ref?: PanelReference
) {
  const { xr, yr, xs, ys } = shape(e, 0, 0);
  const edge = (x: number, y: number) => e.x.map((a, k) => 2 * (a * x + e.y[k]! * y));
  const t = Math.sqrt((12 * e.secondMoment) / e.massPerArea);
  const edgeX = edge(xr, yr),
    edgeY = edge(xs, ys),
    thickness = e.z.map((a) => a * t);
  const center = [edgeX, edgeY, thickness];
  // Orthogonal cells retain the two centerline lengths and use the
  // local Gauss frame for their principal directions.
  const lengths = orthogonal ? [Math.hypot(...edgeX), Math.hypot(...edgeY)] : undefined;
  function frame(k: number) {
    if (!lengths) return center;
    const [r, s] = corners[k]!;
    const { axes } = localSection(e, r / Math.sqrt(3), s / Math.sqrt(3), ref);
    return [
      axes.x.map((x) => x * lengths[0]!),
      axes.y.map((y) => y * lengths[1]!),
      ref ? axes.z.map((z) => z * t) : thickness,
    ];
  }
  // The centroidal inertia tensor of a cell with edge vectors v/2 is
  // m/48 * sum[(v·v)I − vvᵀ], expressed in the reference frame.
  for (let k = 0; k < 4; k++) {
    const spans = frame(k);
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

type Inertia = Pick<SpatialState, 'mass' | 'rotaryProducts' | 'eccentric'>;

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
    if (s.eccentric) {
      const { linear, spin } = nodeMomentum(s, i / 6, q, v, w);
      sum += dot(linear, linear) / s.mass[i]! + dot(w, spin);
    } else sum += s.mass[i]! * dot(v, v) + dot(w, rotaryMomentum(s, i / 6, q, w));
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
  // For eccentric nodes the independent angular momentum is about
  // the center of mass. Remove the parallel-axis contribution.
  const d = s.eccentric?.firstMoments;
  const m = s.mass[k - 3]!;
  const diag = (i: number) =>
    s.mass[k + i]! -
    (d ? (d[offset + ((i + 1) % 3)]! ** 2 + d[offset + ((i + 2) % 3)]! ** 2) / m : 0);
  const off = (i: number) =>
    j[offset + i]! + (d ? (d[offset + i]! * d[offset + ((i + 1) % 3)]!) / m : 0);
  const norm = Math.max(diag(0), diag(1), diag(2));
  const a = Math.sqrt(diag(0) / norm);
  const b = off(0) / norm / a;
  const c = Math.sqrt(diag(1) / norm - b * b);
  const l = off(2) / norm / a;
  const e = (off(1) / norm - l * b) / c;
  const f = Math.sqrt(diag(2) / norm - l * l - e * e);
  if (!(a > 0 && c > 0 && f > 0)) throw new RangeError('Expected positive definite rotary inertia');
  const x = p[0]! / norm / a;
  const y = (p[1]! / norm - b * x) / c;
  const z = (p[2]! / norm - l * x - e * y) / f;
  const w = z / f,
    v = (y - e * w) / c,
    u = (x - b * v - l * w) / a;
  return quaternionRotate(q, [u, v, w]);
}

/** World first moment d = mass times the offset to the nodal mass center. */
export function firstMoment(s: Inertia, node: number, q: number[]) {
  const d = s.eccentric?.firstMoments;
  return d ? quaternionRotate(q, Array.from(d.subarray(3 * node, 3 * node + 3))) : [0, 0, 0];
}

/** Linear momentum and angular momentum about the moving centroid. */
export function nodeMomentum(s: Inertia, node: number, q: number[], v: number[], w: number[]) {
  const m = s.mass[6 * node]!;
  const d = firstMoment(s, node, q);
  const offset = d.map((x) => x / m);
  const shift = cross(w, d);
  const linear = shift.map((x, i) => x + m * v[i]!);
  const moment = rotaryMomentum(s, node, q, w);
  const spin = sub(moment, cross(offset, shift));
  return { linear, spin, offset };
}

/** Reconstruct a coupled velocity from momenta at a new orientation. */
export function coupledVelocity(
  s: Inertia,
  node: number,
  q: number[],
  linear: number[],
  spin: number[]
) {
  const w = rotaryVelocity(s, node, q, spin);
  const shift = cross(w, firstMoment(s, node, q));
  return [...sub(linear, shift).map((x) => x / s.mass[6 * node]!), ...w];
}

interface DynamicOffset {
  /** Current rotation increment, its left Jacobian, and node translation. */
  r: number[];
  jacobian: number[][];
  translation: number[];
  /** Previous world linear momentum divided by mass and step length. */
  previous: number[];
  factor: number;
}

/** Complete the force and moment residuals about a moving reference node.
 * The diagonal translation and full rotary tensor are already included.
 * Damping uses the same mass matrix. Gravity is applied at the moving centroid. */
export function addMassCoupling(
  d: number[],
  i: number,
  g: number[],
  internal: Float64Array,
  add: SpatialAdd,
  dynamic?: DynamicOffset
) {
  if (!d.some(Boolean)) return;
  const f = dynamic
    ? dynamic.translation.map((x, k) => dynamic.factor * x - dynamic.previous[k]! - g[k]!)
    : g.map((x) => -x);
  const moment = cross(d, f);
  for (let k = 0; k < 3; k++) internal[i + 3 + k]! += moment[k]!;
  if (dynamic) {
    const force = cross(dynamic.r, d);
    for (let k = 0; k < 3; k++) internal[i + k]! += dynamic.factor * force[k]!;
  }
  for (let a = 0; a < 3; a++) {
    const axis = [0, 0, 0];
    axis[a] = 1;
    const dd = cross(axis, d);
    const torque = cross(dd, f);
    for (let k = 0; k < 3; k++) add(i + 3 + k, i + 3 + a, torque[k]!);
    if (dynamic) {
      const { r, jacobian, factor } = dynamic;
      const fromLog = cross(
        jacobian.map((row) => row[a]!),
        d
      );
      const fromCenter = cross(r, dd);
      for (let k = 0; k < 3; k++) {
        add(i + k, i + 3 + a, factor * (fromLog[k]! + fromCenter[k]!));
        add(i + 3 + k, i + a, -factor * dd[k]!);
      }
    }
  }
}
