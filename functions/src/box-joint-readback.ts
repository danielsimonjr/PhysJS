/** Box2D 3.2.0 and Box3D 0.1.0 getter conventions for diagnostics only. The force and torque
 * vectors here must never drive constraints, transfer momentum or break joints. */
import { quaternionConjugate, quaternionMultiply } from '@danielsimonjr/mathts-functions';
import type { JointRecord, World } from '@danielsimonjr/physjs-core';
import { axisReaction } from './box-axis-impulse';
import { reportAxes, reportedTorque } from './box-drive-impulse';
import type { BoxJointState } from './box-joint-image';
import { bodyPose } from './collision/pose';
import { add, cross, dot, length, scale, sub } from './collision/vector';
import { rotate } from './joints/coordinates';

type Cache = Pick<
  BoxJointState,
  'weldImpulses' | 'driveImpulses' | 'axisImpulses' | 'bearingFrames'
>;
type Reading = NonNullable<BoxJointState['nativeReaction']>;

export function checkedReading(reading: Reading, dims: 2 | 3 = 3): Reading {
  const vector = (v: readonly number[], size: number) => {
    if (!Array.isArray(v) || v.length !== size || !Array.from(v).every(Number.isFinite))
      throw new RangeError('invalid Box' + dims + 'D joint reaction');
    return [...v];
  };
  const force = vector(reading?.force, dims),
    torque = vector(reading?.torque, dims === 2 ? 1 : 3);
  const rest: Partial<Record<keyof Reading, number>> = {};
  for (const key of [
    'linearSeparation',
    'angularSeparation',
    'motorForce',
    'motorTorque',
    'springForce',
  ] as const) {
    const value = reading[key];
    if (value === undefined) continue;
    if (dims !== 2 || !Number.isFinite(value)) throw new RangeError('invalid planar joint gauge');
    rest[key] = value;
  }
  return { ...rest, force, torque };
}

/** The pinned separation getters use the body axes, even when the joint
 * coordinate and force projection use rotated local joint frames. */
export function planarReaction(
  world: World,
  joint: JointRecord,
  cache: Cache,
  controls: Pick<BoxJointState, 'values' | 'switches'>,
  inverseDt: number,
  load?: { readonly force: readonly number[]; readonly torque: readonly number[] }
): Reading {
  const force = load?.force.slice(0, 2) ?? [0, 0];
  const torque = [load?.torque[2] ?? 0];
  if (joint.type === 'pogo' || joint.type === 'mover') return checkedReading({ force, torque }, 2);
  const a = bodyPose(world, joint.bodyA),
    b = bodyPose(world, joint.bodyB);
  const d = add(
    sub(b.position, a.position),
    sub(rotate(b.rotation, joint.localAnchorB), rotate(a.rotation, joint.localAnchorA))
  );
  const x = rotate(a.rotation, [1, 0, 0]),
    y = [-x[1]!, x[0]!, 0];
  const other = rotate(b.rotation, [1, 0, 0]);
  const angle = Math.atan2(dot(y, other), dot(x, other));
  const excess = (v: number, lo: number, hi: number) => Math.max(0, lo - v, v - hi);
  const stop = (v: number) => (joint.limits ? excess(v, joint.limits[0], joint.limits[1]) : 0);
  const motor = (cache.axisImpulses?.motor ?? 0) * inverseDt;
  let linearSeparation = 0,
    angularSeparation = 0;
  const { values, switches } = controls;
  if (joint.type === 'distance') {
    const size = length(d);
    linearSeparation = switches[0]
      ? switches[1]
        ? excess(size, values[5]!, values[6]!)
        : 0
      : Math.abs(size - joint.restLength);
  } else if (joint.type === 'prismatic' || joint.type === 'wheel') {
    linearSeparation = Math.hypot(dot(y, d), stop(dot(x, d)));
    if (joint.type === 'prismatic') angularSeparation = angle;
  } else if (joint.type === 'revolute') {
    linearSeparation = length(d);
    angularSeparation = stop(angle);
  } else if (joint.type === 'fixed') {
    if (!values[0]) linearSeparation = length(d);
    if (!values[1]) angularSeparation = angle;
  }
  return checkedReading(
    {
      force,
      torque,
      linearSeparation,
      angularSeparation,
      ...((joint.type === 'distance' || joint.type === 'prismatic') && { motorForce: motor }),
      ...(joint.type === 'distance' && {
        springForce: switches[0] ? (cache.axisImpulses?.spring ?? 0) * inverseDt : 0,
      }),
      ...(joint.type === 'revolute' && { motorTorque: motor }),
      ...(joint.type === 'wheel' && { motorTorque: (cache.driveImpulses?.[4] ?? 0) * inverseDt }),
    },
    2
  );
}

