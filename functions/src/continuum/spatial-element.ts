import { quaternionRotate } from '@danielsimonjr/mathts-functions';
import type { BeamProfile } from './tapered-beam';
import type { BeamShear } from './timoshenko';
import { InvalidDeformation } from './nonlinear';

/** Member connecting spatial nodes. */
export interface SpatialMember {
  readonly nodes: readonly number[];
  /** Undeformed chord and local X, Y, Z directions in world space. */
  readonly chord: number[];
  readonly axes: number[][];
  readonly length: number;
  /** EA/L, GJ/L, EIy/L, EIz/L at the start. */
  readonly stiffness: number[];
  /** Shear data at the start. */
  readonly transverse?: BeamShear;
  readonly profile?: BeamProfile;
}

/** Local result for a spatial member. */
export interface SpatialMemberResult {
  length: number;
  strain: number;
  axialForce: number;
  /** End B minus end A about the corotated X axis. */
  twist: number;
  torsionMoment: number;
  /** Corotating X, Y, Z axes in world space. */
  axes: number[][];
  /** Section rotation vectors at both ends in the corotating axes. */
  localRotations: number[][];
  /** World-frame nodal forces and moments at A, then at B. */
  endActions: number[];
}

// Second derivatives with respect to the 12 instantaneous Cartesian increments.
// A jet packs value, gradient and lower-triangular Hessian in that order.
// Differentiating the frame as well as the material law retains geometric stiffness.
type Jet = Float64Array;
type Vector = Jet[];
const n = 12,
  offset = n + 1,
  size = offset + (n * (n + 1)) / 2;

function variable(x: number, i = -1) {
  const z = new Float64Array(size);
  z[0] = x;
  if (i >= 0) z[1 + i] = 1;
  return z;
}

function linear(a: Jet, b: Jet, factor = 1) {
  const z = new Float64Array(size);
  for (let i = 0; i < size; i++) z[i] = a[i]! + factor * b[i]!;
  return z;
}

function product(a: Jet, b: Jet) {
  const z = new Float64Array(size);
  const x = a[0]!,
    y = b[0]!;
  z[0] = x * y;
  let k = offset;
  for (let i = 1; i <= n; i++) {
    z[i] = a[i]! * y + x * b[i]!;
    for (let j = 1; j <= i; j++, k++) z[k] = a[k]! * y + x * b[k]! + a[i]! * b[j]! + a[j]! * b[i]!;
  }
  return z;
}

function unary(a: Jet, value: number, first: number, second: number) {
  const z = new Float64Array(size);
  z[0] = value;
  let k = offset;
  for (let i = 1; i <= n; i++) {
    z[i] = first * a[i]!;
    for (let j = 1; j <= i; j++, k++) z[k] = first * a[k]! + second * a[i]! * a[j]!;
  }
  return z;
}

const combine = (a: Vector, b: Vector, factor = 1) => a.map((v, i) => linear(v, b[i]!, factor));
const scale = (v: Vector, a: Jet) => v.map((x) => product(x, a));
const dot = (v: Vector, w: Vector) =>
  linear(linear(product(v[0]!, w[0]!), product(v[1]!, w[1]!)), product(v[2]!, w[2]!));
function cross(v: Vector, w: Vector) {
  return v.map((_, k) => {
    const i = (k + 1) % 3,
      j = (k + 2) % 3;
    return linear(product(v[i]!, w[j]!), product(v[j]!, w[i]!), -1);
  });
}
const values = (v: Vector) => v.map((x) => x[0]!);

function inverseLength(squared: Jet) {
  const x = squared[0]!,
    v = 1 / Math.sqrt(x);
  return unary(squared, v, (-0.5 * v) / x, (0.75 * v) / (x * x));
}

// At the zero increment, the first three terms of exp([dθ]×) give its exact
// value, gradient and Hessian. The actual Newton motion uses full quaternions.
function directors(axes: number[][], q: number[], first: number) {
  const d = [0, 1, 2].map((k) => variable(0, first + k));
  return axes.map((axis) => {
    const current = quaternionRotate(q, axis).map((x) => variable(x));
    const linearPart = cross(d, current);
    return combine(combine(current, linearPart), cross(d, linearPart), 0.5);
  });
}

// Log of the relative orientation. Use the analytic removable limit of
// acos(c)/sqrt(1-c²) so that the undeformed tangent is well-defined too.
function localRotation(frame: Vector[], section: Vector[]): Vector {
  const r = frame.map((axis) => section.map((v) => dot(axis, v)));
  const t = linear(linear(r[0]![0]!, r[1]![1]!), r[2]![2]!);
  const c = unary(t, 0.5 * (t[0]! - 1), 0.5, 0);
  const x = c[0]!,
    u = 1 - x;
  if (!(x > 0))
    throw new InvalidDeformation(
      'Local section rotation reaches 90 degrees. Refine the spatial beam.'
    );
  let f: Jet;
  if (u < 1e-3) {
    const a = 1 / 3,
      b = 2 / 15,
      d = 2 / 35,
      e = 8 / 315;
    f = unary(
      c,
      1 + u * (a + u * (b + u * (d + u * e))),
      -a - u * (2 * b + u * (3 * d + u * 4 * e)),
      2 * b + u * (6 * d + u * 12 * e)
    );
  } else {
    const s = 1 - x * x,
      v = Math.acos(x) / Math.sqrt(s);
    f = unary(c, v, (x * v - 1) / s, ((1 + 2 * x * x) * v - 3 * x) / (s * s));
  }
  const half = unary(f, 0.5 * f[0]!, 0.5, 0);
  return frame.map((_, k) => {
    const i = (k + 1) % 3,
      j = (k + 2) % 3;
    return product(half, linear(r[j]![i]!, r[i]![j]!, -1));
  });
}

