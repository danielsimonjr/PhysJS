/** Compact, editable Box joint warm starts. Impulses belong to physical
 * channels, independent of the number and order of active solver rows. */
import { quaternionMultiply } from '@danielsimonjr/mathts-functions';
import type { JointRecord, World } from '@danielsimonjr/physjs-core';
import type { BoxJointState } from './box-joint-image';
import { bodyPose, pointToWorld } from './collision/pose';
import { add, cross, dot, scale, sub, unit } from './collision/vector';
import { tangents, type JointResponse, type Row } from './dynamics/solver';
import { rotate, rotationError } from './joints/coordinates';

export type AxisImpulses = NonNullable<BoxJointState['axisImpulses']>;
export const axisPass = Symbol('Box axis impulses');
export interface AxisPass<T = AxisImpulses> {
  /** Ordered Box2D 3.2.0 option. Carry impulses of dormant distance rows. */
  readonly retainDistance?: true;
  readonly frameA: readonly number[];
  readonly previous: () => T | undefined;
  readonly remember?: (cache: T) => void;
}
export interface AxisResponse extends JointResponse {
  readonly [axisPass]?: AxisPass;
}

export function hasAxis(joint: JointRecord) {
  return ['distance', 'prismatic', 'revolute', 'hinge'].includes(joint.type);
}
function guideSize(dims: number, joint: JointRecord) {
  return joint.type === 'distance' ? 0 : dims === 2 ? 2 : 5;
}
export function checkedAxis(dims: number, joint: JointRecord, cache: AxisImpulses): AxisImpulses {
  if (
    !hasAxis(joint) ||
    !cache ||
    !Array.isArray(cache.guide) ||
    cache.guide.length !== guideSize(dims, joint) ||
    ![...cache.guide, cache.spring, cache.motor, cache.lower, cache.upper].every(
      (x) => Number.isFinite(x) && Number.isFinite(Math.fround(x))
    ) ||
    cache.lower < 0 ||
    cache.upper < 0
  )
    throw new RangeError('invalid Box axis impulse');
  return { ...cache, guide: [...cache.guide] };
}

type Orientation = { readonly rotation: readonly number[] };
/** Quaternion derivatives give the actual world torque corresponding to
 * the two stored bearing impulses. */
export function bearingTorque(
  joint: JointRecord,
  a: Orientation,
  b: Orientation,
  q: readonly number[],
  x: number,
  y: number
) {
  const t = rotate(q, [x, y, 0]);
  const e = rotationError(joint, a, b);
  return scale(add(scale(t, e[0]!), cross(e.slice(1), t)), 0.5);
}

/** The ordered solver canonicalizes quaternion signs and uses its own
 * transverse basis. Project *before* the half-angle derivative. */
export function bearingBasis(
  joint: JointRecord,
  a: Orientation,
  b: Orientation,
  frameA: readonly number[]
) {
  const basis = tangents(joint.axle?.a ?? joint.localAxisA);
  const sign = rotationError(joint, a, b)[0]! < 0 ? -1 : 1;
  const x = rotate(frameA, [1, 0, 0]),
    y = rotate(frameA, [0, 1, 0]);
  return basis.map((t) => [sign * dot(t, x), sign * dot(t, y)] as const);
}

/** At load time expose the physical wrench at B's anchor, with the same
 * separate motor and spring readings as the ordered solver. */
