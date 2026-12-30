/** Kinematics shared by compliant track pins and their reaction readback. */
import type { BodyHandle, World } from '@danielsimonjr/physjs-core';
import { cross, dot, length, scale, sub } from '../collision/vector';
import { velocityAtPoint } from '../dynamics/actions';
import { tangents } from '../dynamics/solver';
import { getAngularVelocity } from '../world/bodies';

/** Shortest alignment vector, with a deterministic axis for opposite directions. */
export function alignment(desired: number[], actual: number[]): number[] {
  const axis = cross(desired, actual);
  const sine = length(axis);
  const cosine = dot(desired, actual);
  if (sine < 1e-12) return cosine < 0 ? scale(tangents(desired)[0], Math.PI) : axis;
  return scale(axis, Math.atan2(sine, cosine) / sine);
}

/** Both anchors move relative to the preceding link, at the same world point. */
export function pinRates(
  world: World,
  a: BodyHandle,
  b: BodyHandle,
  point: number[],
  axis: number[]
) {
  const velocity = sub(velocityAtPoint(world, b, point), velocityAtPoint(world, a, point));
  const entering = { a: getAngularVelocity(world, a), b: getAngularVelocity(world, b) };
  const spin = sub(entering.b, entering.a);
  const pitch = dot(axis, spin);
  return { velocity, entering, pitch, tiltRate: sub(spin, scale(axis, pitch)) };
}
