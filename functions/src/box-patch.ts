/** Box3D mixes one material for a native mesh contact. PhysJS stores a
 * separate collider for each triangle, so collect the admitted pieces here. */
import type { ColliderHandle, ContactManifold, World } from '@danielsimonjr/physjs-core';
import { colliderPose, directionToWorld } from './collision/pose';
import { cross, dot, scale, sub, unit, type Vec } from './collision/vector';
import {
  deferRollingResistance,
  material as contactCoefficient,
  tangents,
  type ContactMaterial,
} from './dynamics/solver';
import type { BoxShapeFilter } from './box-filters';
import type { BoxSurface } from './box-material';

interface Face {
  contact: ContactManifold;
  mesh: ColliderHandle;
  sign: 1 | -1;
  friction: number;
  restitution: number;
  belt: Vec;
}

interface Point {
  face: Face;
  x: number;
  y: number;
  depth: number;
}

const areaTolerance = 0.00125 ** 2;
function better(score: number, depth: number, best: number, deepest: number) {
  return (
    score > best + areaTolerance ||
    (Math.abs(score - best) <= areaTolerance && depth > deepest + 0.005)
  );
}

function area(a: Point, b: Point, c: Point) {
  return (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
}

/** Sample the extremal footprint. Keep each sample's source material even
 * when several triangles contribute a point on a shared edge. */
function footprint(points: Point[]) {
  if (points.length < 2) return points;
  let first = 0,
    last = 1;
  let span = -Infinity,
    depth = -Infinity;
  // For very dense meshes bound the diameter search with two linear scans.
  const dense = points.length > 256;
  for (let i = 0; i < (dense ? 2 : points.length - 1); i++) {
    const start = dense ? (i === 0 ? 0 : last) : i;
    const a = points[start]!;
    for (let j = dense ? 0 : i + 1; j < points.length; j++) {
      if (start === j) continue;
      const b = points[j]!;
      const distance = (a.x - b.x) ** 2 + (a.y - b.y) ** 2;
      if (better(distance, a.depth + b.depth, span, depth)) {
        first = start;
        last = j;
        span = distance;
        depth = a.depth + b.depth;
      }
    }
  }
  if (span < areaTolerance) return [points.reduce((a, b) => (a.depth >= b.depth ? a : b))];
  const a = points[first]!,
    b = points[last]!;
  // Remove by swapping with the tail. The resulting iteration order decides
  // exact ties (notably collinear seam samples under a horizontal capsule).
  const rest = points;
  function take(index: number) {
    const point = rest[index]!;
    rest[index] = rest[rest.length - 1]!;
    rest.pop();
    return point;
  }
  take(Math.max(first, last));
  take(Math.min(first, last));
  if (!rest.length) return [a, b];
  function select(score: (point: Point) => number) {
    let index = -1,
      best = 0,
      deepest = -Infinity;
    for (const [i, p] of rest.entries()) {
      const s = score(p);
      if (better(s, p.depth, best, deepest)) {
        index = i;
        best = s;
        deepest = p.depth;
      }
    }
    return index < 0 ? undefined : take(index);
  }
  const c = select((p) => Math.abs(area(a, b, p)));
  if (!c) return [a, b];
  const sign = area(a, b, c) < 0 ? 1 : -1;
  const d = select((p) =>
    Math.max(sign * area(a, b, p), sign * area(b, c, p), sign * area(c, a, p))
  );
  return d ? [a, b, c, d] : [a, b, c];
}

interface Cluster {
  normal: Vec;
  winding: Vec;
  origin: Vec;
  basis: [number[], number[]];
  points: Point[];
}

function samples(world: World, faces: Face[]) {
  const clusters: Cluster[] = [];
  for (const face of faces) {
    const collider = world.colliders.byHandle.get(face.mesh)!;
    if (collider.shape.type !== 'triangle') continue;
    const [a, b, c] = collider.shape.vertices.map((v) => Array.from(v));
    const local = unit(cross(sub(b!, a!), sub(c!, a!)))!;
    const winding = directionToWorld(colliderPose(world, collider), local);
    const normal = scale(face.contact.normal, face.sign);
    let cluster = clusters.find(
      (g) => dot(g.normal, normal) > 0.996 && dot(g.winding, winding) > 0.996
    );
    if (!cluster) {
      cluster = {
        normal,
        winding,
        origin: face.contact.points[0]!.position,
        basis: tangents(winding),
        points: [],
      };
      clusters.push(cluster);
    }
    const [u, v] = cluster.basis;
    for (const { position, depth } of face.contact.points) {
      const delta = sub(position, cluster.origin);
      cluster.points.push({ face, x: dot(delta, u), y: dot(delta, v), depth });
    }
  }
  return clusters.flatMap((g) => footprint(g.points));
}

const stationary = [0, 0, 0];

// Use a running mean so large coefficients cannot overflow the sum, and
// scale before adding opposite-sign velocities near the limits of a double.
function mean(previous: number, value: number, count: number) {
  const delta = value - previous;
  return Number.isFinite(delta)
    ? previous + delta / count
    : previous * (1 - 1 / count) + value / count;
}

function sameMaterial(a: Face, b: Face) {
  return (
    a.friction === b.friction &&
    a.restitution === b.restitution &&
    a.belt.every((x, i) => x * a.sign === b.belt[i]! * b.sign)
  );
}

/** Apply the per-point means after filtering and validating any host mixers.
 * Only native triangle contacts participate. Manifolds stay separate for
 * warm starts, per-collider events and inspection. */
export function boxPatchMixer(
  bindings: ReadonlyMap<ColliderHandle, BoxShapeFilter>,
  surfaces: ReadonlyMap<ColliderHandle, BoxSurface>
) {
  return (
    world: World,
    contacts: readonly ContactManifold[],
    overrides: Map<ContactManifold, ContactMaterial>
  ) => {
    const patches = new Map<string, Face[]>();
    for (const contact of contacts) {
      const { colliderA: a, colliderB: b } = contact;
      const left = world.colliders.byHandle.get(a)!,
        right = world.colliders.byHandle.get(b)!;
      const sign = left.shape.type === 'triangle' ? 1 : -1;
      if ((left.shape.type === 'triangle') === (right.shape.type === 'triangle')) continue;
      const mesh = sign === 1 ? a : b;
      const solid = sign === 1 ? right : left;
      const binding = bindings.get(mesh);
      const child = surfaces.get(mesh)?.compoundChild;
      if (!binding?.shapeId || (binding.compound && !child)) continue;
      const key = binding.shapeId + ':' + (child?.ordinal ?? 0) + ':' + (sign === 1 ? b : a);
      const material = overrides.get(contact) ?? {};
      // Only the opposing solid contributes rolling resistance. Mesh contacts
      // use a hull's full inscribed radius, four times the convex pair scale.
      const hull = solid.shape.type === 'convexPolyhedron' || solid.shape.type === 'box';
      material.rollingResistance = Math.min(
        Number.MAX_VALUE,
        (solid.rollingResistance ?? 0) * (hull ? 4 : 1)
      );
      if (material.rollingResistance) material[deferRollingResistance] = true;
      overrides.set(contact, material);
      const group = patches.get(key) ?? [];
      group.push({
        contact,
        sign,
        mesh,
        friction: contactCoefficient(world, contact, 'friction', material),
        restitution: contactCoefficient(world, contact, 'restitution', material),
        belt: material.relativeSurfaceVelocity ?? stationary,
      });
      patches.set(key, group);
    }
    for (const group of patches.values()) {
      if (group.length < 2 || group.every((face) => sameMaterial(face, group[0]!))) continue;
      const points = samples(world, group);
      let friction = 0,
        restitution = 0;
      const belt = [0, 0, 0];
      for (const [index, { face }] of points.entries()) {
        const count = index + 1;
        friction = mean(friction, face.friction, count);
        restitution = mean(restitution, face.restitution, count);
        for (let i = 0; i < 3; i++) belt[i] = mean(belt[i]!, face.sign * face.belt[i]!, count);
      }
      for (const { contact, sign } of group) {
        const material = overrides.get(contact)!;
        material.friction = friction;
        material.restitution = restitution;
        overrides.set(contact, { ...material, relativeSurfaceVelocity: scale(belt, sign) });
      }
    }
  };
}
