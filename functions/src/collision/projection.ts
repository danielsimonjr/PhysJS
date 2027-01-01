/** Closest boundaries and supporting core features in the collider frame. */
import type { NumericInput, ShapeDescriptor } from '@danielsimonjr/physjs-core';
import { halfSpaceNormal } from './half-space';
import { directionToWorld, pointToLocal, pointToWorld, type Pose } from './pose';
import { coneProfile } from './rounded-cone';
import { roundedMesh } from './rounded-hull';
import { add, cross, dot, length, neg, scale, sub, unit, type Vec } from './vector';

/** A local feature of the sharp core. Where present, interpolate the indexed
 * descriptor vertices using weights to recover the core witness. */
export interface ShapeFeature {
  readonly type: 'vertex' | 'edge' | 'face';
  readonly id: number;
  readonly vertices?: readonly number[];
  readonly weights?: readonly number[];
}

type Triple = readonly [number, number, number];

/** Nearest point on the surface even when the query is inside the solid. */
export interface SurfaceProjection {
  readonly feature: ShapeFeature;
  /** World boundary point, metres. */
  readonly point: Triple;
  /** Same boundary point in the local shape frame. */
  readonly localPoint: Triple;
  /** Outward normal, or toward the query for a two-sided sheet. */
  readonly normal: Triple;
  /** True on or inside the boundary. */
  readonly inside: boolean;
  /** Distance to the boundary in metres. */
  readonly distance: number;
  /** Negative in the interior. */
  readonly signedDistance: number;
}

interface Closest {
  q: Vec;
  gap: number;
  normal: number[];
  feature: ShapeFeature;
}
const eps = 128 * Number.EPSILON;
const face = (id: number): ShapeFeature => ({ type: 'face', id });
const vertex = (id: number): ShapeFeature => ({ type: 'vertex', id, vertices: [id], weights: [1] });
const clamp = (x: number, lo: number, hi: number) => Math.max(lo, Math.min(x, hi));

// The closest core point q determines the surface witness q + radius*n.
// On the inside, p-q points into the shape so its direction is reversed.
function witness(
  p: Vec,
  q: Vec,
  inside: boolean,
  fallback: number[],
  feature: ShapeFeature
): Closest {
  const delta = sub(p, q);
  const distance = length(delta);
  const small = distance <= eps * Math.max(...q.map(Math.abs));
  const gap = small ? 0 : inside ? -distance : distance;
  return { q, gap, normal: small ? fallback : scale(delta, 1 / gap), feature };
}

function box(p: Vec, half: NumericInput): Closest {
  const dims = half.length;
  let axis = 0;
  const gap = Array.from(half, (h, k) => Math.abs(p[k]!) - h);
  for (let k = 1; k < dims; k++) if (gap[k]! > gap[axis]!) axis = k;
  const inside = gap[axis]! <= 0;
  const q = p.map((x, k) => (k === dims ? 0 : clamp(x, -half[k]!, half[k]!)));
  const normal = [0, 0, 0];
  normal[axis] = p[axis]! < 0 ? -1 : 1;
  if (inside) q[axis] = normal[axis]! * half[axis]!;
  let fixed = 0,
    signs = 0,
    free = 0;
  for (let k = 0; k < dims; k++) {
    if (Math.abs(q[k]!) >= (1 - eps) * half[k]!) {
      fixed++;
      if (q[k]! < 0) signs |= 1 << k;
    } else free = k;
  }
  const feature: ShapeFeature =
    fixed === dims
      ? { type: 'vertex', id: signs }
      : fixed === 2
        ? { type: 'edge', id: (signs << 2) | free }
        : face(axis + (normal[axis]! < 0 ? dims : 0));
  return witness(p, q, inside, normal, feature);
}

function line(p: Vec, a: Vec, b: Vec, i: number, j: number, feature: ShapeFeature) {
  const e = sub(b, a);
  const t = clamp(dot(sub(p, a), e) / dot(e, e), 0, 1);
  if (t <= eps) return { q: a, feature: vertex(i) };
  if (t >= 1 - eps) return { q: b, feature: vertex(j) };
  return { q: add(a, scale(e, t)), feature: { ...feature, vertices: [i, j], weights: [1 - t, t] } };
}

