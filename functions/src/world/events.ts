/**
 * The event queue. `step` queues `EVENT_TYPES` events in the world; the caller
 * drains them, as fourJS's adapter `drainEvents` does.
 */

import type { ContactManifold, PhysicsEvent, World } from '@danielsimonjr/physjs-core';
import { pairKey } from '../dynamics/solver';

/** Queues an event. */
export function emit(world: World, event: PhysicsEvent): void {
  world.events.push(event);
}

/**
 * Returns the events queued since the last call, oldest first, and clears the
 * queue.
 *
 * ```ts
 * step(world, 1 / 60);
 * for (const event of drainEvents(world)) if (event.type === 'contactBegin') play(event);
 * ```
 */
export function drainEvents(world: World): PhysicsEvent[] {
  return world.events.splice(0, world.events.length);
}

/**
 * Queues `contactBegin` (or `sensorBegin` for sensors) for pairs that touch now and did not before, and
 * `contactEnd` (or `sensorEnd`) for pairs that touched before and no longer do. A pair touches
 * when any of its manifold points has depth >= 0 (points inside the margin
 * only do not count).
 */
export function updateTouching(world: World, manifolds: readonly ContactManifold[]): void {
  const now = new Map(
    manifolds
      .filter((m) => m.points.some((p) => p.depth >= 0))
      .map((m) => {
        const { colliderA, colliderB, bodyA, bodyB } = m;
        // Preserve the event kind even if either collider is removed or changed.
        const sensor =
          world.colliders.byHandle.get(colliderA)!.sensor ||
          world.colliders.byHandle.get(colliderB)!.sensor;
        return [
          (sensor ? 'sensor:' : '') + pairKey(m),
          { colliderA, colliderB, bodyA, bodyB },
        ] as const;
      })
  );
  const before = world.solver.touching;
  for (const [key, pair] of before)
    if (!now.has(key))
      emit(world, { type: key.startsWith('sensor:') ? 'sensorEnd' : 'contactEnd', ...pair });
  for (const [key, pair] of now)
    if (!before.has(key))
      emit(world, { type: key.startsWith('sensor:') ? 'sensorBegin' : 'contactBegin', ...pair });
  world.solver.touching = now;
}

/** Common view of rigid and reduced-coordinate rows after the last solver sweep. */
interface ReportPoint {
  readonly contact: ContactManifold;
  readonly position: readonly [number, number, number];
  readonly approachSpeed: number;
  readonly normal: { readonly impulse: number };
}

/** Each solver emits all rows for a manifold contiguously. Read them after any worker solve. */
export function queueContactReports(world: World, points: readonly ReportPoint[], dt: number) {
  let i = 0;
  while (i < points.length) {
    const first = points[i]!;
    const contact = first.contact;
    const { colliderA, colliderB, bodyA, bodyB, normal } = contact;
    const a = world.colliders.byHandle.get(colliderA)!;
    const b = world.colliders.byHandle.get(colliderB)!;
    const speed = Math.min(a.hitSpeedThreshold ?? Infinity, b.hitSpeedThreshold ?? Infinity);
    const threshold = Math.min(
      a.contactForceThreshold ?? Infinity,
      b.contactForceThreshold ?? Infinity
    );
    const count = contact.points.length;
    if (speed === Infinity && threshold === Infinity) {
      i += count;
      continue;
    }
    let fastest: typeof first | undefined,
      total = 0,
      peak = 0;
    for (const end = i + count; i < end; i++) {
      const point = points[i]!;
      const impulse = point.normal.impulse;
      if (impulse <= 0) continue;
      if (point.approachSpeed > (fastest?.approachSpeed ?? speed)) fastest = point;
      total += impulse;
      peak = Math.max(peak, impulse);
    }
    if (fastest)
      emit(world, {
        type: 'hit',
        colliderA,
        colliderB,
        bodyA,
        bodyB,
        normal: [...normal],
        point: [...fastest.position],
        approachSpeed: fastest.approachSpeed,
        normalImpulse: fastest.normal.impulse,
      });
    const force = total / dt;
    if (force > threshold)
      emit(world, {
        type: 'contactForce',
        colliderA,
        colliderB,
        bodyA,
        bodyB,
        totalForce: [normal[0] * force, normal[1] * force, normal[2] * force],
        totalForceMagnitude: force,
        maxForceDirection: [...normal],
        maxForceMagnitude: peak / dt,
        pointCount: count,
      });
  }
}
