import {
  COLLISION_DEFAULTS,
  type ContactPoint,
  type ContactManifold,
} from '@danielsimonjr/physjs-core';
import { pairMargin, testContact, type ContactPair } from './contacts';
import { isHalfSpace } from './half-space';
import { pairSkin } from './skin';
import { kernelOf } from './shape-kernels';

/** Input batch for a collision worker. */
export interface CollisionJob {
  readonly id: number;
  readonly pairs: readonly ContactPair[];
  readonly planar: boolean;
  readonly margin: number;
}

// Each slot contains a count, normal and up to four (position, depth) tuples.
// The receiver owns the collider/body IDs. Zero count denotes a separated pair.
const capacity = COLLISION_DEFAULTS.maxManifoldPoints;
const stride = 4 + 4 * capacity;

/** Evaluate the pairs in a job and pack the results. */
export function solveCollisionJob(job: CollisionJob) {
  const values = new Float64Array(stride * job.pairs.length);
  job.pairs.forEach((pair, i) => {
    const m = testContact(pair, job.margin, job.planar);
    if (!m) return;
    let k = i * stride;
    values[k] = m.points.length;
    values.set(m.normal, k + 1);
    for (const point of m.points) {
      k += 4;
      values.set(point.position, k);
      values[k + 3] = point.depth;
    }
  });
  return { id: job.id, values };
}

/** Decode a worker result for the corresponding collision job. */
export function readCollisionResult(
  job: CollisionJob,
  values: Float64Array
): (ContactManifold | undefined)[] {
  if (
    !(values instanceof Float64Array) ||
    values.length !== stride * job.pairs.length ||
    !values.every(Number.isFinite)
  )
    throw new RangeError('invalid collision result');
  // Bound each shape by half its box diagonal once per batch. The job's
  // poses include collider offsets and are independent of the worker reply.
  const radii = new Map<ContactPair[number], number>();
  function radius(c: ContactPair[number]): number {
    let r = radii.get(c);
    if (r === undefined) {
      const { shape } = c.record;
      // A plane witness is a projection of the finite partner. Its depth
      // cannot exceed centre distance plus the finite partner's radius.
      r = isHalfSpace(shape) ? 0 : Math.hypot(...kernelOf(shape).halfExtents(shape));
      radii.set(c, r);
    }
    return r;
  }
  return job.pairs.map(([a, b], i) => {
    let k = i * stride;
    const count = values[k]!;
    if (!Number.isInteger(count) || count < 0 || count > capacity)
      throw new RangeError('invalid contact count');
    // A separated pair has no normal. Every unused field must still be
    // zero, including points hidden by a corrupted or truncated count.
    const used = count ? 4 + 4 * count : 1;
    for (let j = k + used; j < k + stride; j++)
      if (values[j] !== 0) throw new RangeError('invalid contact padding');
    if (count === 0) return;
    const normal: [number, number, number] = [values[k + 1]!, values[k + 2]!, values[k + 3]!];
    if (Math.abs(Math.hypot(...normal) - 1) > 1e-6 || (job.planar && normal[2] !== 0))
      throw new RangeError('invalid contact normal');
    // The distance between any two surface witnesses is at most span.
    // A clipped contact is half a depth away from its incident surface.
    // Allow either shape to be incident and account for large world offsets.
    const u = a.pose.position,
      v = b.pose.position;
    const distance = Math.hypot(u[0]! - v[0]!, u[1]! - v[1]!, u[2]! - v[2]!);
    const ra = radius(a),
      rb = radius(b);
    const span = distance + ra + rb;
    const skin = pairSkin(a.record, b.record);
    const x = u[0]! / 2 + v[0]! / 2,
      y = u[1]! / 2 + v[1]! / 2,
      z = u[2]! / 2 + v[2]! / 2;
    const slack =
      COLLISION_DEFAULTS.tolerance +
      64 * Number.EPSILON * Math.max(span, skin, Math.abs(x), Math.abs(y), Math.abs(z));
    const extent = distance / 2 + Math.max(ra, rb) + slack;
    const points: ContactPoint[] = [];
    for (let p = 0; p < count; p++) {
      k += 4;
      const depth = values[k + 3]!;
      // Witness positions and bounding radii describe the unpadded shapes.
      const geometric = Math.abs(depth - skin);
      if (
        depth < -pairMargin(a, b, job.margin) ||
        geometric > span + slack ||
        (job.planar && values[k + 2] !== 0) ||
        Math.hypot(values[k]! - x, values[k + 1]! - y, values[k + 2]! - z) > extent + geometric / 2
      )
        throw new RangeError('invalid contact point');
      points.push({ position: [values[k]!, values[k + 1]!, values[k + 2]!], depth });
    }
    return {
      colliderA: a.handle,
      colliderB: b.handle,
      bodyA: a.record.body,
      bodyB: b.record.body,
      normal,
      points,
    };
  });
}
