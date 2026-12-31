/** Shape checks, generated from the `SHAPES` catalog. */

import { convexHull2D, convexHull3D, massProperties } from '@danielsimonjr/mathts-functions';
import {
  SHAPES,
  type ConvexPolyhedronShape,
  type NumericInput,
  type PolygonShape,
  type ShapeDescriptor,
  type ShapeRecord,
  type RoundedPolygonShape,
  type RoundedTriangleShape,
  type RoundedConvexPolyhedronShape,
} from '@danielsimonjr/physjs-core';
import { readParam, readValue, rejectUnknownKeys, requireRecord } from '../world/validate';
import { roundedHullMass } from './rounded-hull-mass';
import { polygonMass } from './rounded-mass';
import { kernelOf } from './shape-kernels';

/** Each shape row with the descriptor keys it allows. */
const BY_TYPE = new Map<string, { record: ShapeRecord; keys: ReadonlySet<string> }>(
  SHAPES.map((record) => [
    record.type,
    { record, keys: new Set(['type', ...Object.keys(record.params)]) },
  ])
);

/**
 * Checks a shape against its `SHAPES` row: a known type, exactly that row's
 * parameters, every number within its rule, and the kernel's own check (a
 * polygon must be convex and counter-clockwise). Throws a `TypeError` or
 * `RangeError` naming the parameter.
 */
export function validateShape(shape: ShapeDescriptor): void {
  requireRecord('shape', shape);
  const entry = BY_TYPE.get(shape.type);
  if (entry === undefined) {
    const known = SHAPES.map((row) => row.type).join(', ');
    throw new RangeError(`shape type must be one of ${known}; got ${String(shape.type)}`);
  }
  const { record, keys } = entry;
  rejectUnknownKeys(`${record.type} shape`, shape, keys);
  for (const [name, schema] of Object.entries(record.params)) {
    const raw = (shape as unknown as Record<string, unknown>)[name];
    if (raw === undefined && schema.optional) continue;
    readParam(`${record.type}.${name}`, raw, schema);
  }
  kernelOf(shape).check?.(shape);
}

/** Translate a convex CCW core so its disc-swept polygon has centroid zero. */
export function roundedPolygon(
  vertices: RoundedPolygonShape['vertices'],
  borderRadius: number
): RoundedPolygonShape {
  const shape = { type: 'roundedPolygon', vertices, borderRadius } as const;
  validateShape(shape);
  // Work relative to a vertex to preserve precision for distant inputs.
  const local = vertices.map((v) => Array.from(v, (x, i) => x - vertices[0]![i]!));
  const { centroid } = polygonMass({ ...shape, vertices: local }, 1);
  if (!centroid.every(Number.isFinite)) throw new RangeError('invalid rounded polygon centroid');
  return { ...shape, vertices: local.map((v) => v.map((x, i) => x - centroid[i]!)) };
}

function centeredVertices(shape: RoundedTriangleShape | RoundedConvexPolyhedronShape) {
  validateShape(shape);
  const { centroidFromFirst } = roundedHullMass(shape, 1);
  const origin = shape.vertices[0]!;
  return shape.vertices.map((v) => Array.from(v, (x, k) => x - origin[k]! - centroidFromFirst[k]!));
}

/** A solid triangle centred on its sphere-swept volume, in the input orientation. */
export function roundedTriangle(
  vertices: RoundedTriangleShape['vertices'],
  borderRadius: number
): RoundedTriangleShape {
  const shape = { type: 'roundedTriangle', vertices, borderRadius } as const;
  const v = centeredVertices(shape);
  return { ...shape, vertices: [v[0]!, v[1]!, v[2]!] };
}

/** Convex hull of a point cloud with its origin translated to the rounded volume centroid. */
export function roundedConvexHull(
  vertices: RoundedConvexPolyhedronShape['vertices'],
  borderRadius: number
): RoundedConvexPolyhedronShape {
  const shape = { type: 'roundedConvexPolyhedron', vertices, borderRadius } as const;
  return { ...shape, vertices: centeredVertices(shape) };
}

function readPointCloud(
  label: string,
  points: readonly NumericInput[],
  dims: 2 | 3,
  minCount: number
) {
  if (!Array.isArray(points)) throw new TypeError(`${label} must be an array of points`);
  if (points.length < minCount)
    throw new RangeError(`${label} needs at least ${minCount} points; got ${points.length}`);
  return points.map((p, i) => readValue(`${label}[${i}]`, p, { components: dims, rule: 'finite' }));
}

/** Compute a counter-clockwise 2D convex polygon centred on its area centroid. */
export function convexPolygon(points: readonly NumericInput[]): PolygonShape {
  const raw = readPointCloud('points', points, 2, 3);
  const origin = raw[0]!;
  const local = raw.map((p) => [p[0]! - origin[0]!, p[1]! - origin[1]!]);
  let hull: number[][];
  try {
    hull = convexHull2D(local);
  } catch {
    throw new RangeError('convexPolygon requires at least three noncollinear points');
  }
  if (hull.length < 3)
    throw new RangeError('convexPolygon requires at least three noncollinear points');
  const candidate = { type: 'polygon' as const, vertices: hull };
  validateShape(candidate);
  const { centroid } = massProperties(candidate, 1);
  if (!centroid.every(Number.isFinite)) throw new RangeError('invalid convex polygon centroid');
  const centered: PolygonShape = {
    type: 'polygon',
    vertices: hull.map((v) => [v[0]! - centroid[0]!, v[1]! - centroid[1]!]),
  };
  validateShape(centered);
  return centered;
}

/** Compute a 3D outward-indexed convex hull centred on its volume centroid. */
export function convexHull(points: readonly NumericInput[]): ConvexPolyhedronShape {
  const raw = readPointCloud('points', points, 3, 4);
  const origin = raw[0]!;
  const local = raw.map((p) => [p[0]! - origin[0]!, p[1]! - origin[1]!, p[2]! - origin[2]!]);
  let faces: [number, number, number][];
  try {
    faces = convexHull3D(local);
  } catch {
    throw new RangeError('convexHull requires at least four noncoplanar points');
  }
  if (faces.length < 4)
    throw new RangeError('convexHull requires at least four noncoplanar points');
  const remap = new Map<number, number>();
  const hullVertices: number[][] = [];
  const indices: [number, number, number][] = faces.map(([i, j, k]) => {
    const mapIndex = (idx: number) => {
      let next = remap.get(idx);
      if (next === undefined) {
        next = hullVertices.length;
        remap.set(idx, next);
        hullVertices.push(local[idx]!);
      }
      return next;
    };
    return [mapIndex(i), mapIndex(j), mapIndex(k)];
  });
  const candidate = {
    type: 'convexPolyhedron' as const,
    vertices: hullVertices,
    indices,
  };
  validateShape(candidate);
  const { centroid } = massProperties(
    { type: 'convexPolyhedron', vertices: hullVertices, faces: indices },
    1
  );
  if (!centroid.every(Number.isFinite)) throw new RangeError('invalid convex hull centroid');
  const centered: ConvexPolyhedronShape = {
    type: 'convexPolyhedron',
    vertices: hullVertices.map((v) => [
      v[0]! - centroid[0]!,
      v[1]! - centroid[1]!,
      v[2]! - centroid[2]!,
    ]),
    indices,
  };
  validateShape(centered);
  return centered;
}
