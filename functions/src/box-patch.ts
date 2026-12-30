/** Box3D mixes one material for a native mesh contact. PhysJS stores a
 * separate collider for each triangle, so collect the admitted pieces here. */
import {
  convexHull3D,
  quaternionConjugate,
  quaternionMultiply,
  quaternionRotate,
} from '@danielsimonjr/mathts-functions';
import {
  SOLVER_DEFAULTS,
  type CachedImpulse,
  type ColliderHandle,
  type ContactManifold,
  type ContactPoint,
  type ConvexPolyhedronShape,
  type World,
} from '@danielsimonjr/physjs-core';
import { getContactRecycleDistance } from './collision/recycle';
import { getBodyType } from './world/bodies';
import { clip } from './collision/narrowphase';
import {
  bodyPose,
  colliderPose,
  directionToWorld,
  directionToLocal,
  pointToWorld,
} from './collision/pose';
import { add, cross, dot, length, scale, sub, unit, type Vec } from './collision/vector';
import {
  pairKey,
  deferRollingResistance,
  retainedMeshPatch,
  material as contactCoefficient,
  tangents,
  type ContactMaterial,
} from './dynamics/solver';
import type { BoxShapeFilter } from './box-filters';
import type { BoxSurface } from './box-material';

/** Native mesh separation includes a fixed 5 mm surface offset. */
export const meshRestOffset = 0.005;

interface Face {
  contact: ContactManifold;
  mesh: ColliderHandle;
  sign: 1 | -1;
  friction: number;
  restitution: number;
  belt: Vec;
}

interface Point {
  point: ContactPoint;
  vertex: boolean;
  recycled?: CachedImpulse;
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
  sign: 1 | -1;
  normal: Vec;
  winding: Vec;
  origin: Vec;
  basis: [number[], number[]];
  points: Point[];
}

interface HullFace {
  normal: Vec;
  polygon: Vec[];
}

// Imported hulls retain their vertex order but have no half-edge table.
// Reconstruct the face winding once per immutable hull, starting at the
// first recorded corner on each plane to break diagonal ties consistently.
const hullFaces = new WeakMap<ConvexPolyhedronShape, { faces: HullFace[]; corners: Vec[] }>();
function incidentFace(hull: ConvexPolyhedronShape, direction: Vec) {
  let geometry = hullFaces.get(hull);
  if (!geometry) {
    const vertices = hull.vertices.map((v) => Array.from(v));
    const triangles = convexHull3D(vertices);
    const corners = [...new Set(triangles.flat())].sort((i, j) => i - j).map((i) => vertices[i]!);
    const faces: HullFace[] = [];
    for (const [i, j, k] of triangles) {
      const a = vertices[i]!;
      const normal = unit(cross(sub(vertices[j]!, a), sub(vertices[k]!, a)));
      if (!normal || faces.some((p) => dot(normal, p.normal) > 1 - 1e-12)) continue;
      const polygon = corners.filter((p) => Math.abs(dot(normal, sub(p, a))) < 1e-9);
      if (polygon.length < 3) continue;
      const center = scale(polygon.reduce(add), 1 / polygon.length);
      const u = sub(polygon[0]!, center);
      const v = cross(normal, u);
      const angle = (p: Vec) => {
        const offset = sub(p, center);
        const theta = Math.atan2(dot(offset, v), dot(offset, u));
        return theta < -1e-9 ? theta + 2 * Math.PI : theta;
      };
      polygon.sort((a, b) => angle(a) - angle(b));
      faces.push({ normal, polygon });
    }
    geometry = { faces, corners };
    hullFaces.set(hull, geometry);
  }
  // A nearly parallel but distant facet must not introduce a new contact.
  const support = geometry.corners.reduce((a, b) =>
    dot(b, direction) > dot(a, direction) ? b : a
  );
  let best = 0.996;
  let incident: HullFace | undefined;
  for (const candidate of geometry.faces) {
    const alignment = dot(candidate.normal, direction);
    if (alignment > best && candidate.polygon.includes(support)) {
      incident = candidate;
      best = alignment;
    }
  }
  return incident;
}

/** A small tilt turns an exact support face into a point or edge. Recover
 * the near-parallel face before truncation and clip it against the admitted
 * triangle. Edge and back-face contacts retain the original witnesses. */
