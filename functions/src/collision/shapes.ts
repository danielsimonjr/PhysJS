/** Shape checks, generated from the `SHAPES` catalog. */

import {
  SHAPES,
  type ShapeDescriptor,
  type ShapeRecord,
  type RoundedPolygonShape,
} from '@danielsimonjr/physjs-core';
import { readParam, rejectUnknownKeys, requireRecord } from '../world/validate';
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
    readParam(
      `${record.type}.${name}`,
      (shape as unknown as Record<string, unknown>)[name],
      schema
    );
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
