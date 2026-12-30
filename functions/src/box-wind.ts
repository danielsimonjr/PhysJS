/** Replay Box wind loading in SI units at a body's current pose. */
import { convexHull3D } from '@danielsimonjr/mathts-functions';
import type { ColliderRecord, World } from '@danielsimonjr/physjs-core';
import type { Payload } from './box-recording';
import { colliderProxy } from './collision/contacts';
import { pointToWorld } from './collision/pose';
import { add, cross, dot, length, neg, scale, sub, unit } from './collision/vector';
import { applyForceAtPoint, velocityAtPoint } from './dynamics/actions';
import { isSleeping, wakeBody } from './dynamics/sleep';
import { getBodyType, isBodyEnabled } from './world/bodies';

/** Apply the recorded wind load to the body of a collider. */
export function applyBoxWind(world: World, c: ColliderRecord, r: Payload) {
  const { body, shape } = c;
  const wind = r.vec(),
    drag = r.number(),
    lift = r.number(),
    limit = world.dims === 3 ? r.number() : Infinity,
    wake = r.flag();
  if (world.dims === 2) wind.push(0);
  if (limit < 0) throw new RangeError('invalid wind speed cap');
  if (
    !isBodyEnabled(world, body) ||
    getBodyType(world, body) !== 'dynamic' ||
    (!wake && isSleeping(world, body))
  )
    return;
  if (
    ![
      'circle',
      'sphere',
      'capsule2d',
      'capsule',
      'polygon',
      'roundedPolygon',
      'convexPolyhedron',
    ].includes(shape.type)
  )
    return;
  if (wake) wakeBody(world, body);
  const p = colliderProxy(world, c);
  function flow(point: readonly number[]) {
    const v = velocityAtPoint(world, body, point.slice(0, world.dims));
    if (world.dims === 2) v.push(0);
    const relative = sub(wind, scale(v, drag));
    const speed = length(relative);
    return {
      direction: speed ? scale(relative, 1 / speed) : [0, 0, 0],
      pressure: 0.5 * 1.225 * Math.min(speed, limit) ** 2,
    };
  }
  function load(
    { direction, pressure }: ReturnType<typeof flow>,
    normal: number[],
    area: number,
    point: number[]
  ) {
    if (area <= 0 || !pressure) return;
    const sideways = sub(scale(direction, dot(normal, direction)), normal);
    const force = scale(add(direction, scale(sideways, lift)), pressure * area);
    applyForceAtPoint(world, body, force.slice(0, world.dims), point.slice(0, world.dims));
  }
  if (shape.type === 'convexPolyhedron') {
    // The hull's surface moves at the velocity of each triangle's centroid.
    const points = shape.vertices.map((v) => Array.from(v));
    for (const [i, j, k] of convexHull3D(points)) {
      const [a, b, c] = [i, j, k].map((index) => pointToWorld(p.pose!, points[index]!)) as [
        number[],
        number[],
        number[],
      ];
      const center = scale(add(add(a, b), c), 1 / 3);
      const face = cross(sub(b, a), sub(c, a));
      const area = length(face) / 2;
      if (!area) continue;
      const normal = scale(face, (dot(face, sub(center, p.center)) < 0 ? -1 : 1) / (2 * area));
      const wind = flow(center);
      const incidence = -dot(normal, wind.direction);
      if (incidence > 2 ** -23) load(wind, normal, area * incidence, center);
    }
    return;
  }
  const air = flow(p.center);
  const u = air.direction;
  if (p.ends) {
    const radius = p.radius,
      axis = sub(p.ends[1], p.ends[0]);
    const e = unit(axis);
    const width = length(cross(axis, u));
    const area = world.dims === 2 ? 2 * radius + width : Math.PI * radius ** 2 + 2 * radius * width;
    let normal = [0, 0, 0];
    if (e) {
      if (world.dims === 2) {
        normal = [-e[1]!, e[0]!, 0];
        if (dot(normal, u) > 0) normal = neg(normal);
      } else normal = sub(scale(e, dot(e, u)), u);
    }
    load(air, normal, area, add(p.center, scale(normal, radius)));
  } else if (p.planar) {
    // Polygon rounding is deliberately excluded by the native wind law.
    let prev = p.planar.at(-1)!;
    for (const next of p.planar) {
      const edge = sub(next, prev);
      const normal = unit([edge[1]!, -edge[0]!, 0]);
      if (normal) load(air, normal, cross(edge, u)[2]!, scale(add(prev, next), 0.5));
      prev = next;
    }
  }
}
