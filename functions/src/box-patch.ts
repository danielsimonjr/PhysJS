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
  VALUE_RULES,
  type BodyHandle,
  type BoxShape,
  type CachedImpulse,
  type ColliderRecord,
  type ColliderHandle,
  type ContactManifold,
  type ContactPoint,
  type ConvexPolyhedronShape,
  type RoundedBoxShape,
  type RoundedConvexPolyhedronShape,
  type World,
} from '@danielsimonjr/physjs-core';
import { checkedContactMaterial, type BoxSeparation } from './box-recycle';
import { orderedContacts } from './box-contact-events';
import { activeFaces } from './box-mesh-edges';
import { getContactRecycleDistance } from './collision/recycle';
import { getBodyType } from './world/bodies';
import { clip } from './collision/narrowphase';
import {
  bodyPose,
  colliderPose,
  directionToWorld,
  directionToLocal,
  pointToWorld,
  pointToLocal,
} from './collision/pose';
import { add, cross, dot, length, scale, sub, unit, type Vec } from './collision/vector';
import {
  pairKey,
  allocatedContacts,
  conveyor,
  deferRollingResistance,
  retainedContactAnchor,
  retainedContactPatch,
  mixContactPatches,
  type StepHooks,
  material as contactCoefficient,
  tangents,
  type ContactMaterial,
} from './dynamics/solver';
import { ordered, spatial, validateSpatial } from './dynamics/box-settings';
import { admitSpatial } from './dynamics/box-spatial';
import { validateResponse } from './dynamics/contact-response';
import type { BoxShapeFilter } from './box-filters';
import type { BoxSurface, BoxMixCallback } from './box-material';

/** Native mesh separation includes a fixed 5 mm surface offset. */
export const meshRestOffset = 0.005;

export interface Face {
  contact: ContactManifold;
  mesh: ColliderHandle;
  sign: 1 | -1;
  friction: number;
  restitution: number;
  belt: Vec;
  localBelt?: Vec;
}

interface Sample {
  x: number;
  y: number;
  depth: number;
}

interface Point extends Sample {
  point: ContactPoint;
  vertex: boolean;
  recycled?: CachedImpulse;

  face: Face;
}

const areaTolerance = 0.00125 ** 2;
function better(score: number, depth: number, best: number, deepest: number) {
  return (
    score > best + areaTolerance ||
    (Math.abs(score - best) <= areaTolerance && depth > deepest + 0.005)
  );
}

