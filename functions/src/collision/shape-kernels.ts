/**
 * The shape kernel table: one kernel per `SHAPES` type, 3-D (`kernels.ts`) and
 * 2-D (`kernels2d.ts`). The mapped type makes the compiler require every row.
 */

import type { ShapeDescriptor, ShapeType } from '@danielsimonjr/physjs-core';
import { BOX_KERNEL, CAPSULE_KERNEL, SPHERE_KERNEL, type ShapeKernel } from './kernels';
import { TRIANGLE_KERNEL, SEGMENT_KERNEL, SEGMENT3D_KERNEL } from './surface-kernels';
import { HALF_SPACE_KERNEL } from './half-space';
import { HULL_KERNEL } from './hull';
import { ROUND_KERNEL } from './round';
import { ROUNDED_HULL_KERNEL } from './rounded-hull';
import { ROUNDED_CONE_KERNEL } from './rounded-cone';
import { ROUNDED_KERNELS } from './rounded';
import { KERNELS_2D } from './kernels2d';

/** One kernel per `SHAPES` type. */
export const SHAPE_KERNELS: {
  readonly [T in ShapeType]: ShapeKernel<ShapeDescriptor & { type: T }>;
} = {
  halfSpace: HALF_SPACE_KERNEL,
  halfSpace2d: HALF_SPACE_KERNEL,
  cylinder: ROUND_KERNEL,
  cone: ROUND_KERNEL,
  triangle: TRIANGLE_KERNEL,
  segment: SEGMENT3D_KERNEL,
  segment2d: SEGMENT_KERNEL,
  convexPolyhedron: HULL_KERNEL,
  sphere: SPHERE_KERNEL,
  capsule: CAPSULE_KERNEL,
  box: BOX_KERNEL,
  ...KERNELS_2D,
  ...ROUNDED_KERNELS,
  roundedCone: ROUNDED_CONE_KERNEL,
  roundedConvexPolyhedron: ROUNDED_HULL_KERNEL,
  roundedTriangle: ROUNDED_HULL_KERNEL,
};

/** The kernel of a shape, typed for that shape. */
export const kernelOf = (shape: ShapeDescriptor): ShapeKernel<ShapeDescriptor> =>
  SHAPE_KERNELS[shape.type] as ShapeKernel<ShapeDescriptor>;
