/** Directed frame-end tests for recorded Box sensors. The physics overlap
 * cache continues to use ordinary full geometry and double precision. */
import { quaternionMultiply } from '@danielsimonjr/mathts-functions';
import type { BodyHandle, ColliderHandle, ColliderRecord, World } from '@danielsimonjr/physjs-core';
import type { BoxShapeFilter } from './box-filters';
import { getBoxBodyPose, type BoxBodyFrame } from './box-mass';
import type { BoxSurface } from './box-material';
import { aabbOverlap, contactAabb } from './collision/broadphase';
import { colliderProxy } from './collision/contacts';
import { proximity } from './collision/narrowphase';
import { planarCores } from './collision/planar';
import {
  bodyPose,
  colliderPose,
  composeColliderPose,
  directionToLocal,
  directionToWorld,
  makePose,
  type Pose,
} from './collision/pose';
import { shapeProxy, type Proxy } from './collision/proxy';
import { BOX_LINEAR_SLOP } from './collision/sweep-target';
import { AXES, add, cross, dot, neg, scale, sub, type Vec } from './collision/vector';

export interface SensorGeometry {
  readonly frames: ReadonlyMap<BodyHandle, BoxBodyFrame>;
  readonly filters: ReadonlyMap<ColliderHandle, BoxShapeFilter>;
  readonly surfaces: ReadonlyMap<ColliderHandle, BoxSurface>;
}

const f = Math.fround;
const origin = makePose([0, 0, 0], [1, 0, 0, 0]);

// Rebuild the distance proxy in the authored local frame, including an
// off-centre mass or a capsule baked into the collider pose at import.
function planar(world: World, c: ColliderRecord, frames: SensorGeometry['frames']) {
  const frame = frames.get(c.body);
  const pose = frame ? makePose(frame.center, frame.rotation) : origin;
  const proxy = shapeProxy(c.shape, composeColliderPose(pose, c));
  if (!proxy.planar) return;
  const { position, rotation } = getBoxBodyPose(world, c.body, frames);
  return {
    position,
    c: f(Math.cos(rotation[0]!)),
    s: f(Math.sin(rotation[0]!)),
    points: proxy.planar.map((v) => v.map(f)),
    radius: f(proxy.radius),
  };
}

// The two independently rounded witness points can be farther apart
// than a projection of their difference. Reconstruct them from the
// terminal simplex in floats, including the strict sensor boundary.
const project = (c: number, s: number, x: number, y: number) => f(f(c * x) + f(s * y));
const dot2 = (a: Vec, b: Vec) => project(a[0]!, a[1]!, b[0]!, b[1]!);
const perp = (a: Vec, b: Vec) => project(a[0]!, -a[1]!, b[1]!, b[0]!);
const delta = (a: Vec, b: Vec) => [f(a[0]! - b[0]!), f(a[1]! - b[1]!)];
const vertex = (a: Vec, b: Vec) => ({ a, b, p: delta(a, b) });

function distance2D(a: number[][], b: number[][]) {
  let simplex = [vertex(a[0]!, b[0]!)];
  const support = (points: Vec[], d: Vec) =>
    points.reduce((v, w) => (dot2(w, d) > dot2(v, d) ? w : v));
  for (let step = 0; step < 20; step++) {
    // A triangle contains zero if all directed edges see it on one side.
    if (simplex.length === 3) {
      const side = simplex.map((v, i) => perp(v.p, simplex[(i + 1) % 3]!.p));
      if ((side.every((x) => x >= 0) || side.every((x) => x <= 0)) && side.some((x) => x !== 0))
        return 0;
    }
    const point = simplex.reduce((v, w) => (dot2(w.p, w.p) < dot2(v.p, v.p) ? w : v));
    let nearest = [point],
      d = point.p.map((x) => -x),
      best = dot2(d, d),
      gap = best;
    // Check each open edge. An endpoint is already covered by the
    // nearest vertex, so a zero-length edge never contributes.
    for (let i = 0; i < simplex.length; i++)
      for (let j = i + 1; j < simplex.length; j++) {
        const u = simplex[i]!,
          v = simplex[j]!,
          edge = delta(v.p, u.p);
        const atU = dot2(v.p, edge),
          atV = -dot2(u.p, edge);
        if (atU <= 0 || atV <= 0) continue;
        const area = perp(u.p, edge);
        const distance = (area * area) / dot2(edge, edge);
        if (distance >= best) continue;
        best = distance;
        nearest = [u, v];
        d = [-Math.sign(area) * edge[1]!, Math.sign(area) * edge[0]!];
        const inv = f(1 / f(atU + atV)),
          s = f(atU * inv),
          t = f(atV * inv);
        const blend = (l: Vec, r: Vec) => [
          project(s, t, l[0]!, r[0]!),
          project(s, t, l[1]!, r[1]!),
        ];
        const diff = delta(blend(u.a, v.a), blend(u.b, v.b));
        gap = dot2(diff, diff);
      }
    if (!best) return 0;
    const next = vertex(
      support(a, d),
      support(
        b,
        d.map((x) => -x)
      )
    );
    if (simplex.some((v) => v.a === next.a && v.b === next.b)) return f(Math.sqrt(gap));
    simplex = [...nearest, next];
  }
  // Degenerate support ties can cycle. The full convex edge merge
  // returns a stable separation for these exceptional inputs.
  return planarCores(a, b).gap;
}