function segment3d(p: Vec, vertices: readonly [NumericInput, NumericInput], hint?: Vec): Closest {
  const a = Array.from(vertices[0]),
    b = Array.from(vertices[1]);
  const e = unit(sub(b, a))!;
  const hit = line(p, a, b, 0, 1, { type: 'edge', id: 0 });
  const perp = hint ? unit(sub(hint, scale(e, dot(hint, e)))) : undefined;
  const fallback = perp ?? unit(cross(e, Math.abs(e[0]!) < 0.8 ? [1, 0, 0] : [0, 1, 0]))!;
  return witness(p, hit.q, false, fallback, hit.feature);
}

function polygon(p: Vec, vertices: readonly NumericInput[], hint?: Vec): Closest {
  const points = vertices.map((v) => [v[0]!, v[1]!, 0]);
  const sheet = points.length === 2;
  let inside = !sheet;
  let best: { distance: number; q: Vec; normal: number[]; feature: ShapeFeature } | undefined;
  for (let i = 0; i < (sheet ? 1 : points.length); i++) {
    const j = (i + 1) % points.length;
    const a = points[i]!,
      b = points[j]!;
    const normal = unit([b[1]! - a[1]!, a[0]! - b[0]!, 0])!;
    const height = dot(normal, sub(p, a));
    if (height > 0) inside = false;
    const back = sheet && (hint ? dot(hint, normal) < 0 : height < 0);
    const hit = line(p, a, b, i, j, face(back ? 1 : i));
    const distance = length(sub(p, hit.q));
    if (!best || distance < best.distance)
      best = { ...hit, distance, normal: back ? neg(normal) : normal };
  }
  return witness(p, best!.q, inside, best!.normal, best!.feature);
}

// Project the meridian onto the side and the end discs. Testing the
// discs separately handles samples on the axis and below the base.
function revolution(p: Vec, r: number, base: number, h: number, cone: boolean): Closest {
  const y = p[1]!,
    rho = Math.hypot(p[0]!, p[2]!);
  const u = rho ? p[0]! / rho : 1,
    v = rho ? p[2]! / rho : 0;
  const dr = cone ? -r : 0;
  const t = clamp(((rho - r) * dr + (y - base) * h) / (dr * dr + h * h), 0, 1);
  const inside = y >= base && y <= base + h && rho <= r + (dr * (y - base)) / h;
  const side: ShapeFeature =
    t <= eps
      ? { type: 'edge', id: 0 }
      : t >= 1 - eps
        ? cone
          ? { type: 'vertex', id: 0 }
          : { type: 'edge', id: 1 }
        : face(0);
  const radius = r + dr * t;
  let best = witness(
    p,
    [radius * u, base + h * t, radius * v],
    inside,
    unit([h * u, -dr, h * v])!,
    side
  );
  for (let k = 0; k < (cone ? 1 : 2); k++) {
    const q = rho <= r ? [p[0]!, base + k * h, p[2]!] : [r * u, base + k * h, r * v];
    const hit = witness(
      p,
      q,
      inside,
      [0, k ? 1 : -1, 0],
      rho >= r * (1 - eps) ? { type: 'edge', id: k } : face(1 + k)
    );
    if (Math.abs(hit.gap) < Math.abs(best.gap)) best = hit;
  }
  return best;
}

type MeshShape = Parameters<typeof roundedMesh>[0];
const meshes = new WeakMap<MeshShape, ReturnType<typeof roundedMesh>>();

// Only genuine hull edges can win over a face. A diagonal inserted while
// triangulating one planar facet has no corresponding local edge feature.
function meshPoint(p: Vec, s: MeshShape, hint?: Vec): Closest {
  let mesh = meshes.get(s);
  if (!mesh) {
    mesh = roundedMesh(s);
    meshes.set(s, mesh);
  }
  const { faces, points, edges, triangle, size } = mesh;
  const tol = eps * size;
  let inside = !triangle;
  let best: { distance: number; q: Vec; normal: number[]; feature: ShapeFeature } | undefined;
  for (const [i, { indices, normal, featureId }] of faces.entries()) {
    const a = points[indices[0]]!,
      b = points[indices[1]]!,
      c = points[indices[2]]!;
    const height = dot(sub(p, a), normal);
    if (height > 0) inside = false;
    if (triangle && (hint && s.type === 'triangle' ? dot(hint, normal) < 0 : height < 0)) continue;
    if (best && Math.abs(height) >= best.distance) continue;
    const q = sub(p, scale(normal, height));
    const area = dot(normal, cross(sub(b, a), sub(c, a)));
    const v = dot(normal, cross(sub(q, a), sub(c, a))) / area;
    const w = dot(normal, cross(sub(b, a), sub(q, a))) / area;
    const weights = [1 - v - w, v, w];
    if (weights.some((x) => x < -eps)) continue;
    best = {
      distance: Math.abs(height),
      q,
      normal,
      feature: { type: 'face', id: featureId ?? i, vertices: [...indices], weights },
    };
  }
  if (best && !triangle && faces[0]?.featureId === undefined) {
    // The first coplanar triangle identifies the entire supporting face.
    const { normal } = best;
    const id = faces.findIndex(
      (f) => dot(f.normal, normal) > 0 && length(cross(f.normal, normal)) <= eps
    );
    best.feature = { ...best.feature, id };
  }
  for (const [index, { i, j, normal, featureId }] of edges.entries()) {
    const id = triangle ? ((i + 1) % 3 === j ? i : j) : (featureId ?? index);
    const hit = line(p, points[i]!, points[j]!, i, j, { type: 'edge', id });
    const distance = length(sub(p, hit.q));
    if (
      !best ||
      distance < best.distance ||
      (best.feature.type === 'face' && length(sub(best.q, hit.q)) <= tol)
    )
      best = { ...hit, distance, normal };
  }
  if (!best) throw new RangeError('empty projection mesh');
  return witness(p, best.q, inside, best.normal, best.feature);
}

