/** Transport cached contact witnesses within a bounded change of relative pose. */
import {
  quaternionConjugate,
  quaternionMultiply,
  quaternionRotate,
} from '@danielsimonjr/mathts-functions';
import {
  COLLISION_DEFAULTS,
  SOLVER_DEFAULTS,
  type BodyHandle,
  type CachedManifold,
  type ContactManifold,
  type ContactPoint,
  type World,
} from '@danielsimonjr/physjs-core';
import { requireSlot } from '../world/handles';
import { readValue } from '../world/validate';
import { add, dot, length, scale, sub, unit, type Vec } from './vector';

/** Enable moving-pair recycling within this distance. Zero turns all recycling off. */
export function setContactRecycleDistance(world: World, distance: number) {
  readValue('contactRecycleDistance', distance, {
    components: 1,
    scalar: true,
    rule: 'nonNegative',
  });
  const options = world.solver.options ?? { ...SOLVER_DEFAULTS, warmStart: true, sleeping: true };
  Object.assign(world.solver, {
    options: { ...options, contactRecycleDistance: distance, recycleContacts: distance > 0 },
  });
  if (distance === 0) delete world.solver.manifolds;
}

/** A zero distance permits only exact matches if recycleContacts is explicitly true. */
export function getContactRecycleDistance(world: World): number {
  const options = world.solver.options;
  return options?.recycleContacts === false ? 0 : (options?.contactRecycleDistance ?? 0);
}

/** Per-body permission, independent of the global threshold. Applies on the next detection. */
export function setBodyContactRecycling(world: World, body: BodyHandle, enabled: boolean) {
  changeBodyRecycling(world, body, enabled, false);
}

/** A recorded body switch can affect only future broadphase allocations. */
export function changeBodyRecycling(
  world: World,
  body: BodyHandle,
  enabled: boolean,
  retain: boolean
) {
  requireSlot(world.bodies, body);
  if (typeof enabled !== 'boolean') throw new TypeError('expected a boolean recycling flag');
  if (enabled) world.solver.freshContacts?.delete(body);
  else {
    (world.solver.freshContacts ??= new Map()).set(body, true);
    if (retain) return;
    for (const [key, entry] of world.solver.manifolds ?? [])
      if (entry.manifold.bodyA === body || entry.manifold.bodyB === body)
        world.solver.manifolds!.delete(key);
  }
}

/** Check whether a body can reuse its previous contacts. */
export function isBodyContactRecyclingEnabled(world: World, body: BodyHandle): boolean {
  requireSlot(world.bodies, body);
  return !world.solver.freshContacts?.has(body);
}

function motion(from: Vec, to: Vec) {
  const rotation = quaternionMultiply(to.slice(3), quaternionConjugate(from.slice(3)));
  const origin = from.slice(0, 3),
    position = to.slice(0, 3);
  const rotate = (p: Vec) => quaternionRotate(rotation, [...p]);
  return { rotation, rotate, move: (p: Vec) => add(position, rotate(sub(p, origin))) };
}

/** Transport a cached contact manifold to the current poses. */
export function transport(
  old: CachedManifold,
  nowA: Vec,
  nowB: Vec,
  limit: number
): ContactManifold | undefined {
  const a = motion(old.poseA, nowA),
    b = motion(old.poseB, nowB);
  // A long offset collider can sweep through its partner while a contact near
  // the rotation centre barely moves. Only a common rigid turn is reusable.
  const sign = dot(a.rotation, b.rotation) < 0 ? -1 : 1;
  if (a.rotation.some((x, i) => Math.abs(x - sign * b.rotation[i]!) > 8 * Number.EPSILON)) return;
  // Test both origins in the opposite body's frame. Common rigid motion cancels.
  if (
    length(sub(a.move(old.poseB.slice(0, 3)), nowB.slice(0, 3))) > limit ||
    length(sub(b.move(old.poseA.slice(0, 3)), nowA.slice(0, 3))) > limit
  )
    return;
  const m = old.manifold;
  const direction = unit(add(a.rotate(m.normal), b.rotate(m.normal)));
  if (!direction) return;
  const normal: [number, number, number] = [direction[0]!, direction[1]!, direction[2]!];
  const points: ContactPoint[] = [];
  for (const point of m.points) {
    // Reconstruct the two surface witnesses from the signed penetration.
    const half = scale(m.normal, 0.5 * point.depth);
    const pa = a.move(add(point.position, half)),
      pb = b.move(sub(point.position, half));
    const separation = sub(pa, pb);
    const depth = dot(separation, normal);
    // A different face may become the least-penetrating axis on compression.
    if (depth > 0 && depth > point.depth + COLLISION_DEFAULTS.tolerance) return;
    if (depth < -old.margin || length(sub(separation, scale(normal, point.depth))) > limit) return;
    // A small sideways motion may invalidate an arbitrarily narrow face patch.
    // Retest it, and any grazing witness whose sign is sensitive to roundoff.
    const slip = length(sub(separation, scale(normal, depth)));
    if (
      slip > 8 * Number.EPSILON * Math.max(1, Math.abs(depth)) ||
      Math.abs(depth) <= COLLISION_DEFAULTS.tolerance
    )
      return;
    const p = scale(add(pa, pb), 0.5);
    points.push({ position: [p[0]!, p[1]!, p[2]!], depth });
  }
  points.sort((x, y) => y.depth - x.depth);
  return { ...m, normal, points };
}