export function axisReaction(
  world: World,
  joint: JointRecord,
  frameA: readonly number[],
  cache: AxisImpulses,
  inverseDt: number
) {
  const a = bodyPose(world, joint.bodyA),
    b = bodyPose(world, joint.bodyB);
  const q = quaternionMultiply([...a.rotation], [...frameA]);
  const { guide: g, spring, motor, lower, upper } = cache;
  const axial =
    (world.dims === 2 && joint.type !== 'distance' ? 0 : spring) + motor + lower - upper;
  const zero = [0, 0, 0];
  let force = zero,
    torque = zero,
    axis: number[];
  const hinge = joint.type === 'hinge' || joint.type === 'revolute';
  if (joint.type === 'distance') {
    axis =
      unit(sub(pointToWorld(b, joint.localAnchorB), pointToWorld(a, joint.localAnchorA))) ?? zero;
    force = scale(axis, axial);
  } else if (!hinge) {
    axis = rotate(q, [1, 0, 0]);
    force = rotate(q, [axial, g[0]!, world.dims === 3 ? g[1]! : 0]);
    torque = world.dims === 2 ? [0, 0, g[1]!] : g.slice(2);
  } else {
    axis = rotate(q, [0, 0, 1]);
    force = [g[0]!, g[1]!, g[2] ?? 0];
    torque = scale(axis, axial);
    if (world.dims === 3) {
      torque = add(torque, bearingTorque(joint, a, b, q, g[3]!, g[4]!));
    }
  }
  const load = (p: number[]) => {
    const result = scale(p, inverseDt);
    if (!result.every(Number.isFinite)) throw new RangeError('invalid Box axis reaction');
    return result;
  };
  const drive = (impulse: number) => {
    const p = load(scale(axis, impulse));
    return hinge ? { force: zero, torque: p } : { force: p, torque: zero };
  };
  return {
    force: load(force),
    torque: load(torque),
    ...(joint.motor && { motor: drive(motor) }),
    ...(joint.axisSpring && { spring: drive(spring) }),
  };
}

type JointRow = Row & {
  readonly retainedChannel?: 0 | 1 | 2 | 3;
  readonly component?: string;
  readonly bearingAxis?: true;
};
/** Return a projection from native channels to solver rows. Its transpose
 * takes the relaxed solution back to native coordinates. Each guide changes
 * between orthonormal bases, including the basis *before* the quaternion
 * derivative for the spatial bearing. */
function projection(
  planar: boolean,
  joint: JointRecord,
  frameA: readonly number[],
  rows: JointRow[]
) {
  const { a, b } = rows[0]!;
  const rail = joint.type === 'prismatic';
  const spatial = joint.type === 'hinge';
  const q = rail ? quaternionMultiply([...a.rotation], [...frameA]) : frameA;
  const basis = spatial ? bearingBasis(joint, a, b, frameA) : undefined;
  let swing = 0;
  return (row: JointRow): number | number[] => {
    if (row.retainedChannel !== undefined) return row.retainedChannel;
    if (row.component === 'spring') return 0;
    if (row.component === 'motor') return 1;
    if (row.lower === 0) return 2;
    if (row.upper === 0) return 3;
    if (joint.type === 'distance') return 0; // rigid distance
    if (rail) {
      if (planar)
        return row.linear.some(Boolean)
          ? [dot(row.linear, rotate(q, [0, 1, 0]))]
          : [0, row.angularB[2]!];
      if (row.linear.some(Boolean))
        return [dot(row.linear, rotate(q, [0, 1, 0])), dot(row.linear, rotate(q, [0, 0, 1]))];
      return [0, 0, ...row.angularB];
    }
    if (row.bearingAxis && basis) return [0, 0, 0, ...basis[swing++]!];
    return [...row.linear];
  };
}

export function seedAxis(pass: AxisPass, joint: JointRecord, rows: JointRow[]) {
  const cache = pass.previous();
  if (!cache || !rows.length) return;
  const channels = [cache.spring, cache.motor, cache.lower, -cache.upper];
  const project = projection(cache.guide.length === 2, joint, pass.frameA, rows);
  return rows.map((r) => {
    const p = project(r);
    if (typeof p === 'number') return channels[p]!;
    return p.reduce((sum, c, i) => sum + c * (cache.guide[i] ?? 0), 0);
  });
}

export function rememberAxis(dims: number, pass: AxisPass, joint: JointRecord, rows: JointRow[]) {
  if (!pass.remember || !rows.length) return;
  const guide = new Array<number>(guideSize(dims, joint)).fill(0);
  const channels = [0, 0, 0, 0];
  const project = projection(dims === 2, joint, pass.frameA, rows);
  for (const r of rows) {
    const p = project(r);
    if (typeof p === 'number') channels[p] = r.impulse;
    else
      for (let i = 0; i < Math.min(guide.length, p.length); i++)
        guide[i] = guide[i]! + p[i]! * r.impulse;
  }
  pass.remember({
    guide,
    spring: channels[0]!,
    motor: channels[1]!,
    lower: channels[2]!,
    upper: Math.abs(channels[3]!),
  });
}
