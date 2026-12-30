/** Frame-end continuous motion for recordings. Finish ordinary integration first,
 * then clip fast bodies. Their velocity is available to the next contact solve. */
import {
  quaternionLog,
  quaternionMultiply,
  quaternionSlerp,
} from '@danielsimonjr/mathts-functions';
import { SOLVER_DEFAULTS } from '@danielsimonjr/physjs-core';
import type { BodyHandle, ColliderHandle, World } from '@danielsimonjr/physjs-core';
import type { BoxEvents } from './box-events';
import { boxExtents } from './box-safety';
import type { boxContactFilter } from './box-filters';
import { continuousImpact, type ContinuousOptions } from './world/continuous';
import { activeCollider, requireSlot } from './world/handles';
import { getAngularVelocity, getBodyType, getLinearVelocity } from './world/bodies';
import { writeColumn } from './world/storage';
import { createDynamicTree } from './collision/dynamic-tree';
import { eligiblePair, colliderAabb, groupsMatch } from './collision/broadphase';
import { bodyPose, colliderPose, type Pose } from './collision/pose';
import { isHalfSpace } from './collision/half-space';
import { add, length, sub, scale, neg } from './collision/vector';
import { kernelOf } from './collision/shape-kernels';
import { rigidMotion, motionBounds, rigidSweep } from './collision/rigid-sweep';
import { contactFaces, acceptSurfaceContact } from './collision/surface-contact';

const slop = 0.005;

export function deferredSweeps(
  world: World,
  seconds: number,
  factors: ReadonlyMap<BodyHandle, number>,
  accepts: ReturnType<typeof boxContactFilter>,
  preContinuous?: ContinuousOptions['preContinuous'],
  sensors?: Pick<BoxEvents, 'wantsSensor'>
) {
  const extents = boxExtents(world);
  const margin = world.solver.options?.contactMargin ?? SOLVER_DEFAULTS.contactMargin;
  const initial = new Map<BodyHandle, Pose>();
  const starts = new Map<ColliderHandle, Pose>();
  for (const [h, c] of world.colliders.byHandle) {
    if (!activeCollider(world, c) || c.sensor || !extents.has(c.body)) continue;
    if (!initial.has(c.body)) initial.set(c.body, bodyPose(world, c.body));
    starts.set(h, colliderPose(world, c));
  }
  const bullet = (body: BodyHandle) => world.solver.bodyOptions?.get(body)?.ccdEnabled;

  return () => {
    const fast = new Map<
      BodyHandle,
      { start: Pose; end: Pose; move: number[]; spin: number[]; fraction: number }
    >();
    for (const [body, start] of initial) {
      const end = bodyPose(world, body);
      const move = sub(end.position, start.position);
      const q = quaternionMultiply([...end.rotation], [...start.inverse]);
      const spin = scale(quaternionLog(q[0]! < 0 ? neg(q) : q).slice(1), 2);
      const extent = extents.get(body)!;
      const travel = length(move) + length(spin) * extent.max;
      const speed =
        Math.hypot(...getLinearVelocity(world, body)) +
        Math.hypot(...getAngularVelocity(world, body)) * extent.max;
      if (travel && Math.max(travel, seconds * speed) > (factors.get(body) ?? 0.5) * extent.min)
        fast.set(body, { start, end, move, spin, fraction: 1 });
    }
    const crossings: [ColliderHandle, ColliderHandle][] = [];
    if (!fast.size) return crossings;
    const hits = new Map<
      BodyHandle,
      { a: ColliderHandle; b: ColliderHandle; fraction: number }[]
    >();
    // The two native passes finalize non-bullets first. A bullet can then
    // collide with their corrected poses, never with another bullet.
    const tree = createDynamicTree<ColliderHandle>();
    const planes: ColliderHandle[] = [];
    const movingTargets: ColliderHandle[] = [];
    for (const [h, c] of world.colliders.byHandle) {
      if (!activeCollider(world, c) || (c.sensor && !sensors) || bullet(c.body)) continue;
      if (isHalfSpace(c.shape)) planes.push(h);
      else {
        tree.upsert(h, colliderAabb(world, c, slop));
        // Attached sensors are targets too, even though they never initiate a sweep.
        if (fast.has(c.body)) movingTargets.push(h);
      }
    }
    for (const bullets of [false, true]) {
      for (const [a, pose] of starts) {
        const ca = world.colliders.byHandle.get(a)!;
        const track = fast.get(ca.body);
        if (!track || !!bullet(ca.body) !== bullets) continue;
        const mover = rigidMotion(ca.shape, pose, track.move, track.spin, track.start.position);
        const candidates = tree.query(motionBounds(mover, 0));
        for (const b of [...candidates, ...planes]) {
          const cb = world.colliders.byHandle.get(b)!;
          if (
            (cb.sensor && !sensors?.wantsSensor(a, b)) ||
            (!bullets && getBodyType(world, cb.body) !== 'static') ||
            !eligiblePair(world, ca, cb) ||
            !groupsMatch(ca.solverGroups, cb.solverGroups) ||
            !accepts({ colliderA: a, colliderB: b })
          )
            continue;
          const other = rigidMotion(cb.shape, colliderPose(world, cb), [0, 0, 0]);
          // Both Box TOI routines target max(slop, rA + rB - slop)
          // between the two cores. PhysJS sweeps measure the surface gap.
          const radii = kernelOf(ca.shape).radius(ca.shape) + kernelOf(cb.shape).radius(cb.shape);
          // Keep the next contact inside the host world's detection margin.
          const target = Math.min(margin, Math.max(slop - radii, -slop));
          const hit = rigidSweep(mover, other, target, track.fraction);
          if (
            !hit ||
            (!cb.sensor && hit.fraction <= 0) ||
            hit.fraction >= track.fraction ||
            !acceptSurfaceContact(contactFaces(world, ca), hit.proxyA, hit.near, true) ||
            !acceptSurfaceContact(contactFaces(world, cb), hit.proxyB, hit.near, false)
          )
            continue;
          if (cb.sensor) {
            // Native buffers retain up to eight candidates for each fast body.
            // Include an initial overlap, even when the body exits in this frame.
            const list = hits.get(ca.body) ?? [];
            if (list.length < 8) list.push({ a, b, fraction: hit.fraction });
            hits.set(ca.body, list);
            continue;
          }
          if (preContinuous && !preContinuous(continuousImpact(world, a, b, hit, seconds, 0)))
            continue;
          track.fraction = hit.fraction;
        }
      }
      for (const [body, { start, end, move, fraction }] of fast) {
        if (!!bullet(body) !== bullets || fraction === 1) continue;
        const slot = requireSlot(world.bodies, body);
        writeColumn(world.bodies, 'position', slot, add(start.position, scale(move, fraction)));
        writeColumn(
          world.bodies,
          'rotation',
          slot,
          quaternionSlerp([...start.rotation], [...end.rotation], fraction)
        );
      }
      if (!bullets)
        for (const h of movingTargets) {
          const c = world.colliders.byHandle.get(h)!;
          if (fast.get(c.body)!.fraction < 1) tree.upsert(h, colliderAabb(world, c, slop));
        }
    }
    for (const [body, list] of hits) {
      const stop = fast.get(body)!.fraction;
      for (const { a, b, fraction } of list) if (fraction < stop) crossings.push([a, b]);
    }
    return crossings;
  };
}
