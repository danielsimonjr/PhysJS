/** Box2D safety factors gate sweeps against static geometry. Bullets can
 * additionally sweep against kinematic and non-bullet dynamic bodies. */
import type { BodyHandle, ContactManifold, World } from '@danielsimonjr/physjs-core';
import { kernelOf } from './collision/shape-kernels';
import { colliderProxy, findContacts } from './collision/contacts';
import { bodyPose } from './collision/pose';
import type { Motion } from './collision/rigid-sweep';
import { cross, length, sub } from './collision/vector';
import { wakeBody } from './dynamics/sleep';
import { getBodyType } from './world/bodies';
import { activeCollider } from './world/handles';

export function wakeTouching(
  world: World,
  body: BodyHandle,
  accepts: (contact: ContactManifold) => boolean
) {
  for (const c of findContacts(world)) {
    if (
      (body !== c.bodyA && body !== c.bodyB) ||
      world.colliders.byHandle.get(c.colliderA)?.sensor ||
      world.colliders.byHandle.get(c.colliderB)?.sensor ||
      !accepts(c)
    )
      continue;
    const other = c.bodyA === body ? c.bodyB : c.bodyA;
    if (getBodyType(world, other) === 'dynamic') wakeBody(world, other);
  }
}

export function boxExtents(world: World) {
  const extents = new Map<BodyHandle, { min: number; max: number }>();
  for (const c of world.colliders.byHandle.values()) {
    if (!activeCollider(world, c) || c.sensor || getBodyType(world, c.body) !== 'dynamic') continue;
    const p = colliderProxy(world, c),
      points = p.planar;

    const pivot = bodyPose(world, c.body).position;
    const extent = extents.get(c.body) ?? { min: Infinity, max: 0 };
    if (!points?.length) {
      const half = kernelOf(c.shape).halfExtents(c.shape);
      const min = p.ends || c.shape.type === 'sphere' ? p.radius : Math.min(...half);
      extent.min = Math.min(extent.min, min);
      extent.max = Math.max(extent.max, length(sub(p.center, pivot)) + length(half));
      extents.set(c.body, extent);
      continue;
    }
    if (points.length <= 2) extent.min = Math.min(extent.min, p.radius);
    let prev = points.at(-1)!;
    for (const point of points) {
      extent.max = Math.max(extent.max, length(sub(point, pivot)) + p.radius);
      if (points.length > 2) {
        const edge = sub(point, prev);
        const distance = length(cross(edge, sub(point, p.center))) / length(edge);
        extent.min = Math.min(extent.min, distance + p.radius);
      }
      prev = point;
    }
    extents.set(c.body, extent);
  }
  return extents;
}

export function boxSweeps(world: World, factors: ReadonlyMap<BodyHandle, number>) {
  const extents = boxExtents(world);
  const bullet = (body: BodyHandle) => world.solver.bodyOptions?.get(body)?.ccdEnabled;
  function sweeps(a: BodyHandle, b: BodyHandle, motion: Motion) {
    const extent = extents.get(a);
    if (!extent) return false;
    const factor = factors.get(a) ?? 0.5;
    const motionBound = length(motion.move) + extent.max * length(motion.spin);
    if (motionBound <= factor * extent.min) return false;
    return getBodyType(world, b) === 'static' || (!!bullet(a) && !bullet(b));
  }
  return (a: BodyHandle, b: BodyHandle, ma: Motion, mb: Motion) =>
    sweeps(a, b, ma) || sweeps(b, a, mb);
}
