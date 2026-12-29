/** Transport cached contact witnesses within a bounded change of relative pose. */
import {
  quaternionConjugate,
  quaternionMultiply,
  quaternionRotate,
} from '@danielsimonjr/mathts-functions';
import {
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
  requireSlot(world.bodies, body);
  if (typeof enabled !== 'boolean') throw new TypeError('expected a boolean recycling flag');
  if (enabled) world.solver.freshContacts?.delete(body);
  else {
    (world.solver.freshContacts ??= new Map()).set(body, true);
    for (const [key, entry] of world.solver.manifolds ?? [])
      if (entry.manifold.bodyA === body || entry.manifold.bodyB === body)
        world.solver.manifolds!.delete(key);
  }
}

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

// Bound the difference between the two body rotations, even at a stationary contact.
const MIN_ALIGNMENT = Math.cos(0.05 / 2);
export function transport(
  old: CachedManifold,
  nowA: Vec,
  nowB: Vec,
  limit: number
): ContactManifold | undefined {
  const a = motion(old.poseA, nowA),
    b = motion(old.poseB, nowB);
  if (Math.abs(dot(a.rotation, b.rotation)) < MIN_ALIGNMENT) return;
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
    if (depth < -old.margin || length(sub(separation, scale(normal, point.depth))) > limit) return;
    // Recheck grazing contacts whose sign may be affected by lateral slip.
    const slip = length(sub(separation, scale(normal, depth)));
    if (slip > 1e-12 && Math.abs(depth) <= slip) return;
    const p = scale(add(pa, pb), 0.5);
    points.push({ position: [p[0]!, p[1]!, p[2]!], depth });
  }
  points.sort((x, y) => y.depth - x.depth);
  return { ...m, normal, points };
}
