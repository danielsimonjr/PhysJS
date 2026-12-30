import { resultantJets, sectionEnergy, type VisitSection } from './section-differential';
import type { SplineSpan } from './spline-geometry';
import type { SplineStation } from './spline-element';
import { beamDifferential, type Jet, type Vector } from './beam-differential';
import { quaternionRotate } from '@danielsimonjr/mathts-functions';
import { cosseratTrial, type CosseratLaw, type CosseratResponse } from './cosserat';
import { fpmTrial, type FpmPlasticLaw, type FpmPlasticStation } from './beam-fpm-stations';
import type { FpmDynamics } from './beam-fpm';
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
  /** Optional direct transformation of local end actions. */
  readonly corotation?: 'chrono-10';
  readonly profile?: BeamProfile;
  readonly dynamics?: FpmDynamics;
  readonly fpmPlastic?: FpmPlasticLaw;
  readonly cosserat?: CosseratLaw;
  /** Local support of one higher-order spline span. */
  readonly spline?: SplineSpan;
}

/** Local result for a spatial member. */
export interface SpatialMemberResult {
  length: number;
  /** Chord extension per length, or the axial strain of the Cosserat midpoint. */
  strain: number;
  /** Material response in the midpoint axes for a Cosserat member. */
  cosserat?: CosseratResponse;
  /** Gauss data in increasing span coordinate for a spline. Scalars above
   * and below are arc-length means, except for the integrated twist. */
  stations?: SplineStation[];
  /** Plastic FPM stations in increasing reference coordinate. */
  fpmStations?: FpmPlasticStation[];
  axialForce: number;
  /** End B minus end A about the corotated X axis. */
  twist: number;
  torsionMoment: number;
  /** Corotating X, Y, Z axes in world space. */
  axes: number[][];
  /** Section rotation vectors at both ends, or relative control rotations for a spline. */
  localRotations: number[][];
  /** World-frame nodal forces and moments, in element control order. */
  endActions: number[];
}

const differential = beamDifferential(12);
const {
  variable,
  linear,
  product,
  unary,
  combine,
  scale,
  dot,
  cross,
  values,
  inverseLength,
  orientationJet,
  actionsFromEnergy,
  offset,
} = differential;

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

