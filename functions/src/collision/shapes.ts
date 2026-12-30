/** Shape checks, generated from the `SHAPES` catalog. */

import {
  SHAPES,
  type ShapeDescriptor,
  type ShapeRecord,
  type RoundedPolygonShape,
  type RoundedTriangleShape,
  type RoundedConvexPolyhedronShape,
} from '@danielsimonjr/physjs-core';
import { readParam, rejectUnknownKeys, requireRecord } from '../world/validate';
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