function corePoint(shape: ShapeDescriptor, p: Vec, hint?: Vec): Closest {
  switch (shape.type) {
    case 'halfSpace':
    case 'halfSpace2d': {
      const normal = halfSpaceNormal(shape);
      const gap = dot(normal, p);
      return { q: sub(p, scale(normal, gap)), normal, gap, feature: face(0) };
    }
    case 'circle':
    case 'sphere':
    case 'capsule':
    case 'capsule2d': {
      const h = 'halfHeight' in shape ? shape.halfHeight : 0;
      const center = [0, clamp(p[1]!, -h, h), 0];
      const d = sub(p, center);
      const normal = unit(d) ?? [1, 0, 0];
      return {
        q: add(center, scale(normal, shape.radius)),
        normal,
        gap: length(d) - shape.radius,
        feature: face(0),
      };
    }
    case 'box':
    case 'rectangle':
    case 'roundedRectangle':
    case 'roundedBox':
      return box(p, shape.halfExtents);
    case 'segment':
      return segment3d(p, shape.vertices, hint);
    case 'segment2d':
    case 'polygon':
    case 'roundedPolygon':
      return polygon(p, shape.vertices, hint);
    case 'cone':
    case 'roundedCone':
    case 'cylinder':
    case 'roundedCylinder': {
      const cone = shape.type === 'cone' || shape.type === 'roundedCone';
      const base =
        shape.type === 'roundedCone'
          ? -coneProfile(shape).center
          : cone
            ? -shape.halfHeight / 2
            : -shape.halfHeight;
      return revolution(p, shape.radius, base, 2 * shape.halfHeight, cone);
    }
    case 'triangle':
    case 'roundedTriangle':
    case 'convexPolyhedron':
    case 'roundedConvexPolyhedron':
      return meshPoint(p, shape, hint);
  }
}

function triple(v: Vec): Triple {
  if (!v.every(Number.isFinite)) throw new RangeError('projection outside numeric range');
  return [v[0]!, v[1]!, v[2]!];
}

/** World-space projection on a validated shape. */
export function boundaryProjection(shape: ShapeDescriptor, pose: Pose, p: Vec): SurfaceProjection {
  const local = pointToLocal(pose, p);
  const { q, feature, normal, gap } = corePoint(shape, local);
  const border = 'borderRadius' in shape ? shape.borderRadius : 0;
  const signedDistance = gap - border;
  if (!Number.isFinite(signedDistance)) throw new RangeError('projection outside numeric range');
  const localPoint = triple(border ? add(q, scale(normal, border)) : q);
  return {
    feature,
    localPoint,
    point: triple(pointToWorld(pose, localPoint)),
    normal: triple(directionToWorld(pose, normal)),
    signedDistance,
    distance: Math.abs(signedDistance),
    inside: signedDistance <= 0,
  };
}

/** Resolve the feature hit on a surface. A solid ray that starts strictly
 * inside has no boundary feature. The ray hint disambiguates sheet sides. */
export function rayFeature(shape: ShapeDescriptor, p: Vec, normal: Vec, insideStart: boolean) {
  const { feature, gap } = corePoint(shape, p, normal);
  const signedDistance = gap - ('borderRadius' in shape ? shape.borderRadius : 0);
  if (insideStart && signedDistance < -eps * Math.max(...p.map(Math.abs))) return {};
  return { feature, localPoint: triple(p) };
}
