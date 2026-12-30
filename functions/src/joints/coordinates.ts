/** Angular coordinates shared by the solver and joint readback. */
import {
  quaternionConjugate,
  quaternionMultiply,
  quaternionRotate,
} from '@danielsimonjr/mathts-functions';
import type { JointRecord } from '@danielsimonjr/physjs-core';
import { cross, dot, length, type Vec } from '../collision/vector';

export const rotate = (q: Vec, v: Vec): number[] => quaternionRotate(q as number[], v as number[]);

interface Orientation {
  readonly rotation: Vec;
}

/** World rotation taking B's desired frame to its actual frame. */
export function rotationError(
  joint: JointRecord,
  a: Orientation,
  b: Orientation,
  offset?: Vec
): number[] {
  const parent = offset ? quaternionMultiply([...a.rotation], [...offset]) : [...a.rotation];
  const target = quaternionMultiply(parent, [...joint.reference]);
  return quaternionMultiply([...b.rotation], quaternionConjugate(target));
}

/** Signed twist in (-pi, pi], invariant under changes of quaternion sign. */
export function twist(q: number[], axis: number[]): number {
  const theta = 2 * Math.atan2(dot(q.slice(1), axis), q[0]!);
  return theta > Math.PI ? theta - 2 * Math.PI : theta <= -Math.PI ? theta + 2 * Math.PI : theta;
}

/** Pick the equivalent twist nearest to the previous accepted angle, even
 * when the quaternion representation of one or both bodies changes sign. */
export function hingeAngle(
  joint: JointRecord,
  a: Orientation,
  b: Orientation,
  axis: number[]
): number {
  const principal = twist(rotationError(joint, a, b), axis);
  return unwrap(principal, joint.unwrappedAngle);
}

/** Choose the angle branch continuous with the previous sample. */
export function unwrap(principal: number, previous?: number) {
  if (previous === undefined) return principal;
  const period = 2 * Math.PI;
  return principal + period * Math.round((previous - principal) / period);
}

/** Compute spherical joint coordinates from the body orientations. */
export function sphereCoordinates(joint: JointRecord, a: Orientation, b: Orientation) {
  const axisA = rotate(a.rotation, joint.localAxisA);
  const axisB = rotate(b.rotation, joint.localAxisB);
  const swing = cross(axisA, axisB);
  const cosine = dot(axisA, axisB);
  const coneAngle = Math.atan2(length(swing), cosine);
  // With a 180-degree swing the two frames have no unique twist.
  const twistAngle = cosine < -1 + 1e-10 ? 0 : twist(rotationError(joint, a, b), axisA);
  return { axisA, axisB, swing, cosine, coneAngle, twistAngle };
}

/** Project B's axle into the steering plane of A, eliminating spin. */
export function wheelCoordinates(joint: JointRecord, a: Orientation, b: Orientation) {
  const axis = rotate(a.rotation, joint.localAxisA);
  const forward = rotate(a.rotation, joint.axle!.a);
  const axle = rotate(b.rotation, joint.axle!.b);
  const steeringAngle = Math.atan2(dot(cross(forward, axle), axis), dot(forward, axle));
  return { axis, forward, axle, steeringAngle };
}