function incidentPoints(
  world: World,
  face: Face,
  normal: Vec,
  winding: Vec,
  triangle: Vec[],
  vertices: Set<ContactPoint>
) {
  const { colliderA, colliderB, points } = face.contact;
  const solid = world.colliders.byHandle.get(face.sign === 1 ? colliderB : colliderA)!;
  if (solid.shape.type !== 'convexPolyhedron' || dot(normal, winding) < 0.996) return points;
  const pose = colliderPose(world, solid);
  const incident = incidentFace(solid.shape, directionToLocal(pose, scale(winding, -1)));
  if (!incident) return points;
  let polygon = incident.polygon.map((p) => pointToWorld(pose, p));
  const corners = new Set(polygon);
  for (let i = 0; i < 3 && polygon.length; i++) {
    const a = triangle[i]!;
    const inward = cross(winding, sub(triangle[(i + 1) % 3]!, a));
    polygon = clip(polygon, a, inward);
  }
  const margin = world.solver.options?.contactMargin ?? SOLVER_DEFAULTS.contactMargin;
  const candidates: ContactPoint[] = [];
  for (const q of polygon) {
    const depth = dot(winding, sub(triangle[0]!, q));
    if (depth < -margin) continue;
    const point: ContactPoint = { position: [q[0]!, q[1]!, q[2]!], depth };
    candidates.push(point);
    if (corners.has(q)) vertices.add(point);
  }
  return candidates.length ? candidates : points;
}

/**
 * Transport an entire Box3D footprint while the solid moves less than the
 * world recycling distance, measured from the last fresh clip. Keep the
 * original moment arms for the solver and rotate them only to measure the
 * current separation. This is local to tuned replay of a static mesh.
 */
function recycle(world: World, faces: Face[]) {
  const distance = getContactRecycleDistance(world);
  if (!(distance > 0) || world.solver.options?.warmStart === false) return;
  const { contact, sign } = faces[0]!;
  const mesh = sign === 1 ? contact.bodyA : contact.bodyB;
  const body = sign === 1 ? contact.bodyB : contact.bodyA;
  if (
    world.solver.freshContacts?.has(mesh) ||
    world.solver.freshContacts?.has(body) ||
    getBodyType(world, mesh) !== 'static'
  )
    return;
  const solid = world.colliders.byHandle.get(sign === 1 ? contact.colliderB : contact.colliderA)!;
  if (solid.shape.type !== 'convexPolyhedron') return;
  // Require all points from one footprint. A missing owner (for example
  // after filtering one triangle) must force a new geometric clip.
  const cached: { entry: CachedImpulse; face: Face }[] = [];
  for (const face of faces) {
    for (const entry of world.solver.cache.get(pairKey(face.contact)) ?? []) {
      if (!entry.meshAnchor || cached.length === 4) return;
      cached.push({ entry, face });
    }
  }
  const first = cached[0]?.entry;
  if (!first?.meshAnchor || !first.direction || first.meshAnchor.count !== cached.length) return;
  const direction = first.direction;
  if (faces.some((f) => f.sign !== sign || dot(f.contact.normal, direction) < 0.996)) return;
  const floor = bodyPose(world, mesh);
  const pose = bodyPose(world, body);
  const { rotationA, rotationB } = first.meshAnchor;
  const fixed = sign === 1 ? rotationA : rotationB;
  const reference = sign === 1 ? rotationB : rotationA;
  // A fixed normal is valid for up to ten degrees of relative rotation.
  if (
    Math.abs(dot(floor.rotation, fixed)) < 1 - 1e-12 ||
    dot(pose.rotation, reference) ** 2 <= 0.99240388
  )
    return;
  const relative = quaternionMultiply(quaternionConjugate([...reference]), [...pose.rotation]);
  // Bound all corner arcs by componentwise extent times 2 sin(angle/2).
  const extent = [0, 0, 0];
  for (const vertex of solid.shape.vertices) {
    const local = solid.rotation
      ? quaternionRotate([...solid.rotation], Array.from(vertex))
      : vertex;
    for (let k = 0; k < 3; k++)
      extent[k] = Math.max(extent[k]!, Math.abs(local[k]! + (solid.offset?.[k] ?? 0)));
  }
  const arc =
    2 *
    length(
      extent.map((_, i) => {
        const j = (i + 1) % 3,
          k = (i + 2) % 3;
        return Math.abs(relative[1 + j]!) * extent[k]! + Math.abs(relative[1 + k]!) * extent[j]!;
      })
    );
  if (arc >= distance) return;
  const points: Point[] = [];
  for (const { face, entry } of cached) {
    const base = entry.meshAnchor;
    if (
      !base ||
      base.count !== cached.length ||
      !entry.localA ||
      !entry.localB ||
      !entry.direction ||
      dot(entry.direction, direction) < 0.999999 ||
      !Number.isInteger(base.index) ||
      !Number.isFinite(base.depth) ||
      base.index < 0 ||
      base.index >= cached.length ||
      points[base.index]
    )
      return;
    const localSolid = sign === 1 ? entry.localB : entry.localA;
    const localFloor = sign === 1 ? entry.localA : entry.localB;
    const arm = quaternionRotate([...reference], [...localSolid]);
    const anchor = pointToWorld(floor, localFloor);
    const position = add(pose.position, arm);
    if (length(sub(anchor, position)) + arc >= distance) return;
    const displacement = sub(pointToWorld(pose, localSolid), anchor);
    const depth = base.depth - sign * dot(displacement, direction);
    const point: ContactPoint = { position: [position[0]!, position[1]!, position[2]!], depth };
    points[base.index] = { point, face, vertex: false, x: 0, y: 0, depth, recycled: entry };
  }
  const normal: ContactManifold['normal'] = [direction[0]!, direction[1]!, direction[2]!];
  return [{ normal, points }];
}