function area(a: Sample, b: Sample, c: Sample) {
  return (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
}

/** Sample the extremal footprint. Keep each sample's source material even
 * when several triangles contribute a point on a shared edge. */
function footprint<T extends Sample>(points: T[]) {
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
  function select(score: (point: T) => number) {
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

type Hull = ConvexPolyhedronShape | BoxShape | RoundedConvexPolyhedronShape | RoundedBoxShape;
function isHull(s: ColliderRecord['shape']): s is Hull {
  return (
    s.type === 'convexPolyhedron' ||
    s.type === 'box' ||
    s.type === 'roundedConvexPolyhedron' ||
    s.type === 'roundedBox'
  );
}

function hullRadius(s: Hull): number {
  return s.type === 'roundedBox' || s.type === 'roundedConvexPolyhedron' ? s.borderRadius : 0;
}

function hullVertices(s: Hull) {
  if (s.type === 'convexPolyhedron' || s.type === 'roundedConvexPolyhedron')
    return s.vertices.map((p) => Array.from(p));
  const [x, y, z] = [s.halfExtents[0]!, s.halfExtents[1]!, s.halfExtents[2]!];
  return [z, -z].flatMap((h) => [
    [x, y, h],
    [-x, y, h],
    [-x, -y, h],
    [x, -y, h],
  ]);
}

interface HullFace {
  normal: Vec;
  polygon: Vec[];
}

// Imported hulls retain their vertex order but have no half-edge table.
// Reconstruct the face winding once per immutable hull, starting at the
// first recorded corner on each plane to break diagonal ties consistently.
const hullFaces = new WeakMap<Hull, { faces: HullFace[]; corners: Vec[] }>();
function geometryOf(hull: Hull) {
  let geometry = hullFaces.get(hull);
  if (!geometry) {
    const vertices = hullVertices(hull);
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
  return geometry;
}

function incidentFace(hull: Hull, direction: Vec, minimum = 0.996) {
  const geometry = geometryOf(hull);
  // A nearly parallel but distant facet must not introduce a new contact.
  const support = geometry.corners.reduce((a, b) =>
    dot(b, direction) > dot(a, direction) ? b : a
  );
  let best = minimum;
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
  vertices: Set<ContactPoint>,
  live: boolean
) {
  const { colliderA, colliderB, points } = face.contact;
  const solid = world.colliders.byHandle.get(face.sign === 1 ? colliderB : colliderA)!;
  const alignment = dot(normal, winding);
  const pose = colliderPose(world, solid);
  const skin =
    (solid.contactSkin ?? 0) + (world.colliders.byHandle.get(face.mesh)!.contactSkin ?? 0);
  const margin = world.solver.options?.contactMargin ?? SOLVER_DEFAULTS.contactMargin;
  if (live && solid.shape.type === 'capsule' && alignment > 0.2) {
    const { halfHeight, radius } = solid.shape;
    let ends = [-halfHeight, halfHeight].map((y) => pointToWorld(pose, [0, y, 0]));
    for (let i = 0; i < 3 && ends.length === 2; i++) {
      const a = triangle[i]!;
      ends = clip(ends, a, cross(winding, sub(triangle[(i + 1) % 3]!, a)));
    }
    if (ends.length !== 2) return points;
    const pair = ends.map((end): ContactPoint => {
      const d = dot(winding, sub(end, triangle[0]!));
      const p = sub(end, scale(winding, (d + radius) * 0.5));
      return { position: [p[0]!, p[1]!, p[2]!], depth: radius + skin - d };
    });
    return pair.some((p) => p.depth >= -margin) ? pair : points;
  }
  // At a convex ridge a hull face can be the reference. Clip the
  // triangle against it and retain speculative corners on that face.
  if (live && isHull(solid.shape) && alignment > 0.5 && alignment < 0.996) {
    const plane = incidentFace(solid.shape, directionToLocal(pose, scale(normal, -1)), 0.999999);
    if (!plane) return points;
    const radius = hullRadius(solid.shape);
    const ref = plane.polygon.map((p) => pointToWorld(pose, p));
    let poly = triangle.map((p) => [...p]);
    for (let i = 0; i < ref.length && poly.length; i++) {
      const a = ref[i]!;
      poly = clip(poly, a, cross(sub(ref[(i + 1) % ref.length]!, a), normal));
    }
    const clipped = poly.map((q): ContactPoint => {
      const overlap = dot(normal, sub(q, ref[0]!)) + radius;
      const p = sub(q, scale(normal, overlap * 0.5));
      return { position: [p[0]!, p[1]!, p[2]!], depth: skin + overlap };
    });
    return clipped.some((p) => p.depth >= -margin) ? clipped : points;
  }
  if (!isHull(solid.shape) || alignment < 0.996) return points;
  const incident = incidentFace(
    solid.shape,
    directionToLocal(pose, scale(winding, -1)),
    live ? 0.5 : 0.996
  );
  if (!incident) return points;
  const radius = hullRadius(solid.shape);
  let polygon = incident.polygon.map((p) => pointToWorld(pose, p));
  const corners = new Set(polygon);
  for (let i = 0; i < 3 && polygon.length; i++) {
    const a = triangle[i]!;
    const inward = cross(winding, sub(triangle[(i + 1) % 3]!, a));
    polygon = clip(polygon, a, inward);
  }
  const candidates: ContactPoint[] = [];
  for (const q of polygon) {
    const depth = dot(winding, sub(triangle[0]!, q)) + radius + skin;
    if (!live && depth < -margin) continue;
    const pos = radius > 0 ? sub(q, scale(winding, radius)) : q;
    const point: ContactPoint = { position: [pos[0]!, pos[1]!, pos[2]!], depth };
    candidates.push(point);
    if (corners.has(q)) vertices.add(point);
  }
  if (live && !candidates.some((p) => p.depth >= -margin)) return points;
  return candidates.length ? candidates : points;
}

// Extents in body coordinates. Bound the swept arc of every corner,
// including triangle corners outside the current contact footprint.
function extend(extent: number[], record: ColliderRecord, vertices: readonly Vec[], radius = 0) {
  for (const v of vertices) {
    const p = record.rotation ? quaternionRotate([...record.rotation], [...v]) : v;
    for (let i = 0; i < 3; i++)
      extent[i] = Math.max(extent[i]!, Math.abs(p[i]! + (record.offset?.[i] ?? 0)) + radius);
  }
}

function meshExtent(world: World, handles: readonly ColliderHandle[]) {
  const extent = [0, 0, 0];
  for (const h of handles) {
    const c = world.colliders.byHandle.get(h);
    if (!c || c.shape.type !== 'triangle') return;
    extend(
      extent,
      c,
      c.shape.vertices.map((v) => Array.from(v))
    );
  }
  return extent;
}

function normalizeQuat(q: readonly number[]): [number, number, number, number] {
  const len = Math.hypot(q[0]!, q[1]!, q[2]!, q[3]!);
  return len > 0 ? [q[0]! / len, q[1]! / len, q[2]! / len, q[3]! / len] : [1, 0, 0, 0];
}

/**
 * Transport an entire Box3D footprint while the solid moves less than the
 * world recycling distance, measured from the last fresh clip. Keep the
 * original moment arms for the solver and rotate them only to measure the
 * current separation. With a moving support, measure translation in its
 * local frame. See Box3D 0.1.0, physics_world.c, contact recycling.
 */
function recycle(
  world: World,
  faces: Face[],
  cache: Footprints,
  supportExtent?: Vec,
  cluster?: Vec,
  coRotate = false
) {
  const distance = getContactRecycleDistance(world);
  if (!(distance > 0)) return;
  const { contact, sign } = faces[0]!;
  const mesh = sign === 1 ? contact.bodyA : contact.bodyB;
  const body = sign === 1 ? contact.bodyB : contact.bodyA;
  if (
    world.solver.freshContacts?.has(mesh) ||
    world.solver.freshContacts?.has(body) ||
    (!supportExtent && getBodyType(world, mesh) === 'dynamic')
  )
    return;
  const solid = world.colliders.byHandle.get(sign === 1 ? contact.colliderB : contact.colliderA)!;
  if (
    !isHull(solid.shape) &&
    (!supportExtent || (solid.shape.type !== 'sphere' && solid.shape.type !== 'capsule'))
  )
    return;
  // Require all points from one footprint. A missing owner (for example
  // after filtering one triangle) must force a new geometric clip.
  const cached: { entry: CachedImpulse; face: Face }[] = [];
  for (const face of faces) {
    for (const entry of cache.get(pairKey(face.contact)) ?? []) {
      if (!entry.meshAnchor || cached.length === 4) return;
      cached.push({ entry, face });
    }
  }
  const first = cached[0]?.entry;
  if (!first?.direction || !first.meshAnchor) return;
  let direction = first.direction;
  if (coRotate && supportExtent) {
    const floor = bodyPose(world, mesh);
    const fixed = sign === 1 ? first.meshAnchor.rotationA : first.meshAnchor.rotationB;
    const supportDelta = normalizeQuat(
      quaternionMultiply([...floor.rotation], quaternionConjugate([...fixed]))
    );
    direction = quaternionRotate(supportDelta, [...direction]);
  }
  if (faces.some((f) => f.sign !== sign || dot(cluster ?? f.contact.normal, direction) < 0.996))
    return;
  const extent = supportExtent ? [...supportExtent] : [0, 0, 0];
  extendSolid(extent, solid);
  const patch = transportPatch(
    world,
    cached,
    mesh,
    body,
    sign,
    extent,
    !!supportExtent,
    distance,
    coRotate && !!supportExtent
  );
  if (!patch) return;
  const points = patch.points.map(({ point, recycledEntry, source: { face, entry } }) => ({
    point,
    face,
    vertex: false,
    x: 0,
    y: 0,
    depth: point.depth,
    recycled: recycledEntry ?? entry,
  }));
  return [{ normal: patch.normal, points }];
}

function extendSolid(extent: number[], solid: ColliderRecord) {
  const shape = solid.shape;
  if (isHull(shape)) extend(extent, solid, geometryOf(shape).corners, hullRadius(shape));
  else if (shape.type === 'sphere') extend(extent, solid, [[0, 0, 0]], shape.radius);
  else if (shape.type === 'capsule')
    extend(
      extent,
      solid,
      [
        [0, shape.halfHeight, 0],
        [0, -shape.halfHeight, 0],
      ],
      shape.radius
    );
  else return false;
  return true;
}

/** Test and transport a complete set in its original solver order. Motion
 * accumulates from the last fresh clip, including across substeps. */
function transportPatch<T extends { entry: CachedImpulse }>(
  world: World,
  cached: readonly T[],
  support: BodyHandle,
  body: BodyHandle,
  sign: 1 | -1,
  extent: Vec,
  rotating: boolean,
  distance: number,
  coRotate = false
) {
  const first = cached[0]?.entry;
  if (!first?.meshAnchor || !first.direction || first.meshAnchor.count !== cached.length) return;
  const direction = first.direction;
  const floor = bodyPose(world, support);
  const pose = bodyPose(world, body);
  const { rotationA, rotationB } = first.meshAnchor;
  const fixed = sign === 1 ? rotationA : rotationB;
  const reference = sign === 1 ? rotationB : rotationA;
  const inverse = (q: Vec) => quaternionConjugate([...q]);
  const oldRelative = quaternionMultiply(inverse(fixed), [...reference]);
  const newRelative = quaternionMultiply(inverse(floor.rotation), [...pose.rotation]);
  if (coRotate) {
    // Co-rotating mode bounds relative rotation between solid and moving support
    // rather than capping the support's absolute world rotation at 10 degrees.
    if (dot(oldRelative, newRelative) ** 2 <= 0.99240388) return;
  } else {
    // A fixed normal is valid for up to ten degrees of rotation per body.
    if (
      (rotating
        ? dot(floor.rotation, fixed) ** 2 <= 0.99240388
        : Math.abs(dot(floor.rotation, fixed)) < 1 - 1e-12) ||
      dot(pose.rotation, reference) ** 2 <= 0.99240388
    )
      return;
  }
  const supportDelta = coRotate
    ? normalizeQuat(quaternionMultiply([...floor.rotation], inverse(fixed)))
    : undefined;
  const activeDirection = supportDelta ? quaternionRotate(supportDelta, [...direction]) : direction;
  const relative = rotating
    ? quaternionMultiply(inverse(oldRelative), newRelative)
    : quaternionMultiply(inverse(reference), [...pose.rotation]);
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
  const points: { point: ContactPoint; recycledEntry?: CachedImpulse; source: T }[] = [];
  for (const source of cached) {
    const { entry } = source;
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
    const activeReference = supportDelta
      ? normalizeQuat(quaternionMultiply(supportDelta, [...reference]))
      : reference;
    const arm = quaternionRotate([...activeReference], [...localSolid]);
    const anchor = pointToWorld(floor, localFloor);
    const position = add(pose.position, arm);
    // The two local anchors coincided at the last clip. Their difference
    // reconstructs the previous relative origin without storing another pose.
    const delta = rotating
      ? sub(
          pointToLocal(floor, pose.position),
          sub(localFloor, quaternionRotate(oldRelative, [...localSolid]))
        )
      : sub(anchor, position);
    if (length(delta) + arc >= distance) return;
    const displacement = sub(pointToWorld(pose, localSolid), anchor);
    const depth = base.depth - sign * dot(displacement, activeDirection);
    const point: ContactPoint = { position: [position[0]!, position[1]!, position[2]!], depth };
    const recycledEntry = supportDelta
      ? {
          ...entry,
          direction: [activeDirection[0]!, activeDirection[1]!, activeDirection[2]!],
          meshAnchor: {
            ...base,
            rotationA: normalizeQuat(quaternionMultiply(supportDelta, [...base.rotationA])),
            rotationB: normalizeQuat(quaternionMultiply(supportDelta, [...base.rotationB])),
          },
        }
      : undefined;
    points[base.index] = recycledEntry ? { point, recycledEntry, source } : { point, source };
  }
  const normal: ContactManifold['normal'] = [
    activeDirection[0]!,
    activeDirection[1]!,
    activeDirection[2]!,
  ];
  return { normal, points };
}

type Footprints = ReadonlyMap<string, readonly CachedImpulse[]>;

type SplitResponseMode = 'merged' | 'cluster' | 'material';

function samples(
  world: World,
  faces: Face[],
  order: boolean,
  live: boolean,
  cache: Footprints | undefined,
  supportExtent?: Vec,
  admitted = faces,
  persistMovingPatches = false,
  splitResponse: SplitResponseMode = 'merged',
  groupHandles?: readonly ColliderHandle[]
) {
  if (order && cache && !supportExtent) {
    const previous = recycle(world, faces, cache);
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
          vertices,
          live
        )
      : face.contact.points;
    const owner = world.colliders.byHandle.get(
      face.sign === 1 ? face.contact.colliderB : face.contact.colliderA
    )!;
    const normal =
      candidates === face.contact.points || (isHull(owner.shape) && dot(source, winding) < 0.996)
        ? source
        : winding;
    let cluster = clusters.find((g) => {
      if (
        g.sign !== face.sign ||
        dot(g.normal, normal) <= 0.996 ||
        dot(g.winding, winding) <= 0.996
      )
        return false;
      if (splitResponse !== 'material') return true;
      const rep = g.points[0]!.face;
      const repCol = world.colliders.byHandle.get(rep.mesh)!;
      return (
        sameMaterial(rep, face) && (repCol.userMaterialId ?? 0) === (collider.userMaterialId ?? 0)
      );
    });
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
  if (supportExtent && cache) {
    // An admitted face can lose a corner to its coplanar neighbor during
    // the current clip. A short transport keeps the previous owner until
    // the next refresh, but never revives a filtered or removed triangle.
    const activeSet = new Set(faces);
    const extras = admitted.filter(
      (face) => !activeSet.has(face) && cache.has(pairKey(face.contact))
    );
    const claimed = new Set<Face>();
    const claimedHandles = new Set<ColliderHandle>();
    const retained = clusters.map((g) => {
      const members = [...new Set(g.points.map((p) => p.face))];
      const memberHandles = new Set(members.map((m) => m.mesh));
      for (const face of extras) {
        if (face.sign !== g.sign) continue;
        const c = world.colliders.byHandle.get(face.mesh)!;
        if (c.shape.type !== 'triangle') continue;
        const [a, b, d] = c.shape.vertices.map((v) => Array.from(v));
        const n = directionToWorld(colliderPose(world, c), unit(cross(sub(b!, a!), sub(d!, a!)))!);
        if (dot(n, g.winding) > 0.9962 && dot(n, g.normal) > 0.996) {
          if (claimed.has(face)) return;
          claimed.add(face);
          members.push(face);
          memberHandles.add(face.mesh);
        }
      }
      if (persistMovingPatches && groupHandles) {
        const rep = members[0]!;
        const solidHandle = rep.sign === 1 ? rep.contact.colliderB : rep.contact.colliderA;
        const solidBody = rep.sign === 1 ? rep.contact.bodyB : rep.contact.bodyA;
        const meshBody = rep.sign === 1 ? rep.contact.bodyA : rep.contact.bodyB;
        const repCol = world.colliders.byHandle.get(rep.mesh)!;
        for (const h of groupHandles) {
          if (memberHandles.has(h) || claimedHandles.has(h)) continue;
          const triSign: 1 | -1 = h < solidHandle ? 1 : -1;
          if (triSign !== g.sign) continue;
          const colliderA = triSign === 1 ? h : solidHandle;
          const colliderB = triSign === 1 ? solidHandle : h;
          const cachedEntries = cache.get(pairKey({ colliderA, colliderB }));
          if (!cachedEntries?.length) continue;
          const c = world.colliders.byHandle.get(h);
          if (!c || c.enabled === false || c.sensor || c.shape.type !== 'triangle') continue;
          const [a, b, d] = c.shape.vertices.map((v) => Array.from(v));
          const n = directionToWorld(
            colliderPose(world, c),
            unit(cross(sub(b!, a!), sub(d!, a!)))!
          );
          if (dot(n, g.winding) <= 0.9962) continue;
          const bodyA = triSign === 1 ? meshBody : solidBody;
          const bodyB = triSign === 1 ? solidBody : meshBody;
          const syntheticContact: ContactManifold = {
            bodyA,
            bodyB,
            colliderA,
            colliderB,
            normal: [n[0]! * triSign, n[1]! * triSign, n[2]! * triSign],
            points: [],
          };
          const localBelt = live ? conveyor(world, syntheticContact) : undefined;
          const synthFace: Face = {
            contact: syntheticContact,
            sign: triSign,
            mesh: h,
            friction: contactCoefficient(world, syntheticContact, 'friction'),
            restitution: contactCoefficient(world, syntheticContact, 'restitution'),
            belt: localBelt ?? stationary,
            ...(localBelt && { localBelt }),
          };
          if (
            splitResponse === 'material' &&
            (!sameMaterial(rep, synthFace) ||
              (repCol.userMaterialId ?? 0) !== (c.userMaterialId ?? 0))
          )
            continue;
          claimedHandles.add(h);
          memberHandles.add(h);
          members.push(synthFace);
        }
      }
      return recycle(
        world,
        members,
        cache,
        supportExtent,
        scale(g.normal, g.sign),
        persistMovingPatches
      )?.[0];
    });
    if (persistMovingPatches) {
      return clusters.map((g, i) => {
        if (retained[i]) return retained[i]!;
        const n = scale(g.normal, g.sign);
        const normal: ContactManifold['normal'] = [n[0]!, n[1]!, n[2]!];
        return { normal, points: footprint(g.points) };
      });
    }
    if (retained.every((p) => p !== undefined)) return retained;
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
  overrides: Map<ContactManifold, ContactMaterial>,
  interleave: boolean,
  movingSupports: boolean,
  graphKey: string,
  pointFriction = false
) {
  for (const { contact } of group) overrides.get(contact)![retainedContactPatch] = false;
  const usedOriginals = new Set<ContactManifold>();
  for (const [clusterIndex, { normal, points }] of clusters.entries()) {
    const original =
      points.find((p) => overrides.has(p.face.contact) && !usedOriginals.has(p.face.contact))?.face
        .contact ??
      points.find((p) => overrides.has(p.face.contact))?.face.contact ??
      points[0]!.face.contact;
    usedOriginals.add(original);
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
    const targetOverride = overrides.get(original);
    if (!targetOverride) continue;
    targetOverride[retainedContactPatch] = {
      graphKey: clusters.length > 1 ? graphKey + ':' + clusterIndex : graphKey,
      ...(pointFriction && clusters.length > 1 && { pointFriction: true as const }),
      ...(movingSupports && { moving: true as const }),
      ...(points[0]!.recycled && { recycled: points.map((p) => p.recycled!) }),
      vertexFrames: points.map(({ vertex, face }) =>
        vertex ? (face.sign === 1 ? 'localB' : 'localA') : undefined
      ),
      contact: { ...original, normal, points: points.map((p) => p.point) },
      sources: points.map((p) => sources.get(p.face)!),
      restOffset: meshRestOffset,
      interleave,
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

function meshOwner(
  bindings: ReadonlyMap<ColliderHandle, BoxShapeFilter>,
  surfaces: ReadonlyMap<ColliderHandle, BoxSurface>,
  mesh: ColliderHandle
) {
  const binding = bindings.get(mesh);
  const child = surfaces.get(mesh)?.compoundChild;
  if (!binding?.shapeId || (binding.compound && !child)) return;
  return binding.shapeId + ':' + (child?.ordinal ?? 0);
}

// Box3D's discrete mesh path dispatches its mixers after point reduction,
// with the mesh first even when the opposing solid was created earlier.
export function meshCallbacks(
  bindings: ReadonlyMap<ColliderHandle, BoxShapeFilter>,
  surfaces: ReadonlyMap<ColliderHandle, BoxSurface>,
  friction?: BoxMixCallback,
  restitution?: BoxMixCallback
) {
  return {
    handles(world: World, contact: ContactManifold) {
      const { colliderA: a, colliderB: b } = contact;
      const left = world.colliders.byHandle.get(a)!.shape.type === 'triangle';
      const right = world.colliders.byHandle.get(b)!.shape.type === 'triangle';
      return left !== right && meshOwner(bindings, surfaces, left ? a : b) !== undefined;
    },
    sample(world: World, face: Face) {
      const a = face.mesh;
      const b = face.sign === 1 ? face.contact.colliderB : face.contact.colliderA;
      const left = world.colliders.byHandle.get(a)!;
      const right = world.colliders.byHandle.get(b)!;
      const ia = surfaces.get(a)?.userMaterialId ?? 0n;
      const ib = surfaces.get(b)?.userMaterialId ?? 0n;
      const f = friction ? friction(left.friction, ia, right.friction, ib) : face.friction;
      const r = restitution
        ? restitution(left.restitution, ia, right.restitution, ib)
        : face.restitution;
      if (!VALUE_RULES.nonNegative.test(f))
        throw new RangeError('invalid contact coefficient friction');
      if (!VALUE_RULES.unitInterval.test(r))
        throw new RangeError('invalid contact coefficient restitution');
      return { friction: f, restitution: r };
    },
  };
}

/** Apply the per-point means after filtering and validating any host mixers.
 * Only registered triangles participate. Manifolds stay separate for
 * warm starts, per-collider events and inspection. */
export function boxPatchMixer(
  bindings: ReadonlyMap<ColliderHandle, BoxShapeFilter>,
  surfaces: ReadonlyMap<ColliderHandle, BoxSurface>,
  mixed = false,
  separation?: BoxSeparation,
  meshMix?: ReturnType<typeof meshCallbacks>
) {
  return patchMixer(
    (mesh) => meshOwner(bindings, surfaces, mesh),
    mixed,
    !!separation,
    false,
    undefined,
    mixed,
    mixed,
    separation,
    meshMix
  );
}

// Bound the rotation of the entire nonstatic body, even when the active
// collider is a small part near its origin. One scan per detection pass.
function solidExtents(world: World, contacts: readonly ContactManifold[], cache: Footprints) {
  const bounds = new Map<BodyHandle, number[]>();
  for (const contact of contacts) {
    const previous = cache.get(pairKey(contact));
    if (
      !previous?.[0]?.meshAnchor ||
      !solidRank(world.colliders.byHandle.get(contact.colliderA)!.shape) ||
      !solidRank(world.colliders.byHandle.get(contact.colliderB)!.shape)
    )
      continue;
    for (const body of [contact.bodyA, contact.bodyB])
      if (!bounds.has(body)) bounds.set(body, [0, 0, 0]);
  }
  if (!bounds.size) return bounds;
  for (const c of world.colliders.byHandle.values()) {
    const extent = bounds.get(c.body);
    if (!extent || getBodyType(world, c.body) === 'static') continue;
    if (c.shape.type === 'triangle')
      extend(
        extent,
        c,
        c.shape.vertices.map((v) => Array.from(v))
      );
    else if (!extendSolid(extent, c)) bounds.delete(c.body);
  }
  return bounds;
}

function solidRank(shape: ColliderRecord['shape']) {
  return isHull(shape) ? 3 : shape.type === 'capsule' ? 2 : shape.type === 'sphere' ? 1 : 0;
}

function recycleSolid(
  world: World,
  contact: ContactManifold,
  bounds: ReadonlyMap<BodyHandle, Vec>,
  cache: Footprints,
  priority: number
) {
  const { bodyA: a, bodyB: b } = contact;
  if (world.solver.freshContacts?.has(a) || world.solver.freshContacts?.has(b)) return;
  const left = bounds.get(a),
    right = bounds.get(b);
  const old = cache.get(pairKey(contact));
  const direction = old?.[0]?.direction;
  // Avoid retaining a patch across a sharp change of geometric normal,
  // even when the bodies themselves have turned less than ten degrees.
  if (
    !left ||
    !right ||
    !old ||
    old.length > 4 ||
    !direction ||
    dot(direction, contact.normal) < 0.98480775
  )
    return;
  // Put the hull before a capsule, then a sphere. Between like solids
  // prefer a prescribed support as the relative frame.
  const sign = priority > 0 || (!priority && getBodyType(world, a) !== 'dynamic') ? 1 : -1;
  const extent = left.map((x, i) => Math.max(x, right[i]!));
  const patch = transportPatch(
    world,
    old.map((entry) => ({ entry })),
    sign === 1 ? a : b,
    sign === 1 ? b : a,
    sign,
    extent,
    true,
    getContactRecycleDistance(world)
  );
  if (!patch) return;
  return {
    contact: { ...contact, normal: patch.normal, points: patch.points.map((p) => p.point) },
    recycled: patch.points.map((p) => p.source.entry),
  };
}

function patchMixer(
  owner: (handle: ColliderHandle) => string | undefined,
  live: boolean,
  identifyEdges = false,
  oneSided = false,
  movingGroups?: ReadonlyMap<string, readonly ColliderHandle[]>,
  recycleSolids = false,
  orderedJoints = false,
  separation?: BoxSeparation,
  meshMix?: ReturnType<typeof meshCallbacks>,
  liveMix?: {
    readonly friction?: Box3DMixCallback;
    readonly restitution?: Box3DMixCallback;
  },
  persistMovingPatches = false,
  splitResponse: SplitResponseMode = 'merged'
) {
  const sampleLiveMix = (
    left: ColliderRecord,
    right: ColliderRecord,
    fallbackFriction: number,
    fallbackRestitution: number,
    override?: ContactMaterial
  ) => {
    const ia = left.userMaterialId ?? 0;
    const ib = right.userMaterialId ?? 0;
    const f =
      override?.friction ??
      (liveMix?.friction
        ? liveMix.friction(left.friction, ia, right.friction, ib)
        : fallbackFriction);
    const r =
      override?.restitution ??
      (liveMix?.restitution
        ? liveMix.restitution(left.restitution, ia, right.restitution, ib)
        : fallbackRestitution);
    if (!VALUE_RULES.nonNegative.test(f))
      throw new RangeError('invalid contact coefficient friction');
    if (!VALUE_RULES.unitInterval.test(r))
      throw new RangeError('invalid contact coefficient restitution');
    return { friction: f, restitution: r };
  };
  const applyLivePairMix = (
    contact: ContactManifold,
    left: ColliderRecord,
    right: ColliderRecord,
    overrides: Map<ContactManifold, ContactMaterial>
  ) => {
    if (!liveMix) return;
    const material = overrides.get(contact) ?? {};
    if (material.friction !== undefined && material.restitution !== undefined) return;
    const mixed = sampleLiveMix(
      left,
      right,
      contactCoefficient(worldRef!, contact, 'friction', material),
      contactCoefficient(worldRef!, contact, 'restitution', material),
      material
    );
    if (liveMix.friction && material.friction === undefined) material.friction = mixed.friction;
    if (liveMix.restitution && material.restitution === undefined)
      material.restitution = mixed.restitution;
    overrides.set(contact, material);
  };
  let worldRef: World | undefined;
  return (
    world: World,
    contacts: readonly ContactManifold[],
    overrides: Map<ContactManifold, ContactMaterial>,
    solve = true
  ) => {
    worldRef = world;
    if (live && (world.dims !== 3 || !solve))
      throw new RangeError('expected a live 3D sequential contact response');
    const patches = new Map<string, Face[]>();
    const cache =
      world.solver.options?.warmStart !== false
        ? world.solver.cache
        : orderedJoints && world.solver.box3D?.step === world.steps
          ? world.solver.box3D.footprints
          : undefined;
    const solidBounds =
      recycleSolids && getContactRecycleDistance(world) > 0 && cache
        ? solidExtents(world, contacts, cache)
        : undefined;
    for (const contact of contacts) {
      const { colliderA: a, colliderB: b } = contact;
      const left = world.colliders.byHandle.get(a)!,
        right = world.colliders.byHandle.get(b)!;
      const solids =
        recycleSolids &&
        !left.voxel &&
        !right.voxel &&
        !left.fixInternalEdges &&
        !right.fixInternalEdges &&
        solidRank(left.shape) > 0 &&
        solidRank(right.shape) > 0;
      if (live && solve && (solids || (isHull(left.shape) && isHull(right.shape)))) {
        const material = overrides.get(contact) ?? {};
        const held =
          solids &&
          solidBounds &&
          cache &&
          !material[retainedContactAnchor] &&
          separation?.enabled(a, b) !== false
            ? recycleSolid(
                world,
                contact,
                solidBounds,
                cache,
                solidRank(left.shape) - solidRank(right.shape)
              )
            : undefined;
        // Fresh capsule/sphere and sphere/sphere contacts require
        // actual contact in both single and multiple substep paths.
        if (
          solids &&
          !held &&
          !separation?.projected.has(contact) &&
          !admitSpatial(world, contact, 1e-12)
        ) {
          material[retainedContactPatch] = false;
          overrides.set(contact, material);
          continue;
        }
        const features =
          solids && !held && isHull(left.shape) && isHull(right.shape)
            ? new Map<ContactPoint, string>()
            : undefined;
        const m =
          held?.contact ??
          (isHull(left.shape) && isHull(right.shape)
            ? hullContact(world, contact, left, right, left.shape, right.shape, features)
            : contact);
        // A sphere has one feature. For two capsules the first axial
        // point shares its identity with a later single closest point.
        const round =
          solids &&
          !held &&
          (left.shape.type === 'sphere' ||
            right.shape.type === 'sphere' ||
            (left.shape.type === 'capsule' && right.shape.type === 'capsule'));
        material[retainedContactPatch] = {
          contact: m,
          ...(solids && { moving: true }),
          ...(features?.size && { features: m.points.map((p) => features.get(p)) }),
          ...(round && { features: m.points.map((_, i) => 'round:' + i) }),
          ...(held && { recycled: held.recycled }),
          sources: m.points.map(() => m),
          vertexFrames: [],
          restOffset: 0,
          interleave: true,
        };
        overrides.set(contact, material);
        applyLivePairMix(contact, left, right, overrides);
        continue;
      }
      const sign = left.shape.type === 'triangle' ? 1 : -1;
      if ((left.shape.type === 'triangle') === (right.shape.type === 'triangle')) {
        applyLivePairMix(contact, left, right, overrides);
        continue;
      }
      const mesh = sign === 1 ? a : b;
      const solid = sign === 1 ? right : left;
      const groupId = owner(mesh);
      if (groupId === undefined) {
        applyLivePairMix(contact, left, right, overrides);
        continue;
      }
      const key = groupId + ':' + (sign === 1 ? b : a);
      const material = overrides.get(contact) ?? {};
      // Only the opposing solid contributes rolling resistance. Mesh contacts
      // use a hull's full inscribed radius, four times the convex pair scale.
      const hull = solid.shape.type === 'convexPolyhedron' || solid.shape.type === 'box';
      if (!live || material.rollingResistance === undefined)
        material.rollingResistance = Math.min(
          Number.MAX_VALUE,
          (solid.rollingResistance ?? 0) * (hull ? 4 : 1)
        );
      if (material.rollingResistance) material[deferRollingResistance] = true;
      overrides.set(contact, material);
      const group = patches.get(key) ?? [];
      const localBelt = live ? conveyor(world, contact) : undefined;
      const belt = material.relativeSurfaceVelocity ?? stationary;
      group.push({
        contact,
        sign,
        mesh,
        friction: contactCoefficient(world, contact, 'friction', material),
        restitution: contactCoefficient(world, contact, 'restitution', material),
        belt: localBelt ? add(localBelt, belt) : belt,
        ...(localBelt && { localBelt }),
      });
      patches.set(key, group);
    }
    const bounds = new Map<string, Vec | undefined>();
    // Rebuild moving support membership after host geometry edits. Static
    // terrain needs no hull scan: its rotation extent is always zero.
    let dynamic: Map<string, ColliderHandle[]> | undefined;
    function supportHandles(key: string) {
      if (movingGroups) return movingGroups.get(key);
      if (!dynamic) {
        dynamic = new Map();
        for (const [h, c] of world.colliders.byHandle) {
          if (c.shape.type !== 'triangle' || getBodyType(world, c.body) === 'static') continue;
          const parent = owner(h);
          if (!parent) continue;
          const handles = dynamic.get(parent) ?? [];
          handles.push(h);
          dynamic.set(parent, handles);
        }
      }
      return dynamic.get(key);
    }
    for (const [key, group] of patches) {
      const uniform = group.length < 2 || group.every((face) => sameMaterial(face, group[0]!));
      if (uniform && !solve) continue;
      const { active, admitted } = live
        ? activeFaces(world, group, identifyEdges, oneSided)
        : { active: group, admitted: group };
      const slot = separation?.meshKey(group[0]!.contact);
      const eligible = !separation || (slot !== undefined && separation.surviving.has(slot));
      let extent: Vec | undefined;
      if (
        active.length &&
        (movingGroups || slot) &&
        getContactRecycleDistance(world) > 0 &&
        cache
      ) {
        const first = active[0]!;
        const key = owner(first.mesh)!;
        if (!bounds.has(key)) {
          const support = first.sign === 1 ? first.contact.bodyA : first.contact.bodyB;
          if (getBodyType(world, support) === 'static') bounds.set(key, [0, 0, 0]);
          else {
            const handles = supportHandles(key);
            bounds.set(key, handles && meshExtent(world, handles));
          }
        }
        extent = bounds.get(key);
      }
      const groupOwnerKey = active.length ? owner(active[0]!.mesh) : undefined;
      const clusters = active.length
        ? samples(
            world,
            active,
            solve,
            live,
            eligible ? cache : undefined,
            extent,
            admitted,
            persistMovingPatches,
            splitResponse,
            groupOwnerKey !== undefined ? movingGroups?.get(groupOwnerKey) : undefined
          )
        : [];
      if (solve)
        retain(
          group,
          clusters,
          overrides,
          live,
          !!(movingGroups || slot),
          'mesh:' + key,
          splitResponse === 'material'
        );
      if ((uniform && !meshMix && !liveMix && !slot) || !clusters.length) continue;
      if (splitResponse !== 'merged') {
        for (const cl of clusters) {
          let friction = 0,
            restitution = 0;
          const belt = [0, 0, 0];
          for (const [index, { face }] of cl.points.entries()) {
            const count = index + 1;
            const surface = meshMix
              ? meshMix.sample(world, face)
              : liveMix
                ? sampleLiveMix(
                    world.colliders.byHandle.get(face.mesh)!,
                    world.colliders.byHandle.get(
                      face.sign === 1 ? face.contact.colliderB : face.contact.colliderA
                    )!,
                    face.friction,
                    face.restitution,
                    overrides.get(face.contact)
                  )
                : face;
            friction = mean(friction, surface.friction, count);
            restitution = mean(restitution, surface.restitution, count);
            for (let i = 0; i < 3; i++) belt[i] = mean(belt[i]!, face.sign * face.belt[i]!, count);
          }
          const clusterFaces = new Set(cl.points.map((p) => p.face));
          for (const { contact, sign, localBelt } of clusterFaces) {
            const material = overrides.get(contact);
            if (!material) continue;
            material.friction = friction;
            material.restitution = restitution;
            const average = scale(belt, sign);
            overrides.set(contact, {
              ...material,
              relativeSurfaceVelocity: localBelt ? sub(average, localBelt) : average,
            });
          }
        }
        continue;
      }
      const points = clusters.flatMap((group) => group.points);
      // Box3D 0.1.0 b3CollideTask transports the complete patch without
      // re-sampling either material until a new clip is necessary.
      const held =
        slot && points.every((p) => p.recycled) ? separation?.materials.get(slot) : undefined;
      if (held) {
        for (const { contact, localBelt } of group) {
          const material = overrides.get(contact)!;
          const velocity = held.relativeSurfaceVelocity ?? stationary;
          if (held.rollingFriction !== undefined) delete material.rollingResistance;
          if (held.rollingFriction || held.rollingResistance)
            material[deferRollingResistance] = true;
          overrides.set(contact, {
            ...material,
            ...held,
            relativeSurfaceVelocity: localBelt ? sub(velocity, localBelt) : velocity,
          });
        }
        continue;
      }
      let friction = 0,
        restitution = 0;
      const belt = [0, 0, 0];
      for (const [index, { face }] of points.entries()) {
        const count = index + 1;
        const surface = meshMix
          ? meshMix.sample(world, face)
          : liveMix
            ? sampleLiveMix(
                world.colliders.byHandle.get(face.mesh)!,
                world.colliders.byHandle.get(
                  face.sign === 1 ? face.contact.colliderB : face.contact.colliderA
                )!,
                face.friction,
                face.restitution,
                overrides.get(face.contact)
              )
            : face;
        friction = mean(friction, surface.friction, count);
        restitution = mean(restitution, surface.restitution, count);
        for (let i = 0; i < 3; i++) belt[i] = mean(belt[i]!, face.sign * face.belt[i]!, count);
      }
      if (slot && separation) {
        const first = group[0]!;
        const rollingResistance = overrides.get(first.contact)!.rollingResistance ?? 0;
        separation.materials.set(
          slot,
          checkedContactMaterial(world, {
            friction,
            restitution,
            rollingResistance,
            ...(belt.some(Boolean) && { relativeSurfaceVelocity: scale(belt, first.sign) }),
          })
        );
      }
      for (const { contact, sign, localBelt } of group) {
        const material = overrides.get(contact)!;
        material.friction = friction;
        material.restitution = restitution;
        // The solver will still add this owner's local conveyor speed.
        const average = scale(belt, sign);
        overrides.set(contact, {
          ...material,
          relativeSurfaceVelocity: localBelt ? sub(average, localBelt) : average,
        });
      }
    }
  };
}

// Name a retained corner or edge intersection in the two ordered face
// polygons. The identity survives translation even when neither midpoint
// stays within the geometric impulse-matching radius.
function clipFeature(reference: Vec[], incident: Vec[], projection: Vec, point: Vec) {
  const vertex = incident.indexOf(point);
  if (vertex >= 0) return 'i' + vertex;
  const corner = reference.findIndex((p) => length(sub(p, projection)) < 1e-8);
  if (corner >= 0) return 'r' + corner;
  const edge = (poly: Vec[], p: Vec) =>
    poly.findIndex((start, i) => {
      const side = sub(poly[(i + 1) % poly.length]!, start);
      return length(cross(sub(p, start), side)) < 1e-8 * length(side);
    });
  const i = edge(incident, point),
    r = edge(reference, projection);
  return i >= 0 && r >= 0 ? 'e' + i + ':' + r : undefined;
}

/** Reconstruct the incident face for nearly aligned hulls. Small angular
 * changes can otherwise reduce an entire resting face to one corner. */
function hullContact(
  world: World,
  contact: ContactManifold,
  a: ColliderRecord,
  b: ColliderRecord,
  first: Hull,
  second: Hull,
  features?: Map<ContactPoint, string>
): ContactManifold {
  const n = contact.normal;
  const pa = colliderPose(world, a),
    pb = colliderPose(world, b);
  const fa = incidentFace(first, directionToLocal(pa, n)),
    fb = incidentFace(second, directionToLocal(pb, scale(n, -1)));
  if (!fa || !fb) return contact;
  const na = directionToWorld(pa, fa.normal),
    nb = directionToWorld(pb, fb.normal);
  if (dot(na, nb) > -0.996) return contact;
  // Prefer the fixed support as reference, otherwise keep the lower
  // handle's incident face order for a consistent dynamic stack.
  const fixed = getBodyType(world, contact.bodyA) !== 'dynamic';
  function polygon(hull: Hull, face: HullFace, incident: boolean) {
    const points = face.polygon;
    if (!features || (hull.type !== 'box' && hull.type !== 'roundedBox')) return points;
    // With the box corners in hullVertices order, the public Box3D
    // half-edge winding starts here. An incident polygon starts one
    // vertex later, at the end of the first edge.
    const [x, , z] = face.normal;
    const origin = z! < -0.5 ? 1 : x! > 0.5 || z! > 0.5 ? 0 : 3;
    const offset = (origin + Number(incident)) % 4;
    return points.slice(offset).concat(points.slice(0, offset));
  }
  const reference = polygon(fixed ? first : second, fixed ? fa : fb, false).map((p) =>
    pointToWorld(fixed ? pa : pb, p)
  );
  const normal = fixed ? na : nb;
  const incident = polygon(fixed ? second : first, fixed ? fb : fa, true).map((p) =>
    pointToWorld(fixed ? pb : pa, p)
  );
  let poly = incident;
  for (let i = 0; i < reference.length && poly.length; i++) {
    const p = reference[i]!;
    poly = clip(poly, p, cross(normal, sub(reference[(i + 1) % reference.length]!, p)));
  }
  const rA = hullRadius(first),
    rB = hullRadius(second);
  const radius = rA + rB;
  const rInc = fixed ? rB : rA;
  const skin = (a.contactSkin ?? 0) + (b.contactSkin ?? 0);
  const margin = world.solver.options?.contactMargin ?? SOLVER_DEFAULTS.contactMargin;
  const [u, v] = tangents(normal);
  const points: (Sample & { point: ContactPoint })[] = [];
  for (const q of poly) {
    const d = sub(q, reference[0]!);
    const coreGap = dot(normal, d);
    const gap = coreGap - radius;
    if (gap > margin + skin) continue;
    const p = sub(q, scale(normal, rInc + gap * 0.5));
    if (points.some((x) => length(sub(x.point.position, p)) < 1e-8)) continue;
    const depth = skin - gap;
    const point: ContactPoint = { position: [p[0]!, p[1]!, p[2]!], depth };
    if (features) {
      const projected = sub(q, scale(normal, coreGap));
      const key = clipFeature(reference, incident, projected, q);
      if (key) {
        const ref = geometryOf(first).faces.indexOf(fa),
          inc = geometryOf(second).faces.indexOf(fb);
        features.set(point, ref + ':' + inc + ':' + key);
      }
    }
    points.push({
      x: dot(u, d),
      y: dot(v, d),
      depth,
      point,
    });
  }
  if (!points.length) return contact;
  const out = fixed ? normal : scale(normal, -1);
  return {
    ...contact,
    normal: [out[0]!, out[1]!, out[2]!],
    points: (points.length > 4 ? footprint(points) : points).map((p) => p.point),
  };
}

/** Custom friction or restitution mixer for live `box3DContactHooks` pairs and mesh patches. */
export type Box3DMixCallback = (
  valueA: number,
  materialIdA: number,
  valueB: number,
  materialIdB: number
) => number;

/** Live Box3D rigid contact controls. A mesh is one group of triangle handles. */
export interface Box3DContactOptions {
  /** Internal solves per discrete contact update. Default one. */
  readonly substeps?: number;
  /** Schedule whole joints and contacts in a persistent Box3D graph and
   * sample compression loads for box3DJointEvents. Default false. */
  readonly orderedJoints?: boolean;
  /** Each nonempty mesh belongs to one body. A triangle can only occur once. */
  readonly meshes?: readonly (readonly ColliderHandle[])[];
  /** Use Box3D's moving-support compliance and allow rotating and multi-patch
   * anchor reuse within the world contact recycling distance. Default false. */
  readonly movingSupports?: boolean;
  /** Co-rotate cached mesh normals with rotating supports, recycle clusters
   * independently, and retain cache-backed triangles across transient narrowphase
   * drops within the recycling distance. Requires `movingSupports: true`. Default false. */
  readonly persistMovingPatches?: boolean;
  /** Control how multi-slope or multi-material mesh patches average contact materials:
   * `'merged'` (default, Box3D 0.1.0 single average), `'cluster'` (independent per slope/normal),
   * or `'material'` (independent per material/belt/userMaterialId zone). */
  readonly splitResponse?: 'merged' | 'cluster' | 'material';
  /** Use bounded two-body contact patches for pairs of hulls, spheres or
   * capsules. Distance and per-body recycling controls still apply. Default false. */
  readonly recycleSolids?: boolean;
  /** Cull contacts on the back of registered triangles in the solve only. Default false. */
  readonly oneSided?: boolean;
  /** Resolve shared sphere features and near-flat lateral edge contacts. Default true. */
  readonly identifyEdges?: boolean;
  /** Custom friction mixing callback receiving both coefficients and `userMaterialId`s. */
  readonly frictionCallback?: Box3DMixCallback;
  /** Custom restitution mixing callback receiving both coefficients and `userMaterialId`s. */
  readonly restitutionCallback?: Box3DMixCallback;
  /** Normal spring frequency in Hz. Default 30. */
  readonly hertz?: number;
  /** Normal damping ratio. Default 10. */
  readonly dampingRatio?: number;
  /** Maximum overlap recovery speed in m/s. Default 3. */
  readonly maxSpeed?: number;
  /** Optional linear speed cap applied after each substep, m/s. */
  readonly maxLinearSpeed?: number;
}

/** Create step hooks for Box3D-style hull and terrain contact patches.
 * Rebuild after adding or removing mesh members. Vertex edits preserve membership. */
export function box3DContactHooks(world: World, options: Box3DContactOptions = {}): StepHooks {
  if (world.dims !== 3 || world.solver.options?.frictionModel === 'cone')
    throw new RangeError('expected a 3D sequential contact solver');
  if (options.orderedJoints !== undefined && typeof options.orderedJoints !== 'boolean')
    throw new TypeError('expected a boolean joint ordering setting');
  if (
    options.maxLinearSpeed !== undefined &&
    !(Number.isFinite(options.maxLinearSpeed) && options.maxLinearSpeed > 0)
  )
    throw new RangeError('invalid maximum linear speed');
  const contactResponse = {
    ...(options.orderedJoints && { [ordered]: options.substeps ?? 1 }),
    [spatial]: options.substeps ?? 1,
    frictionAfterMotion: true,
    hertz: options.hertz ?? 30,
    dampingRatio: options.dampingRatio ?? 10,
    maxSpeed: options.maxSpeed ?? 3,
    restitutionIterations: 1,
    propagate: false,
  };
  validateResponse(contactResponse);
  validateSpatial(world, contactResponse);
  const meshes = options.meshes ?? [];
  if (!Array.isArray(meshes)) throw new TypeError('expected mesh groups');
  const groups = new Map<ColliderHandle, string>();
  const movingGroups = options.movingSupports
    ? new Map<string, readonly ColliderHandle[]>()
    : undefined;
  for (const [i, handles] of meshes.entries()) {
    if (!Array.isArray(handles) || !handles.length)
      throw new RangeError('expected a nonempty mesh');
    const body = world.colliders.byHandle.get(handles[0]!)?.body;
    movingGroups?.set(String(i), [...handles]);
    for (const h of handles) {
      const c = world.colliders.byHandle.get(h);
      if (!c || c.shape.type !== 'triangle' || c.body !== body || groups.has(h))
        throw new RangeError('expected distinct live mesh triangles on one body');
      groups.set(h, String(i));
    }
  }
  if (options.identifyEdges !== undefined && typeof options.identifyEdges !== 'boolean')
    throw new TypeError('expected a boolean edge setting');
  if (options.movingSupports !== undefined && typeof options.movingSupports !== 'boolean')
    throw new TypeError('expected a boolean moving support setting');
  if (
    options.persistMovingPatches !== undefined &&
    typeof options.persistMovingPatches !== 'boolean'
  )
    throw new TypeError('expected a boolean persistMovingPatches setting');
  if (options.persistMovingPatches && !options.movingSupports)
    throw new RangeError('persistMovingPatches requires movingSupports');
  if (
    options.splitResponse !== undefined &&
    options.splitResponse !== 'merged' &&
    options.splitResponse !== 'cluster' &&
    options.splitResponse !== 'material'
  )
    throw new RangeError('invalid splitResponse mode');
  if (options.recycleSolids !== undefined && typeof options.recycleSolids !== 'boolean')
    throw new TypeError('expected a boolean solid recycling setting');
  if (options.oneSided !== undefined && typeof options.oneSided !== 'boolean')
    throw new TypeError('expected a boolean one-sided setting');
  if (options.frictionCallback !== undefined && typeof options.frictionCallback !== 'function')
    throw new TypeError('expected a function frictionCallback');
  if (
    options.restitutionCallback !== undefined &&
    typeof options.restitutionCallback !== 'function'
  )
    throw new TypeError('expected a function restitutionCallback');
  const liveMix =
    options.frictionCallback || options.restitutionCallback
      ? {
          ...(options.frictionCallback && { friction: options.frictionCallback }),
          ...(options.restitutionCallback && { restitution: options.restitutionCallback }),
        }
      : undefined;
  const parts = new Map(meshes.map((list, i) => [BigInt(i), list]));
  return {
    contactResponse,
    ...(options.maxLinearSpeed !== undefined && { maxLinearSpeed: options.maxLinearSpeed }),
    ...(options.orderedJoints && {
      [allocatedContacts]: (current: World) => orderedContacts(current, parts),
    }),
    [mixContactPatches]: patchMixer(
      (h) => groups.get(h),
      true,
      options.identifyEdges ?? true,
      options.oneSided ?? false,
      movingGroups,
      options.recycleSolids,
      options.orderedJoints,
      undefined,
      undefined,
      liveMix,
      options.persistMovingPatches ?? false,
      options.splitResponse ?? 'merged'
    ),
  };
}
