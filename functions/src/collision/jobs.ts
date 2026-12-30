import {
  COLLISION_DEFAULTS,
  type ContactPoint,
  type ContactManifold,
} from '@danielsimonjr/physjs-core';
import { validSimplex, vertexCount, type SimplexSlot } from './contact-simplex';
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
  /** Optional per-pair input hints. Omitted in ordinary collision jobs. */
  readonly simplices?: readonly (SimplexSlot | undefined)[];
}

// Each slot contains a count, normal and up to four (position, depth) tuples.
// The receiver owns the collider/body IDs. Zero count denotes a separated pair.
const capacity = COLLISION_DEFAULTS.maxManifoldPoints;
const stride = 4 + 4 * capacity;

// Optional tail contains only counts and core vertex indices, never coordinates.
// Store iterations, status (cold, warm or rechecked), count, then up to three pairs.
const extra = 9;
const resultSize = (job: CollisionJob) => job.pairs.length * (stride + (job.simplices ? extra : 0));

function packSimplex(values: Float64Array, at: number, slot: SimplexSlot) {
  const result = slot.result!;
  values[at] = result.iterations;
  values[at + 1] = result.warm ? 1 : result.rechecked ? -1 : 0;
  values[at + 2] = result.pairs.length;
  for (const [i, pair] of result.pairs.entries()) values.set(pair, at + 3 + 2 * i);
}

function unpackSimplex(job: CollisionJob, values: Float64Array, i: number) {
  const slot = job.simplices![i];
  const at = stride * job.pairs.length + extra * i;
  const iterations = values[at]!,
    status = values[at + 1]!,
    count = values[at + 2]!;
  const [a, b] = job.pairs[i]!;
  const na = vertexCount(a.record.shape),
    nb = vertexCount(b.record.shape);
  const cap = job.planar ? na + nb : COLLISION_DEFAULTS.maxIterations;
  if (!Number.isInteger(count) || count < 0 || count > (job.planar ? 2 : 3))
    throw new RangeError('invalid simplex size');
  for (let k = slot ? 3 + 2 * count : 0; k < extra; k++)
    if (values[at + k] !== 0) throw new RangeError('invalid simplex padding');
  if (!slot) return;
  if (
    !Number.isInteger(iterations) ||
    iterations < 1 ||
    iterations > cap + (slot.seed.length ? 1 : 0) ||
    ![-1, 0, 1].includes(status) ||
    (status !== 0 && !slot.seed.length) ||
    (status === 1 ? iterations !== 1 : slot.seed.length && iterations < 2)
  )
    throw new RangeError('invalid simplex counters');
  const pairs = Array.from(
    { length: count },
    (_, k) => [values[at + 3 + 2 * k]!, values[at + 4 + 2 * k]!] as const
  );
  if (
    !validSimplex(pairs, na, nb, job.planar) ||
    (status === 1 &&
      (pairs.length !== slot.seed.length ||
        pairs.some(([u, v], k) => u !== slot.seed[k]![0] || v !== slot.seed[k]![1])))
  )
    throw new RangeError('invalid simplex indices');
  slot.result = { iterations, warm: status === 1, rechecked: status === -1, pairs };
}

/** Evaluate the pairs in a job and pack the results. */
export function solveCollisionJob(job: CollisionJob) {
  const values = new Float64Array(resultSize(job));
  job.pairs.forEach((pair, i) => {
    const input = job.simplices?.[i];
    const slot = input && { seed: input.seed };
    const m = testContact(pair, job.margin, job.planar, slot);
    if (slot) packSimplex(values, stride * job.pairs.length + extra * i, slot);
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
    values.length !== resultSize(job) ||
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
    if (job.simplices) unpackSimplex(job, values, i);
    let k = i * stride;
    const count = values[k]!;
    if (!Number.isInteger(count) || count < 0 || count > (a.pointContact ? 1 : capacity))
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
      if (depth < -pairMargin(a, b, job.margin)) {
        const companion = (chain: typeof a, solid: typeof b) =>
          chain.record.cornerPolicy === 'box2d' &&
          !['circle', 'segment2d', 'halfSpace2d'].includes(solid.record.shape.type);
        if (!job.planar || count !== 2 || !(companion(a, b) || companion(b, a)))
          throw new RangeError('invalid contact point');
        if (p === 0) {
          // A narrow endpoint clip can place both points beyond the
          // admission margin. Only a fresh local patch can prove that
          // this happened, so check these exceptional replies in full.
          const expected = testContact(job.pairs[i]!, job.margin, true);
          if (
            !expected ||
            expected.points.length !== 2 ||
            expected.normal.some((x, d) => x !== normal[d]) ||
            expected.points.some(
              (point, j) =>
                point.depth !== values[k + 4 * j + 3] ||
                point.position.some((x, d) => x !== values[k + 4 * j + d])
            )
          )
            throw new RangeError('invalid clipped contact patch');
          return expected;
        }
        // A second endpoint can be farther from the plane. Midpoint
        // projection halves the change in depth along the contact normal.
        const first = points[0]!;
        const along =
          normal[0] * (values[k]! - first.position[0]) +
          normal[1] * (values[k + 1]! - first.position[1]);
        if (Math.abs(Math.abs(along) - (first.depth - depth) / 2) > slack)
          throw new RangeError('invalid clipped contact point');
      }
      if (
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