function samples(world: World, faces: Face[], order: boolean) {
  if (order) {
    const previous = recycle(world, faces);
    if (previous) return previous;
  }
  const clusters: Cluster[] = [];
  const vertices = new Set<ContactPoint>();
  for (const face of faces) {
    const collider = world.colliders.byHandle.get(face.mesh)!;
    if (collider.shape.type !== 'triangle') continue;
    const [a, b, c] = collider.shape.vertices.map((v) => Array.from(v));
    const local = unit(cross(sub(b!, a!), sub(c!, a!)))!;
    const pose = colliderPose(world, collider);
    const winding = directionToWorld(pose, local);
    const source = scale(face.contact.normal, face.sign);
    const candidates = order
      ? incidentPoints(
          world,
          face,
          source,
          winding,
          [a!, b!, c!].map((p) => pointToWorld(pose, p)),
          vertices
        )
      : face.contact.points;
    const normal = candidates === face.contact.points ? source : winding;
    let cluster = clusters.find(
      (g) =>
        g.sign === face.sign && dot(g.normal, normal) > 0.996 && dot(g.winding, winding) > 0.996
    );
    if (!cluster) {
      cluster = {
        sign: face.sign,
        normal,
        winding,
        origin: face.contact.points[0]!.position,
        basis: tangents(winding),
        points: [],
      };
      clusters.push(cluster);
    }
    const [u, v] = cluster.basis;
    for (const point of candidates) {
      const { position, depth } = point;
      const delta = sub(position, cluster.origin);
      cluster.points.push({
        point,
        vertex: vertices.has(point),
        face,
        x: dot(delta, u),
        y: dot(delta, v),
        depth,
      });
    }
  }
  return clusters.map((g) => {
    const n = scale(g.normal, g.sign);
    const normal: ContactManifold['normal'] = [n[0]!, n[1]!, n[2]!];
    return { normal, points: footprint(g.points) };
  });
}

// Keep a per-triangle subset for reports and the warm-start cache, and a
// separately ordered list for the four-point manifold solve. The original
// narrowphase manifolds remain untouched for observations and callbacks.
function retain(
  group: Face[],
  clusters: ReturnType<typeof samples>,
  overrides: Map<ContactManifold, ContactMaterial>
) {
  for (const { contact } of group) overrides.get(contact)![retainedMeshPatch] = false;
  for (const { normal, points } of clusters) {
    const original = points[0]!.face.contact;
    const sources = new Map<Face, ContactManifold>();
    for (const { face } of points) {
      if (!sources.has(face))
        sources.set(face, {
          ...face.contact,
          normal,
          points: points
            .filter((p) => p.face === face)
            .map((p) => p.point)
            .sort((a, b) => b.depth - a.depth),
        });
    }
    overrides.get(original)![retainedMeshPatch] = {
      ...(points[0]!.recycled && { recycled: points.map((p) => p.recycled!) }),
      vertexFrames: points.map(({ vertex, face }) =>
        vertex ? (face.sign === 1 ? 'localB' : 'localA') : undefined
      ),
      contact: { ...original, normal, points: points.map((p) => p.point) },
      sources: points.map((p) => sources.get(p.face)!),
      restOffset: meshRestOffset,
    };
  }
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
    overrides: Map<ContactManifold, ContactMaterial>,
    solve = true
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
      const uniform = group.length < 2 || group.every((face) => sameMaterial(face, group[0]!));
      if (uniform && !solve) continue;
      const clusters = samples(world, group, solve);
      if (solve) retain(group, clusters, overrides);
      if (uniform) continue;
      const points = clusters.flatMap((group) => group.points);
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
