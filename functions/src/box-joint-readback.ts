/** Box3D 0.1.0 getter conventions for diagnostics only. The force and torque
 * vectors here must never drive constraints, transfer momentum or break joints. */
import { quaternionConjugate, quaternionMultiply } from '@danielsimonjr/mathts-functions';
import type { JointRecord, World } from '@danielsimonjr/physjs-core';
import { axisReaction } from './box-axis-impulse';
import { reportAxes, reportedTorque } from './box-drive-impulse';
import type { BoxJointState } from './box-joint-image';
import { bodyPose } from './collision/pose';
import { add, cross, scale } from './collision/vector';
import { rotate } from './joints/coordinates';

type Cache = Pick<
  BoxJointState,
  'weldImpulses' | 'driveImpulses' | 'axisImpulses' | 'bearingFrames'
>;
type Reading = NonNullable<BoxJointState['nativeReaction']>;

export function checkedReading(reading: Reading): Reading {
  const vector = (v: readonly number[]) => {
    if (!Array.isArray(v) || v.length !== 3 || !Array.from(v).every(Number.isFinite))
      throw new RangeError('invalid Box3D joint reaction');
    return [...v];
  };
  return { force: vector(reading?.force), torque: vector(reading?.torque) };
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