function midpoint(member: SpatialMember, chord: Vector, ends: Vector[][], q: number[][]) {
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
  return { frame, half, strain };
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
  const { frame, half, strain } = midpoint(member, chord, ends, q);
  const section = cosseratTrial(law, values(strain), history);
  const { stress } = section;
  let endActions: number[], tangent: number[][];
  if (law.momentRule === 'average') {
    // Equal moment shares are an alternative virtual work rule. Differentiate
    // the world wrenches directly, including changes in the moving section basis.
    const loads = resultantJets(differential, strain, section);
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
    const potential = sectionEnergy(differential, strain, section, L);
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

function beamKinematics(member: SpatialMember, u: Float64Array, rotation: Float64Array) {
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
  return { chord, square, length, extension, dl, q, ends };
}

export function visitMidpoint(
  member: SpatialMember,
  u: Float64Array,
  rotation: Float64Array,
  visit: VisitSection
) {
  const { chord, q, ends } = beamKinematics(member, u, rotation);
  const { frame, strain } = midpoint(member, chord, ends, q);
  const L = member.length;
  visit(
    differential,
    { t: 0.5, weight: L, gradient: [-1 / L, 1 / L], basis: [0.5, 0.5] },
    frame,
    strain,
    scale(chord, variable(1 / L))
  );
}

/** Evaluate a member from displacements and rotations. */
export function spatialElement(
  member: SpatialMember,
  u: Float64Array,
  rotation: Float64Array,
  history: Float64Array
) {
  const { chord, square, length, extension, dl, q, ends } = beamKinematics(member, u, rotation);
  if (member.cosserat)
    return cosseratElement(member, member.cosserat, chord, length, extension, ends, q, history);
  const { frame, local } = corotation(member, chord, square, ends);
  const delta = combine(local[1]!, local[0]!, -1),
    sum = combine(local[1]!, local[0]!);
  // Twice the elastic energy in the axial, torsion and two bending modes.
  const k = member.stiffness;
  let fpmStations: FpmPlasticStation[] | undefined;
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
    if (member.fpmPlastic) {
      ({
        energy,
        axialForce,
        torsionMoment,
        stations: fpmStations,
      } = fpmTrial(differential, member, d, history));
    } else {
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
    }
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
  const { endActions, tangent } = member.corotation
    ? directActions(member, frame, dl, delta, sum)
    : actionsFromEnergy(energy, 0.5);
  const twist = delta[0]![0]!;
  const result: SpatialMemberResult = {
    length,
    strain: extension / member.length,
    axialForce,
    twist,
    ...(fpmStations && { fpmStations }),
    torsionMoment,
    axes: frame.map(values),
    localRotations: local.map(values),
    endActions,
  };
  return { elastic: 0.5 * energy[0]!, tangent, result, extension };
}

// Chrono 10 rotates the local linear stiffness actions without differentiating
// the frame in the force law. The shear lever arm remains the reference
// length. Differentiate both the actions and the moving basis in Newton's
// tangent, since this transformation does not come from a scalar potential.
function directActions(
  member: SpatialMember,
  frame: Vector[],
  dl: Jet,
  delta: Vector,
  sum: Vector
) {
  const k = member.stiffness,
    L = member.length,
    zero = variable(0);
  const bending = delta.map((x, i) => linear(zero, x, k[1 + i]!));
  const common = sum.map((x, i) =>
    i === 0 ? zero : linear(zero, x, 3 * k[1 + i]! * member.transverse!.bendingFraction[2 - i]!)
  );
  const force = [
    linear(zero, dl, k[0]!),
    linear(zero, common[2]!, -2 / L),
    linear(zero, common[1]!, 2 / L),
  ];
  const world = (v: Vector) =>
    frame.map((_, i) =>
      dot(
        v,
        frame.map((axis) => axis[i]!)
      )
    );
  const end = world(force);
  const actions = [
    ...end.map((v) => linear(zero, v, -1)),
    ...world(combine(common, bending, -1)),
    ...end,
    ...world(combine(common, bending)),
  ];
  return {
    endActions: values(actions),
    tangent: actions.map((x) => Array.from(x.subarray(1, offset))),
  };
}

function corotation(member: SpatialMember, chord: Vector, square: Jet, ends: Vector[][]) {
  if (member.corotation) {
    const frame = meanDirectorFrame(chord, square, ends);
    return { frame, local: ends.map((end) => localRotation(frame, end)) };
  }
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

  return { frame, local };
}

/** Reference-line positions and section rotations in the current chord
 * frame, with derivatives under translations and world rotation increments. */
export function corotatedFields(member: SpatialMember, u: Float64Array, q: Float64Array) {
  const { chord, square, ends, dl } = beamKinematics(member, u, q);
  const { frame, local } = corotation(member, chord, square, ends);
  const zero = variable(0);
  const dofs = [zero, zero, zero, ...local[0]!, dl, zero, zero, ...local[1]!];
  function interpolate(A: number[][]) {
    return A.map((row) => row.reduce((z, v, i) => (v ? linear(z, dofs[i]!, v) : z), zero));
  }
  return { D: differential, frame, interpolate };
}

/** The single chord and mean-Y frame used to transport Chrono 10's
 * reference mass and damping operators, including its spatial derivatives. */
export function transportedFrame(member: SpatialMember, u: Float64Array, q: Float64Array) {
  const { chord, square, ends } = beamKinematics(member, u, q);
  return meanDirectorFrame(chord, square, ends);
}

function meanDirectorFrame(chord: Vector, square: Jet, ends: Vector[][]) {
  const x = scale(chord, inverseLength(square));
  const normal = cross(x, combine(ends[0]![1]!, ends[1]![1]!));
  const norm2 = dot(normal, normal);
  if (!(norm2[0]! > 1e-18)) throw new InvalidDeformation('Ambiguous beam transport axes');
  const z = scale(normal, inverseLength(norm2));
  return [x, cross(z, x), z];
}
