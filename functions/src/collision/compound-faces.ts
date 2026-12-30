/** Geometry shared by faceted parts of an ordinary compound.
 * Derived patches stay outside the world snapshot. Pairs are cached by
 * immutable records so edits and restores invalidate them automatically. */
import { convexHull3D } from '@danielsimonjr/mathts-functions';
import type { ColliderRecord, ColliderHandle, World } from '@danielsimonjr/physjs-core';
import { makePose, pointToLocal, pointToWorld, directionToLocal, directionToWorld } from './pose';
import { add, cross, dot, length, scale, sub, unit, type Vec } from './vector';

interface Plane {
  normal: number[];
  distance: number;
}
interface Part {
  points: number[][];
  planes: Plane[];
  radius: number;
}
interface Patch {
  plane: Plane;
  neighbor: Part;
  tolerance: number;
}
/** Collider record with optional surface patches. */
export type SurfaceRecord = ColliderRecord & { readonly patches?: readonly Patch[] };
const parts = new WeakMap<ColliderRecord, Part>();
const overlaps = new WeakMap<ColliderRecord, WeakMap<ColliderRecord, Patch[]>>();
const zero = [0, 0, 0];
const identity = [1, 0, 0, 0];

function geometry(c: ColliderRecord): Part {
  const saved = parts.get(c);
  if (saved) return saved;
  const s = c.shape;
  let points: number[][];
  if (s.type === 'rectangle' || s.type === 'box') {
    const h = s.halfExtents;
    const corners = [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ];
    points = (h.length === 2 ? [0] : [-1, 1]).flatMap((z) =>
      corners.map(([x, y]) => [x! * h[0]!, y! * h[1]!, z * (h[2] ?? 0)])
    );
  } else if (s.type === 'polygon' || s.type === 'convexPolyhedron') {
    points = s.vertices.map((p) => [p[0]!, p[1]!, p[2] ?? 0]);
  } else throw new RangeError('unsupported internal face geometry');
  const radius = points.reduce((r, p) => Math.max(r, length(p)), 0);
  const planes: Plane[] = [];
  if (s.type === 'rectangle' || s.type === 'polygon') {
    points.forEach((p, i) => {
      const d = sub(points[(i + 1) % points.length]!, p);
      const normal = unit([d[1]!, -d[0]!, 0])!;
      planes.push({ normal, distance: dot(normal, p) });
    });
  } else {
    for (const [i, j, k] of convexHull3D(points.map((p) => scale(p, 1 / radius)))) {
      const a = points[i]!;
      const normal = unit(cross(sub(points[j]!, a), sub(points[k]!, a)))!;
      // A triangulated flat face only needs one supporting plane.
      if (!planes.some((q) => length(sub(q.normal, normal)) < 1e-11))
        planes.push({ normal, distance: dot(normal, a) });
    }
  }
  const part = { points, planes, radius };
  parts.set(c, part);
  return part;
}

function relative(a: ColliderRecord, b: ColliderRecord, part: Part): Part {
  const frame = makePose(zero, a.rotation ?? identity);
  const other = makePose(sub(b.offset ?? zero, a.offset ?? zero), b.rotation ?? identity);
  const offset = pointToLocal(frame, other.position);
  return {
    radius: part.radius,
    points: part.points.map((p) => pointToLocal(frame, pointToWorld(other, p))),
    planes: part.planes.map((p) => {
      const normal = directionToLocal(frame, directionToWorld(other, p.normal));
      return { normal, distance: p.distance + dot(normal, offset) };
    }),
  };
}

function onFace(part: Part, plane: Plane, tol: number) {
  return part.points.filter((p) => Math.abs(dot(plane.normal, p) - plane.distance) <= tol);
}

// A single shared vertex or edge must not mask a ledge. In the common
// plane the projected half-space normals include all separating axes of
// both convex faces. In 2D this reduces to a single interval overlap.
function sharesArea(a: Part, b: Part, plane: Plane, tol: number) {
  const A = onFace(a, plane, tol),
    B = onFace(b, plane, tol);
  if (A.length < 2 || B.length < 2) return false;
  for (const { normal } of [...a.planes, ...b.planes]) {
    const axis = unit(sub(normal, scale(plane.normal, dot(plane.normal, normal))), 1e-10);
    if (!axis) continue;
    const left = A.map((p) => dot(p, axis)),
      right = B.map((p) => dot(p, axis));
    if (
      Math.min(Math.max(...left), Math.max(...right)) -
        Math.max(Math.min(...left), Math.min(...right)) <=
      tol
    )
      return false;
  }
  return true;
}

function patchesFor(c: ColliderRecord, other: ColliderRecord) {
  const a = geometry(c),
    part = geometry(other);
  const tolerance = 1e-10 * Math.max(a.radius, part.radius);
  if (length(sub(c.offset ?? zero, other.offset ?? zero)) > a.radius + part.radius + tolerance)
    return [];
  let cache = overlaps.get(c);
  if (!cache) {
    cache = new WeakMap();
    overlaps.set(c, cache);
  }
  const existing = cache.get(other);
  if (existing) return existing;
  const b = relative(c, other, part);
  const patches: Patch[] = [];
  for (const plane of a.planes) {
    if (
      !b.planes.some(
        (q) =>
          length(add(q.normal, plane.normal)) < 1e-10 &&
          Math.abs(q.distance + plane.distance) <= tolerance
      )
    )
      continue;
    if (sharesArea(a, b, plane, tolerance)) patches.push({ plane, neighbor: b, tolerance });
  }
  cache.set(other, patches);
  return patches;
}

function sameMasks(a: ColliderRecord, b: ColliderRecord) {
  if (a.activeCollisionTypes !== b.activeCollisionTypes) return false;
  for (const key of ['collisionGroups', 'solverGroups'] as const) {
    for (const field of ['membership', 'filter'] as const)
      if ((a[key]?.[field] ?? 0xffffffff) !== (b[key]?.[field] ?? 0xffffffff)) return false;
  }
  return true;
}

/** Collect surface faces from the parts of a compound collider. */
export function compoundFaces(
  world: World,
  c: ColliderRecord,
  selected?: ReadonlyMap<ColliderHandle, ColliderRecord>
): SurfaceRecord {
  const patches: Patch[] = [];
  for (const other of (selected ?? world.colliders.byHandle).values()) {
    if (
      other === c ||
      other.body !== c.body ||
      !other.fixInternalEdges ||
      other.sensor ||
      other.enabled === false ||
      (c.contactSkin ?? 0) !== (other.contactSkin ?? 0) ||
      !sameMasks(c, other)
    )
      continue;
    for (const patch of patchesFor(c, other)) patches.push(patch);
  }
  return patches.length ? { ...c, patches } : c;
}

/** A genuine exterior normal is also a supporting direction for its
 * neighbor at the seam, even when the cut is oblique to the outline. */
export function coversWitness(
  patches: readonly Patch[],
  point: Vec,
  normal: Vec,
  roundoff: number
) {
  return patches.some(({ plane, neighbor, tolerance }) => {
    const tol = Math.max(roundoff, tolerance);
    if (
      Math.abs(dot(normal, plane.normal)) <= 1e-9 ||
      Math.abs(dot(plane.normal, point) - plane.distance) > tol
    )
      return false;
    if (neighbor.planes.some((p) => dot(p.normal, point) > p.distance + tol)) return false;
    const elevation = dot(normal, point);
    return neighbor.points.some((p) => dot(normal, p) > elevation + tol);
  });
}