/** Hinge and parallel getters use the two prepared rotations. They
 * can outlive the step, for instance while the bodies are disabled. */
export function checkedFrames(joint: JointRecord, frames: readonly number[]) {
  const valid = (q: number[]) => Math.abs(Math.hypot(...q) - 1) < 1e-4;
  if (
    (joint.type !== 'parallel' && joint.type !== 'hinge') ||
    !Array.isArray(frames) ||
    frames.length !== 8 ||
    !Array.from(frames).every(Number.isFinite) ||
    !valid(frames.slice(0, 4)) ||
    !valid(frames.slice(4))
  )
    throw new RangeError('invalid Box3D bearing frames');
  return [...frames];
}

const z = [0, 0, 1];
function bearing(frames: readonly number[] | undefined, x: number, y: number, axial = 0) {
  if (!frames) return [0, 0, 0];
  const a = frames.slice(0, 4),
    b = frames.slice(4);
  const delta = quaternionMultiply(quaternionConjugate(a), b);
  const t = [x, y, 0];
  const transverse = scale(add(scale(t, delta[0]!), cross(delta.slice(1), t)), 0.5);
  return rotate(a, add(transverse, scale(z, axial)));
}

export function nativeReaction(
  world: World,
  joint: JointRecord,
  frameA: readonly number[],
  cache: Cache,
  inverseDt: number,
  lowerTravel: number
): Reading {
  const { axisImpulses: c, driveImpulses: x, weldImpulses: w, bearingFrames } = cache;
  const zero = [0, 0, 0];
  const load = (force = zero, torque = zero) =>
    checkedReading({
      force: scale(force, inverseDt),
      torque: scale(torque, inverseDt),
    });
  if (w) return load(w.slice(0, 3), w.slice(3));
  if (c && joint.type === 'distance') {
    const { force, torque } = axisReaction(world, joint, frameA, c, inverseDt);
    return { force, torque };
  }
  if (x && joint.type === 'motor')
    return load(add(x.slice(0, 3), x.slice(6, 9)), add(x.slice(3, 6), x.slice(9)));
  if (x && joint.type === 'parallel') return load(zero, bearing(bearingFrames, x[0]!, x[1]!));
  const a = bodyPose(world, joint.bodyA).rotation;
  if (x && joint.type === 'spherical') {
    const axes = reportAxes(joint, a, bodyPose(world, joint.bodyB).rotation);
    return load(
      x.slice(0, 3),
      reportedTorque(axes, add(x.slice(3, 6), x.slice(6, 9)), x[9]! - x[10]!, x[11]!)
    );
  }
  const q = quaternionMultiply([...a], [...frameA]);
  if (joint.type === 'wheel') {
    // The pinned getter adds a travel length, even with limits disabled.
    const axial = lowerTravel + (x?.[7] ?? 0) + (x?.[5] ?? 0);
    return load(rotate(q, [x?.[0] ?? 0, x?.[1] ?? 0, axial]), rotate(q, [0, 0, x?.[4] ?? 0]));
  }
  if (c) {
    const { guide: g, motor, spring, lower, upper } = c;
    if (joint.type === 'prismatic')
      return load(rotate(q, [g[0]!, g[1]!, motor + spring + lower + upper]), rotate(q, g.slice(2)));
    // The hinge getter adds the axial impulse along both the prepared
    // axis and the current one, even when the two are identical.
    const axial = motor + spring + lower - upper;
    return load(
      g.slice(0, 3),
      add(bearing(bearingFrames, g[3]!, g[4]!, axial), rotate(q, scale(z, axial)))
    );
  }
  return load();
}
