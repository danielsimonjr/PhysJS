/** Two-sided triangles and solid 3D hulls swept by a sphere. */
import {
  COLLISION_DEFAULTS,
  type ConvexPolyhedronShape,
  type TriangleShape,
  type RoundedConvexPolyhedronShape,
  type RoundedTriangleShape,
} from '@danielsimonjr/physjs-core';
import type { ShapeKernel } from './kernels';
import { HULL_KERNEL, hullPerimeter, hullTriangles, checkHullIndices } from './hull';
import { offsetRay } from './offset-ray';
import { cross, dot, length, scale, sub, unit, type Vec } from './vector';

/** Convex hull with a rounded boundary. */
export type RoundedHull = RoundedTriangleShape | RoundedConvexPolyhedronShape;

interface Face {
  featureId?: number;
  indices: [number, number, number];
  normal: number[];
}
interface Edge {
  featureId?: number;
  i: number;
  j: number;
  normal: number[];
  tangent: number[];
  angle: number;
}

/**
 * Outward facets, real edges and the outward normals along each swept arc.
 * The two sides of a triangle form one closed mesh with three semicircles.
 */
export function roundedMesh(shape: RoundedHull | TriangleShape | ConvexPolyhedronShape) {
  const triangle = shape.type === 'roundedTriangle' || shape.type === 'triangle';
  if (triangle && shape.vertices.length !== 3)
    throw new RangeError('roundedTriangle requires exactly three vertices');
  const points = shape.vertices.map((p) => Array.from(p));
  const relative = points.map((p) => sub(p, points[0]!));
  const size = relative.reduce((a, p) => Math.max(a, length(p)), 0);
  if (!(size > 0 && Number.isFinite(size))) throw new RangeError('invalid rounded core size');
  const normalized = relative.map((p) => scale(p, 1 / size));
  let triangles: [number, number, number][];
  if (triangle)
    triangles = [
      [0, 1, 2],
      [0, 2, 1],
    ];
  else {
    try {
      triangles = hullTriangles(shape, normalized);
    } catch {
      throw new RangeError('roundedConvexPolyhedron requires a noncoplanar hull');
    }
    if (triangles.length < 4) throw new RangeError('expected a closed convex hull');
  }
  const ordered = !triangle && shape.indices !== undefined;
  const pending = new Map<string, { normal: number[]; id: number }>();
  let edgeCount = 0;
  const edges: Edge[] = [];
  const vertices = new Set<number>();
  const faces: Face[] = triangles.map((indices) => {
    const a = normalized[indices[0]]!,
      b = normalized[indices[1]]!,
      c = normalized[indices[2]]!;
    const normal = unit(cross(sub(b, a), sub(c, a)), 64 * Number.EPSILON);
    if (!normal) throw new RangeError('rounded core has a degenerate face');
    for (let k = 0; k < 3; k++) {
      const i = indices[k]!,
        j = indices[(k + 1) % 3]!;
      vertices.add(i);
      const mate = pending.get(j + ':' + i);
      if (!mate) {
        pending.set(i + ':' + j, { normal, id: edgeCount++ });
        continue;
      }
      pending.delete(j + ':' + i);
      const angle = triangle
        ? Math.PI
        : Math.atan2(length(cross(normal, mate.normal)), dot(normal, mate.normal));
      // A triangulation diagonal inside a flat face has no swept sector.
      if (angle <= 64 * Number.EPSILON) continue;
      const tangent = unit(cross(sub(points[j]!, points[i]!), normal))!;
      edges.push({ i, j, normal, tangent, angle, ...(ordered && { featureId: mate.id }) });
    }
    return { indices, normal };
  });
  if (pending.size) throw new RangeError('rounded convex hull has an open edge');
  if (ordered) {
    // Coplanar neighbours form a single facet. Their internal diagonals
    // retain edge slots but can never be returned as geometric edges.
    const normals: number[][] = [];
    for (const face of faces) {
      let id = normals.findIndex(
        (n) => dot(n, face.normal) > 0 && length(cross(n, face.normal)) <= 64 * Number.EPSILON
      );
      if (id < 0) id = normals.push(face.normal) - 1;
      face.featureId = id;
    }
  }
  return { triangle, points, faces, edges, vertices, size };
}

type Mesh = ReturnType<typeof roundedMesh>;

/** Sample minus its closest point on the core. A face-interior projection
 * is conclusive. Otherwise an outside sample must project onto an edge. */
function residual(mesh: Mesh, p: Vec) {
  const { faces, edges, points, triangle } = mesh;
  let inside = !triangle;
  for (const { indices, normal } of faces) {
    const dist = dot(sub(p, points[indices[0]]!), normal);
    if (dist < 0) continue;
    if (dist > 0) inside = false;
    if (
      indices.every((index, k) => {
        const v = points[index]!,
          w = points[indices[(k + 1) % 3]!]!;
        return dot(cross(sub(w, v), sub(p, v)), normal) >= 0;
      })
    )
      return scale(normal, dist);
  }
  if (inside) return [0, 0, 0];
  let best = [0, 0, 0],
    squared = Infinity;
  for (const { i, j } of edges) {
    const a = points[i]!,
      e = sub(points[j]!, a);
    const q = sub(p, a);
    const t = Math.max(0, Math.min(1, dot(q, e) / dot(e, e)));
    const delta = sub(q, scale(e, t));
    const distance = dot(delta, delta);
    if (distance < squared) {
      best = delta;
      squared = distance;
    }
  }
  return best;
}

const core = (s: RoundedHull) => ({ type: 'convexPolyhedron', vertices: s.vertices }) as const;

export const ROUNDED_HULL_KERNEL: ShapeKernel<RoundedHull> = {
  /** Validate the hull and its rounding geometry. */
  check(s) {
    if (s.type === 'roundedConvexPolyhedron') checkHullIndices(s);
    roundedMesh(s);
  },
  radius: (s) => s.borderRadius,
  support: (s, d) => HULL_KERNEL.support(core(s), d),
  halfExtents: (s) => HULL_KERNEL.halfExtents(core(s)).map((x) => x + s.borderRadius),
  /** Select the supporting feature of the rounded hull. */
  feature(s, d) {
    const { points, vertices, faces, size } = roundedMesh(s);
    const aligned = faces.reduce((a, b) => (dot(a.normal, d) > dot(b.normal, d) ? a : b)).normal;
    const axis = dot(aligned, d) >= 1 - COLLISION_DEFAULTS.featureAlignment ** 2 / 2 ? aligned : d;
    const height = dot(HULL_KERNEL.support(core(s), axis), axis);
    const face = [...vertices]
      .map((i) => points[i]!)
      .filter((p) => height - dot(axis, p) <= size * COLLISION_DEFAULTS.tolerance);
    if (face.length <= 2) return face;
    return hullPerimeter(face, axis);
  },
  /** Intersect a ray with the rounded mesh. */
  raycast(s, o, d) {
    const mesh = roundedMesh(s);
    return offsetRay(o, d, ROUNDED_HULL_KERNEL.halfExtents(s), s.borderRadius, (p) =>
      residual(mesh, p)
    );
  },
};
