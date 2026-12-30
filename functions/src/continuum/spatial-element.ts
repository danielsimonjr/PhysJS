import { quaternionRotate } from '@danielsimonjr/mathts-functions';
import { cosseratTrial, type CosseratLaw, type CosseratResponse } from './cosserat';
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
  readonly cosserat?: CosseratLaw;
}

/** Local result for a spatial member. */
export interface SpatialMemberResult {
  length: number;
  /** Chord extension per length, or the axial strain of the Cosserat midpoint. */
  strain: number;
  /** Material response in the midpoint axes for a Cosserat member. */
  cosserat?: CosseratResponse;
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

// In a small neighborhood of the current pose, the unit quaternion of
// a left spatial increment is [1-|d|²/8,d/2] to second order.
function orientationJet(q: number[], first: number) {
  const d = [0, 1, 2].map((i) => variable(0, first + i));
  const r = q.slice(1).map((x) => variable(x));
  const half = linear(variable(1), dot(d, d), -0.125);
  return [
    linear(product(half, variable(q[0]!)), dot(d, r), -0.5),
    ...combine(combine(scale(r, half), d, 0.5 * q[0]!), cross(d, r), 0.5),
  ];
}

// The normalized sum of the two quaternions is the geodesic midpoint.
// Both are rotations from the reference, so this construction also works
// on members whose initial director frame is oblique.
function midpointAxes(axes: number[][], q: number[][]) {
  const c = q[0]!.reduce((s, x, k) => s + x * q[1]![k]!, 0);
  if (Math.abs(c) < 1e-7)
    throw new InvalidDeformation('Ambiguous Cosserat midpoint at a relative half-turn');
  const h = combine(orientationJet(q[0]!, 3), orientationJet(q[1]!, 9), Math.sign(c));
  const u = h.slice(1);
  const mid = scale(h, inverseLength(linear(product(h[0]!, h[0]!), dot(u, u))));
  const v = mid.slice(1);
  return axes.map((axis) => {
    const a = axis.map((x) => variable(x));
    const b = cross(v, a);
    return combine(a, combine(scale(b, mid[0]!), cross(v, b)), 2);
  });
}

function cosseratElement(
  member: SpatialMember,
  law: CosseratLaw,
  chord: Vector,
  length: number,
  extension: number,
  ends: Vector[][],
  q: number[][],
  history: Float64Array
) {
  const L = member.length;
  const frame = midpointAxes(member.axes, q);
  const half = localRotation(frame, ends[1]!);
  const strain = [
    ...frame.map((axis, i) => {
      const v = dot(axis, chord);
      return unary(v, v[0]! / L - (i === 0 ? 1 : 0), 1 / L, 0);
    }),
    ...half.map((v) => unary(v, (2 * v[0]!) / L, 2 / L, 0)),
  ];
  const section = cosseratTrial(law, values(strain), history);
  const { stress, tangent: D } = section;
  let endActions: number[], tangent: number[][];
  if (law.momentRule === 'average') {
    // Equal moment shares are an alternative virtual work rule. Differentiate
    // the world wrenches directly, including changes in the moving section basis.
    const loads = strain.map((x, i) => unary(x, stress[i]!, D[i]!, 0));
    const world = (i: number) =>
      combine(
        combine(scale(frame[0]!, loads[i]!), scale(frame[1]!, loads[i + 1]!)),
        scale(frame[2]!, loads[i + 2]!)
      );
    const F = world(0),
      M = world(3),
      arm = cross(chord, F);
    const minus = (v: Vector) => scale(v, variable(-1));
    const actions = [...minus(F), ...combine(minus(M), arm, -0.5), ...F, ...combine(M, arm, -0.5)];
    endActions = values(actions);
    tangent = actions.map((a) => Array.from(a.slice(1, offset)));
  } else {
    // First variation Bᵀσ and Hessian BᵀDB + Σ σ_i Hess(ε_i).
    // The trial potential includes stored hardening and the yield work.
    let potential = variable(0);
    for (const [i, v] of strain.entries())
      potential = linear(potential, unary(v, 0, L * stress[i]!, L * D[i]!));
    ({ endActions, tangent } = actionsFromEnergy(potential, 1));
  }
  const angle = values(half);
  const result: SpatialMemberResult = {
    length,
    strain: section.strain[0]!,
    axialForce: stress[0]!,
    twist: 2 * angle[0]!,
    torsionMoment: stress[3]!,
    axes: frame.map(values),
    localRotations: [angle.map((v) => -v), angle],
    endActions,
    cosserat: section,
  };
  return { elastic: L * section.elastic, tangent, result, extension };
}

/** Evaluate a member from displacements and rotations. */
export function spatialElement(
  member: SpatialMember,
  u: Float64Array,
  rotation: Float64Array,
  history: Float64Array
) {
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
  const q = [a, b].map((id) => Array.from(rotation.subarray(4 * id, 4 * id + 4)));
  const ends = q.map((v, i) => directors(member.axes, v, 3 + i * 6));
  if (member.cosserat)
    return cosseratElement(member, member.cosserat, chord, length, extension, ends, q, history);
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
  const { endActions, tangent } = actionsFromEnergy(energy, 0.5);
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

function actionsFromEnergy(energy: Jet, factor: number) {
  const endActions = Array.from(energy.slice(1, offset), (v) => v * factor);
  const tangent = Array.from({ length: n }, () => new Array<number>(n));
  let index = offset;
  for (let i = 0; i < n; i++)
    for (let j = 0; j <= i; j++) tangent[i]![j] = tangent[j]![i] = factor * energy[index++]!;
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
  return { endActions, tangent };
}
