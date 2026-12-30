/** Box2D safety factors gate sweeps against static geometry. Bullets can
 * additionally sweep against kinematic and non-bullet dynamic bodies. */
import { massProperties } from '@danielsimonjr/mathts-functions';
import type {
  BodyHandle,
  ColliderHandle,
  ContactManifold,
  World,
} from '@danielsimonjr/physjs-core';
import { kernelOf } from './collision/shape-kernels';
import { colliderProxy, findContacts } from './collision/contacts';
import { hullInnerRadius } from './collision/hull';
import { bodyPose, pointToWorld } from './collision/pose';
import type { Motion } from './collision/rigid-sweep';
import { cross, length, sub } from './collision/vector';
import { wakeBody } from './dynamics/sleep';
import { getBodyType } from './world/bodies';
import { activeCollider } from './world/handles';

/** Wake dynamic neighbors in accepted contacts that exclude sensors. */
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

/** Per-shape centroid at the start of the frame and distance to its closest face. */
export interface BoxExtent {
  center: readonly number[];
  min: number;
}

/** Sleep bounds include kinematic geometry and sensors. Sweep bounds
 * only apply to solid parts attached to dynamic bodies. */
export function boxExtents(
  world: World,
  parts?: Map<ColliderHandle, BoxExtent>,
  purpose: 'sweep' | 'sleep' = 'sweep'
) {
  const extents = new Map<BodyHandle, { min: number; max: number }>();
  for (const [h, c] of world.colliders.byHandle) {
    if (!activeCollider(world, c)) continue;
    const type = getBodyType(world, c.body);
    if (purpose === 'sleep' ? type === 'static' : c.sensor || type !== 'dynamic') continue;
    const p = colliderProxy(world, c),
      points = p.planar;

    const pivot = bodyPose(world, c.body).position;
    const extent = extents.get(c.body) ?? { min: Infinity, max: 0 };
    if (!points?.length) {
      const half = kernelOf(c.shape).halfExtents(c.shape);
      const min =
        c.shape.type === 'convexPolyhedron'
          ? hullInnerRadius(c.shape)
          : p.ends || c.shape.type === 'sphere'
            ? p.radius
            : Math.min(...half);
      parts?.set(h, { center: p.center, min });
      extent.min = Math.min(extent.min, min);
      extent.max = Math.max(extent.max, length(sub(p.center, pivot)) + length(half));
      extents.set(c.body, extent);
      continue;
    }
    // Box uses the unrounded polygon centroid even when the border shifts
    // the physical center of mass. Keep both transforms in the same frame.
    let center = p.center;
    if (c.shape.type === 'roundedPolygon') {
      const vertices = c.shape.vertices.map((v) => Array.from(v));
      const { centroid } = massProperties({ type: 'polygon', vertices }, 1);
      center = pointToWorld(p.pose!, [centroid[0]!, centroid[1]!, 0]);
    }
    let min = points.length <= 2 ? p.radius : Infinity;
    let prev = points.at(-1)!;
    for (const point of points) {
      extent.max = Math.max(extent.max, length(sub(point, pivot)) + p.radius);
      if (points.length > 2) {
        const edge = sub(point, prev);
        const distance = length(cross(edge, sub(point, center))) / length(edge);
        min = Math.min(min, distance + p.radius);
      }
      prev = point;
    }
    parts?.set(h, { center, min });
    extent.min = Math.min(extent.min, min);
    extents.set(c.body, extent);
  }
  return extents;
}

/** Select sweeps from planar body extents and safety factors. */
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
