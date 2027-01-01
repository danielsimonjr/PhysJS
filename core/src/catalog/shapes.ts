/**
 * Collision shapes, as data: one record per shape type with its parameter
 * schema. Names and parameters follow fourJS's `CollisionShape` union.
 *
 * Mass properties use MathTS and analytic integrals for rounded solids.
 * Shape kernels supply support, bounds, features and ray tests.
 */

import type { CollisionCoreName } from './collision-cores';
import { deepFreeze } from './freeze';
import type { ValueRule } from './value-rules';

/** Schema of one shape parameter. */
export interface ShapeParamRecord {
  /** Omit this parameter to use the kernel default. */
  readonly optional?: boolean;
  /** Numbers in the parameter. */
  readonly components: number;
  /** The parameter is a plain number instead of an array. */
  readonly scalar?: boolean;
  /** Rule every component must satisfy. */
  readonly rule: ValueRule;
  /** The parameter is a list of at least `min` points of `components` numbers each. */
  readonly points?: { readonly min: number };
}

/** One shape type. */
export interface ShapeRecord {
  /** The fourJS shape `type`. */
  readonly type: string;
  /** World dimension the shape belongs to. */
  readonly dims: number;
  /** A surface has no finite mass integral and contributes no mass. */
  readonly surface?: boolean;
  /** Collision core swept by the shape's radius: one of `COLLISION_CORES`. */
  readonly core: CollisionCoreName;
  /** Parameters, keyed by their descriptor field name. */
  readonly params: Readonly<Record<string, ShapeParamRecord>>;
}

/**
 * Every shape type. Lengths are metres; a capsule's axis is local +Y. The 2-D
 * shapes (MathTS `massProperties` names) live in `dims: 2` worlds; a polygon is
 * convex, counter-clockwise and centred on its centroid.
 */
const roundParams = {
  radius: { components: 1, scalar: true, rule: 'positive' },
  halfHeight: { components: 1, scalar: true, rule: 'positive' },
} as const;

const hullIndices = { components: 3, rule: 'finite', points: { min: 4 }, optional: true } as const;
const borderRadius = { components: 1, scalar: true, rule: 'positive' } as const;

export const SHAPES = deepFreeze([
  { type: 'cylinder', dims: 3, core: 'polytope', params: roundParams },
  { type: 'cone', dims: 3, core: 'polytope', params: roundParams },
  {
    type: 'convexPolyhedron',
    dims: 3,
    core: 'polytope',
    params: {
      vertices: { components: 3, rule: 'finite', points: { min: 4 } },
      indices: hullIndices,
    },
  },
  {
    type: 'sphere',
    dims: 3,
    core: 'point',
    params: { radius: { components: 1, scalar: true, rule: 'positive' } },
  },
  {
    type: 'box',
    dims: 3,
    core: 'polytope',
    params: { halfExtents: { components: 3, rule: 'positive' } },
  },
  {
    type: 'capsule',
    dims: 3,
    core: 'segment',
    params: {
      radius: { components: 1, scalar: true, rule: 'positive' },
      halfHeight: { components: 1, scalar: true, rule: 'positive' },
    },
  },
  {
    type: 'circle',
    dims: 2,
    core: 'point',
    params: { radius: { components: 1, scalar: true, rule: 'positive' } },
  },
  {
    type: 'rectangle',
    dims: 2,
    core: 'polytope',
    params: { halfExtents: { components: 2, rule: 'positive' } },
  },
  {
    type: 'capsule2d',
    dims: 2,
    core: 'segment',
    params: {
      radius: { components: 1, scalar: true, rule: 'positive' },
      halfHeight: { components: 1, scalar: true, rule: 'positive' },
    },
  },
  {
    type: 'polygon',
    dims: 2,
    core: 'polytope',
    params: { vertices: { components: 2, rule: 'finite', points: { min: 3 } } },
  },
  {
    type: 'roundedBox',
    dims: 3,
    core: 'polytope',
    params: { halfExtents: { components: 3, rule: 'positive' }, borderRadius },
  },
  {
    type: 'roundedCylinder',
    dims: 3,
    core: 'polytope',
    params: { ...roundParams, borderRadius },
  },
  {
    type: 'roundedCone',
    dims: 3,
    core: 'polytope',
    params: { ...roundParams, borderRadius },
  },
  {
    type: 'roundedTriangle',
    dims: 3,
    core: 'polytope',
    params: { vertices: { components: 3, rule: 'finite', points: { min: 3 } }, borderRadius },
  },
  {
    type: 'roundedConvexPolyhedron',
    dims: 3,
    core: 'polytope',
    params: {
      vertices: { components: 3, rule: 'finite', points: { min: 4 } },
      indices: hullIndices,
      borderRadius,
    },
  },
  {
    type: 'roundedRectangle',
    dims: 2,
    core: 'polytope',
    params: { halfExtents: { components: 2, rule: 'positive' }, borderRadius },
  },
  {
    type: 'roundedPolygon',
    dims: 2,
    core: 'polytope',
    params: { vertices: { components: 2, rule: 'finite', points: { min: 3 } }, borderRadius },
  },
  {
    type: 'triangle',
    dims: 3,
    surface: true,
    core: 'polytope',
    params: { vertices: { components: 3, rule: 'finite', points: { min: 3 } } },
  },
  {
    type: 'segment',
    dims: 3,
    surface: true,
    core: 'segment',
    params: { vertices: { components: 3, rule: 'finite', points: { min: 2 } } },
  },
  {
    type: 'segment2d',
    dims: 2,
    surface: true,
    core: 'segment',
    params: { vertices: { components: 2, rule: 'finite', points: { min: 2 } } },
  },
  {
    type: 'halfSpace',
    dims: 3,
    core: 'halfSpace',
    surface: true,
    params: { normal: { components: 3, rule: 'finite' } },
  },
  {
    type: 'halfSpace2d',
    dims: 2,
    core: 'halfSpace',
    surface: true,
    params: { normal: { components: 2, rule: 'finite' } },
  },
] as const satisfies readonly ShapeRecord[]);

/** A shape type name: one of {@link SHAPES}. */
export type ShapeType = (typeof SHAPES)[number]['type'];