/** Evaluate a member from displacements and rotations. */
export function spatialElement(member: SpatialMember, u: Float64Array, rotation: Float64Array) {
  const a = member.nodes[0]!,
    b = member.nodes[1]!;
  const change = member.chord.map((_, i) => u[b * 3 + i]! - u[a * 3 + i]!);
  const chord = member.chord.map((x, i) => {
    const d = variable(x + change[i]!, 6 + i);
    d[1 + i] = -1;
    return d;
  });
  const square = dot(chord, chord),
    length = Math.sqrt(square[0]!);
  if (!(length > member.length * 1e-12))
    throw new InvalidDeformation('Collapsed spatial beam chord');
  // Rationalized extension is accurate even for a nearly inextensible section.
  const extension =
    member.chord.reduce((s, x, i) => s + (2 * x + change[i]!) * change[i]!, 0) /
    (length + member.length);
  const dl = unary(square, extension, 0.5 / length, -0.25 / length ** 3);
  const ends = [a, b].map((id, i) =>
    directors(member.axes, Array.from(rotation.subarray(4 * id, 4 * id + 4)), 3 + i * 6)
  );
  const x = scale(chord, inverseLength(square));
  // Choose the transverse axes closest to both rotated section pairs, with
  // the chord direction fixed. Both directors contribute symmetrically.
  const ySum = combine(ends[0]![1]!, ends[1]![1]!);
  const zSum = combine(ends[0]![2]!, ends[1]![2]!);
  const normal = cross(x, combine(ySum, cross(x, zSum), -1));
  const norm2 = dot(normal, normal);
  if (!(norm2[0]! > 1e-18))
    throw new InvalidDeformation('Ambiguous frame at a half-turn of relative twist');
  const z = scale(normal, inverseLength(norm2));
  const frame = [x, cross(z, x), z];
  const local = ends.map((end) => localRotation(frame, end));
  const delta = combine(local[1]!, local[0]!, -1),
    sum = combine(local[1]!, local[0]!);
  // Twice the elastic energy in the axial, torsion and two bending modes.
  const k = member.stiffness;
  let energy: Jet,
    axialForce = k[0]! * extension,
    torsionMoment = k[1]! * delta[0]![0]!;
  if (member.profile) {
    // Both ends lie on the corotating chord. Subtract the rigid motion
    // generated by the rotation at A before applying the coupled law.
    const d = [
      dl,
      linear(variable(0), local[0]![2]!, -member.length),
      linear(variable(0), local[0]![1]!, member.length),
      ...delta,
    ];
    const K = member.profile.stiffness;
    energy = variable(0);
    for (let i = 0; i < 6; i++)
      for (let j = 0; j <= i; j++) {
        const kij = K[i]![j]!;
        if (kij) energy = linear(energy, product(d[i]!, d[j]!), i === j ? kij : 2 * kij);
      }
    const action = (i: number) => K[i]!.reduce((r, x, j) => r + x * d[j]![0]!, 0);
    axialForce = action(0);
    torsionMoment = action(3);
  } else {
    energy = linear(variable(0), product(dl, dl), k[0]!);
    for (const [i, r] of delta.entries()) {
      energy = linear(energy, product(r, r), k[i + 1]!);
      if (i > 0) {
        // Bending about Y couples to shear along Z and conversely.
        const fraction = member.transverse?.bendingFraction[2 - i] ?? 1;
        energy = linear(energy, product(sum[i]!, sum[i]!), 3 * k[i + 1]! * fraction);
      }
    }
  }
  const endActions = Array.from(energy.slice(1, offset), (v) => v / 2);
  const tangent = Array.from({ length: n }, () => new Array<number>(n));
  let index = offset;
  for (let i = 0; i < n; i++)
    for (let j = 0; j <= i; j++) tangent[i]![j] = tangent[j]![i] = 0.5 * energy[index++]!;
  // The pullback Hessian is symmetric. Convert to the derivative of
  // physical world moments under left increments, H - [M]× / 2.
  for (const start of [3, 9])
    for (let i = 0; i < 3; i++) {
      const j = start + ((i + 1) % 3),
        l = start + ((i + 2) % 3);
      const h = 0.5 * endActions[start + i]!;
      tangent[j]![l]! += h;
      tangent[l]![j]! -= h;
    }
  const twist = delta[0]![0]!;
  const result: SpatialMemberResult = {
    length,
    strain: extension / member.length,
    axialForce,
    twist,
    torsionMoment,
    axes: frame.map(values),
    localRotations: local.map(values),
    endActions,
  };
  return { elastic: 0.5 * energy[0]!, tangent, result, extension };
}