// Box2D subtracts body positions before rounding the relative transform
// to float. Tiny gaps depend on that rounding before the distance test.
function planarGap(
  world: World,
  a: ColliderRecord,
  b: ColliderRecord,
  frames: SensorGeometry['frames']
) {
  const left = planar(world, a, frames),
    right = planar(world, b, frames);
  if (!left || !right) return;
  const dx = f(right.position[0]! - left.position[0]!);
  const dy = f(right.position[1]! - left.position[1]!);
  const x = project(left.c, left.s, dx, dy);
  const y = project(-left.s, left.c, dx, dy);
  const c = project(left.c, left.s, right.c, right.s);
  const s = project(-left.s, left.c, right.c, right.s);
  const points = right.points.map((v) => [
    f(x + project(c, -s, v[0]!, v[1]!)),
    f(y + project(s, c, v[0]!, v[1]!)),
    0,
  ]);
  const gap = distance2D(left.points, points);
  return f(f(f(gap) - left.radius) - right.radius);
}

// The native query buffer holds 64 points. This limit belongs to the
// visitor only. Neither the sensor itself nor the full collider is trimmed.
function visitorProxy(world: World, visitor: ColliderRecord) {
  const shape = visitor.shape;
  if (shape.type === 'convexPolyhedron' && shape.vertices.length > 64) {
    return shapeProxy(
      { type: shape.type, vertices: shape.vertices.slice(0, 64) },
      colliderPose(world, visitor)
    );
  }
  return colliderProxy(world, visitor);
}

// Project actual support points onto the query frame axes. Rotating an
// already world-aligned box would introduce artificial corner overlap.
function bounds(proxy: Proxy, frame: Pose) {
  const along = (d: Vec) => dot(sub(proxy.support(d), frame.position), d) + proxy.radius;
  const axes = AXES.map((axis) => directionToWorld(frame, axis));
  const hi = axes.map(along);
  const lo = axes.map((d) => -along(neg(d)));
  return { center: scale(add(hi, lo), 0.5), extent: scale(sub(hi, lo), 0.5) };
}
type Bounds = ReturnType<typeof bounds>;
const radius = (d: Vec, extent: Vec) => dot(d.map(Math.abs), extent);

// Compound trees store each child's tight local bound. Hull children
// transform the box of the original hull into the compound's frame.
function insideChild(a: Proxy, b: Proxy, parent: Pose, child?: Pose) {
  const visitor = bounds(b, parent);
  let { center, extent } = bounds(a, child ? childFrame(parent, child) : parent);
  if (child) {
    center = directionToWorld(child, center);
    extent = child.matrix.map((axis) => radius(axis, extent));
  }
  return sub(center, visitor.center).every(
    (x, i) => Math.abs(x) <= extent[i]! + visitor.extent[i]!
  );
}
function childFrame(parent: Pose, child: Pose) {
  return makePose(parent.position, quaternionMultiply([...parent.rotation], [...child.rotation]));
}

// A mesh or height-field leaf tests the unexpanded local visitor box
// against the triangle before applying overlap slop. The separating
// directions are the box axes, face normal and the nine edge cross axes.
function reachesFace(points: number[][], box: Bounds) {
  const p = points.map((v) => sub(v, box.center));
  const edges = p.map((v, i) => sub(p[(i + 1) % 3]!, v));
  function intersects(axis: Vec) {
    const r = radius(axis, box.extent);
    const projected = p.map((v) => dot(axis, v));
    return Math.min(...projected) <= r && Math.max(...projected) >= -r;
  }
  return (
    AXES.every(intersects) &&
    intersects(cross(edges[0]!, edges[1]!)) &&
    edges.every((e) => AXES.every((axis) => intersects(cross(e, axis))))
  );
}

export function boxSensorOverlap(
  world: World,
  bindings: SensorGeometry,
  sensor: ColliderHandle,
  a: ColliderRecord,
  b: ColliderRecord
) {
  const tolerance = world.dims === 2 ? 10 * 2 ** -23 : 0.1 * BOX_LINEAR_SLOP;
  if (world.dims === 2) {
    const gap = planarGap(world, a, b, bindings.frames);
    if (gap !== undefined) return gap < tolerance;
  }
  if (!aabbOverlap(contactAabb(world, a, tolerance), contactAabb(world, b))) return false;
  const src = colliderProxy(world, a);
  const visitor = visitorProxy(world, b);
  const rotation = bindings.surfaces.get(sensor)?.compoundChild?.rotation;
  const child = rotation && makePose([0, 0, 0], rotation);
  if (a.shape.type === 'triangle') {
    const frame = src.pose!;
    const points = a.shape.vertices.map((v) =>
      child ? directionToLocal(child, Array.from(v)) : Array.from(v)
    );
    if (!reachesFace(points, bounds(visitor, child ? childFrame(frame, child) : frame)))
      return false;
  } else if (bindings.filters.get(sensor)?.compound) {
    if (!insideChild(src, visitor, bodyPose(world, a.body), child)) return false;
  }
  return proximity(src, visitor).separation < tolerance;
}
