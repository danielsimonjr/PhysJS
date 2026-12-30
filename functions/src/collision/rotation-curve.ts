/** Normalized interpolation between the two orientations of a sweep. */
import {
  quaternionFromAxisAngle,
  quaternionMultiply,
  quaternionNormalize,
} from '@danielsimonjr/mathts-functions';
import type { Pose } from './pose';
import { length, scale, type Vec } from './vector';

export type RotationCurve = ReturnType<typeof rotationCurve>;

/** Planar rotations interpolate (cos, sin), spatial rotations interpolate
 * unit quaternions with the nearest sign. Both turn about a fixed world axis. */
export function rotationCurve(start: Pose, end: Vec, planar: boolean) {
  const size = Math.max(...end.map(Math.abs));
  if (!size) throw new RangeError('endRotation must be nonzero');
  const q = quaternionNormalize(end.map((x) => x / size));
  const relative = quaternionMultiply(q, [...start.inverse]);
  const w = Math.abs(relative[0]!);
  if (planar && w <= 1e-10)
    throw new RangeError('opposite planar rotations require angularDisplacement');
  const vector = relative.slice(1);
  const magnitude = length(vector);
  const axis = magnitude ? vector.map((x) => (relative[0]! < 0 ? -x : x) / magnitude) : [0, 0, 1];

  // k = tan(half the arc in interpolation space). Quaternion angles
  // cover half the physical angle. This form avoids 1 + cos(theta)
  // cancellation when the two planar orientations nearly oppose.
  const k = magnitude / (planar ? w : 1 + w);
  const factor = planar ? 1 : 2;
  const peak = 2 * factor * k;
  const turn = (t: number) =>
    quaternionFromAxisAngle(axis, factor * Math.atan2(2 * t * k, 1 + (1 - 2 * t) * k * k));
  const spin = (t: number) => scale(axis, peak / (1 + ((2 * t - 1) * k) ** 2));

  // Angular speed is peak / (1 + u²), u = (2t - 1) k. Left and right of
  // the midpoint, speed decreases monotonically with distance from it.
  // Acceleration magnitude scales with |u| / (1 + u²)². It peaks at
  // |u| = 1/sqrt(3). Bound both on the proposed interval, avoiding the
  // large midpoint values outside it for near-opposite planar sweeps.
  function rates(t: number, dt: number) {
    const closest = Math.max(0, 2 * t - 1, 1 - 2 * (t + dt));
    const u = k * closest;
    const speed = peak / (1 + u ** 2);
    const v = Math.max(u, 1 / Math.sqrt(3));
    return { speed, acceleration: (4 * k * peak * v) / (1 + v ** 2) ** 2 };
  }
  return { peak, turn, spin, rates };
}
