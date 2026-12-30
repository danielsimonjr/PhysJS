/** Rotation coordinates of one spherical joint, expressed in parent axes. */
import {
  quaternionConjugate,
  quaternionExp,
  quaternionFromAxisAngle,
  quaternionLog,
  quaternionMultiply,
  quaternionNormalize,
  quaternionRotate,
} from '@danielsimonjr/mathts-functions';
import { add, cross, dot, length, neg, scale, unit } from '../collision/vector';
import { twist } from '../joints/coordinates';
import type { MultibodyNode } from './model';

/** Left increments use angular velocity resolved in the parent frame. */
export function advanceOrientation(q: number[], omega: number[], h: number) {
  const delta = quaternionExp([0, ...scale(omega, h / 2)]);
  return quaternionNormalize(quaternionMultiply(delta, q));
}

/** Principal rotation vector. Choose the same half-turn for q and -q. */
export function rotationVector(q: number[]) {
  const sign = q.find((x) => x !== 0) ?? 1;
  return scale(quaternionLog(sign < 0 ? neg(q) : q).slice(1), 2);
}

/** Swing followed in the product by twist about the *rest* axis.
 * At a full reversal twist is undefined. Assign the whole turn to swing. */
export function swingTwist(q: number[], axis: number[]) {
  const rotated = quaternionRotate(q, axis);
  const normal = cross(axis, rotated);
  const cosine = dot(axis, rotated);
  const swing = Math.atan2(length(normal), cosine);
  const singular = cosine < 0 && length(normal) < 1e-10;
  const angle = singular ? 0 : twist(q, axis);
  // Spatial derivative of 2 atan2(axis · vector(q), scalar(q)).
  const sum = add(axis, rotated);
  const gradient = singular ? axis : scale(sum, 2 / dot(sum, sum));
  const direction = singular ? unit(q.slice(1)) : unit(normal, 1e-12);
  return { swing, direction, angle, gradient };
}

/** Project a quaternion back into its feasible cone and signed twist interval. */
export function projectOrientation(link: MultibodyNode, q: number[]) {
  const limits = link.spherical!;
  if (limits.coneAngle === undefined && !limits.twistLimits) return q;
  const { swing, direction, angle } = swingTwist(q, link.axis);
  const bounded = Math.min(swing, limits.coneAngle ?? Math.PI);
  const [lo, hi] = limits.twistLimits ?? [-Math.PI, Math.PI];
  const twistAngle = Math.max(lo!, Math.min(hi!, angle));
  if (bounded === swing && twistAngle === angle) return q;
  const turn = quaternionFromAxisAngle(link.axis, twistAngle);
  const result =
    direction && bounded > 0
      ? quaternionNormalize(quaternionMultiply(quaternionFromAxisAngle(direction, bounded), turn))
      : turn;
  return dot(q, result) < 0 ? neg(result) : result;
}

/** Compute the rotational error of a spherical joint. */
export function sphericalError(target: number[], current: number[]) {
  return rotationVector(quaternionMultiply(target, quaternionConjugate(current)));
}
