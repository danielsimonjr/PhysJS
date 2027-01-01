/**
 * The event queue. `step` queues `EVENT_TYPES` events in the world; the caller
 * drains them, as fourJS's adapter `drainEvents` does.
 */

import type {
  BodyHandle,
  ContactManifold,
  JointHandle,
  PhysicsEvent,
  World,
} from '@danielsimonjr/physjs-core';
import { forceThreshold, wantsTransitions } from '../collision/interaction';
import { pairKey } from '../dynamics/solver';
import { activeCollider } from './handles';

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
  const before = world.solver.touching;
  const ended = (world.solver.box2D ?? world.solver.box3D)?.ended;
  const byHandle = world.colliders.byHandle;
  const now = new Map(
    manifolds
      .filter((m) => m.points.some((p) => p.depth >= 0))
      .map((m) => {
        const { colliderA, colliderB, bodyA, bodyB } = m;
        const a = byHandle.get(colliderA)!,
          b = byHandle.get(colliderB)!;
        const key = (a.sensor || b.sensor ? 'sensor:' : '') + pairKey(m);
        // Keep pair history even when no transition is requested. If a
        // collider is removed or disabled, end only an announced pair.
        const prior = ended?.has(key) ? undefined : before.get(key);
        const silent = prior ? prior.silentStart : !wantsTransitions(a, b);
        return [
          key,
          { colliderA, colliderB, bodyA, bodyB, ...(silent && { silentStart: true as const }) },
        ] as const;
      })
  );
  for (const [key, pair] of before) {
    if (now.has(key) && !ended?.has(key)) continue;
    const { colliderA, colliderB, bodyA, bodyB } = pair;
    const a = byHandle.get(colliderA),
      b = byHandle.get(colliderB);
    const active = a && b && activeCollider(world, a) && activeCollider(world, b);
    if (active ? wantsTransitions(a, b) : !pair.silentStart)
      emit(world, {
        type: key.startsWith('sensor:') ? 'sensorEnd' : 'contactEnd',
        colliderA,
        colliderB,
        bodyA,
        bodyB,
      });
  }
  for (const [key, pair] of now)
    if ((!before.has(key) || ended?.has(key)) && !pair.silentStart)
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

/** One joint reaction sample evaluated against its configured thresholds. */
export interface JointThresholdSample {
  readonly joint: JointHandle;
  readonly bodyA: BodyHandle;
  readonly bodyB: BodyHandle;
  readonly forceThreshold?: number;
  readonly torqueThreshold?: number;
  readonly force: number;
  readonly torque: number;
  readonly substep?: number;
}

/** Queue `jointThreshold` events in ascending joint-handle order for qualifying samples. */
export function queueJointThresholdEvents(
  world: World,
  samples: readonly JointThresholdSample[]
): void {
  if (!samples.length) return;
  const qualified = samples
    .filter(
      (s) =>
        (s.forceThreshold !== undefined && s.force >= s.forceThreshold) ||
        (s.torqueThreshold !== undefined && s.torque >= s.torqueThreshold)
    )
    .sort((a, b) => a.joint - b.joint);
  for (const s of qualified) {
    emit(world, {
      type: 'jointThreshold',
      joint: s.joint,
      bodyA: s.bodyA,
      bodyB: s.bodyB,
      force: s.force,
      torque: s.torque,
      ...(s.substep !== undefined && { substep: s.substep }),
    });
  }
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
    const worldHit = world.solver.options?.hitSpeedThreshold ?? Infinity;
    const speed = Math.min(a.hitSpeedThreshold ?? worldHit, b.hitSpeedThreshold ?? worldHit);
    const threshold = Math.min(forceThreshold(a), forceThreshold(b));
    const count = contact.points.length;
    if (speed === Infinity && threshold === Infinity) {
      i += count;
      continue;
    }
    // Rolling supports retain distinct world normals within one pair.
    const components: [number, number, number] | undefined = contact.points[0]?.roller
      ? [0, 0, 0]
      : undefined;
    let peakDirection = normal;
    let fastest: typeof first | undefined,
      total = 0,
      peak = 0;
    for (const end = i + count; i < end; i++) {
      const point = points[i]!;
      const impulse = point.normal.impulse;
      if (impulse <= 0) continue;
      if (point.approachSpeed > (fastest?.approachSpeed ?? speed)) fastest = point;
      total += impulse;
      if (components) {
        const n = point.contact.normal;
        components[0] += (n[0] * impulse) / dt;
        components[1] += (n[1] * impulse) / dt;
        components[2] += (n[2] * impulse) / dt;
        if (impulse > peak) peakDirection = n;
      }
      peak = Math.max(peak, impulse);
    }
    if (fastest)
      emit(world, {
        type: 'hit',
        colliderA,
        colliderB,
        bodyA,
        bodyB,
        normal: [...fastest.contact.normal],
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
        totalForce: components ?? [normal[0] * force, normal[1] * force, normal[2] * force],
        totalForceMagnitude: force,
        maxForceDirection: [...peakDirection],
        maxForceMagnitude: peak / dt,
        pointCount: count,
      });
  }
}
