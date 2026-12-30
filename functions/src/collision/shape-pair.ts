/** Geometry-only queries for two freely placed convex shapes. */
import {
  COLLISION_DEFAULTS,
  SHAPES,
  type NumericInput,
  type ShapeDescriptor,
} from '@danielsimonjr/physjs-core';
import { copyShape } from '../world/colliders';
import { PLANAR_VIEWS } from '../world/planar';
import { readValue } from '../world/validate';
import { isHalfSpace } from './half-space';
import { proximity, type Proximity } from './narrowphase';
import { makePose } from './pose';
import { shapeProxy, type Proxy } from './proxy';
import { rigidMotion, rigidSweep } from './rigid-sweep';
import { validateShape } from './shapes';
import { sweep } from './sweep';
import { beginSimplex, finishSimplex, type SimplexCache } from './simplex-cache';
import { add, scale, sub, type Vec } from './vector';

export { createSimplexCache, type SimplexCache, type SimplexCacheStats } from './simplex-cache';

/** Geometry and placement of a shape for a pair query. */
export interface ShapePose {
  readonly shape: ShapeDescriptor;
  /** World position, metres. Defaults to the origin. */
  readonly position?: NumericInput;
  /** [angle] in 2D or a wxyz quaternion in 3D. Defaults to identity. */
  readonly rotation?: NumericInput;
}

/** Initial pose and travel over the query interval. */
export interface ShapeMotion extends ShapePose {
  /** Linear travel of the pivot over the full interval, metres. */
  readonly displacement?: NumericInput;
  /** Total world rotation over the interval, [angle] or axis times angle in radians. */
  readonly angularDisplacement?: NumericInput;
  /** Initial centre of rotation in world coordinates. Defaults to position. */
  readonly pivot?: NumericInput;
}

/** Separation and witness data for a pair of shapes. */
export interface ShapeDistance {
  /** Unsigned distance in metres, zero on contact or penetration. */
  readonly distance: number;
  /** Signed gap in metres. A negative value gives the penetration depth with reversed sign. */
  readonly separation: number;
  /** World-space unit normal from A toward B. */
  readonly normal: number[];
  /** A witness on A, in world coordinates. */
  readonly pointA: number[];
  /** A witness on B, in world coordinates. */
  readonly pointB: number[];
}

/** Options for a convex pair distance query. */
export interface ShapeDistanceOptions {
  /** Include both sweep radii (default), or measure the underlying cores. */
  readonly useRadii?: boolean;
  /** Reuse a separating simplex across successive queries. */
  readonly cache?: SimplexCache;
}

/** Bounds and tolerances for a search for first contact. */
export interface ImpactOptions {
  /** Reuse a separating simplex across samples and successive queries. */
  readonly cache?: SimplexCache;
  /** End of the search interval in [0,1]. Defaults to one. */
  readonly maxFraction?: number;
  /** Desired non-negative gap at first approach, metres. Defaults to zero. */
  readonly targetDistance?: number;
}

/** Distance data and time fraction at the first impact. */
export interface ShapeImpact extends ShapeDistance {
  /** Fraction of the full supplied motion at the first hit. */
  readonly fraction: number;
  /** True for initial penetration beyond collision tolerance, independent of target distance. */
  readonly initialOverlap: boolean;
}

function finite(value: number[]) {
  if (!value.every(Number.isFinite)) throw new RangeError('shape query outside numeric range');
  return value;
}

function vector(dims: number, label: string, value?: NumericInput) {
  if (value === undefined) return [0, 0, 0];
  const v = readValue(label, value, { components: dims, rule: 'finite' });
  return dims === 2 ? PLANAR_VIEWS.vector.lift(v) : v;
}

function rotation(dims: number, value?: NumericInput) {
  if (value === undefined) return [1, 0, 0, 0];
  const q = readValue('rotation', value, { components: dims === 2 ? 1 : 4, rule: 'finite' });
  if (dims === 2) return PLANAR_VIEWS.angle.lift(q);
  const size = Math.max(...q.map(Math.abs));
  if (!size) throw new RangeError('rotation must be nonzero');
  return q.map((x) => x / size);
}

function pair(a: ShapePose, b: ShapePose) {
  validateShape(a.shape);
  validateShape(b.shape);
  const dims = SHAPES.find((row) => row.type === a.shape.type)!.dims;
  if (SHAPES.find((row) => row.type === b.shape.type)!.dims !== dims)
    throw new RangeError('both shapes must have the same dimension');
  if (isHalfSpace(a.shape) && isHalfSpace(b.shape))
    throw new RangeError('two half-spaces have no finite pair of witnesses');
  // Remove the common translation before taking differences of support points.
  const origin = vector(dims, 'position', a.position);
  const relative = finite(sub(vector(dims, 'position', b.position), origin));
  return {
    dims,
    origin,
    left: { shape: copyShape(a.shape), pose: makePose([0, 0, 0], rotation(dims, a.rotation)) },
    right: { shape: copyShape(b.shape), pose: makePose(relative, rotation(dims, b.rotation)) },
  };
}

function report(near: Proximity, origin: Vec, dims: number): ShapeDistance {
  const { separation } = near;
  if (!Number.isFinite(separation)) throw new RangeError('invalid shape separation');
  return {
    distance: Math.max(0, separation),
    separation,
    normal: finite(near.normal.slice(0, dims)),
    pointA: finite(add(origin, near.pointA).slice(0, dims)),
    pointB: finite(add(origin, near.pointB).slice(0, dims)),
  };
}

/** Distance and witnesses without constructing a world. Set useRadii to
 * false to measure the cores, e.g. a capsule's centre segment. */
export function shapeDistance(
  a: ShapePose,
  b: ShapePose,
  options: ShapeDistanceOptions = {}
): ShapeDistance {
  if (options.useRadii !== undefined && typeof options.useRadii !== 'boolean')
    throw new TypeError('useRadii must be boolean');
  const { left, right, dims, origin } = pair(a, b);
  const core = (p: Proxy) => (options.useRadii === false ? { ...p, radius: 0 } : p);
  const work = beginSimplex(options.cache, left.shape, right.shape);
  const result = report(
    proximity(
      core(shapeProxy(left.shape, left.pose)),
      core(shapeProxy(right.shape, right.pose)),
      work
    ),
    origin,
    dims
  );
  finishSimplex(work);
  return result;
}

/** Earliest approach of two independently translating and rotating shapes.
 * Returns undefined if the supplied motions miss over [0,maxFraction]. */
export function timeOfImpact(
  a: ShapeMotion,
  b: ShapeMotion,
  options: ImpactOptions = {}
): ShapeImpact | undefined {
  const limit = options.maxFraction === undefined ? 1 : options.maxFraction;
  const margin = options.targetDistance === undefined ? 0 : options.targetDistance;
  if (!Number.isFinite(limit) || limit < 0 || limit > 1)
    throw new RangeError('maxFraction must be in [0,1]');
  if (!Number.isFinite(margin) || margin < 0)
    throw new RangeError('targetDistance must be non-negative and finite');
  const { left, right, dims, origin } = pair(a, b);
  function motion(m: ShapeMotion, { shape, pose }: typeof left) {
    const spin =
      m.angularDisplacement === undefined
        ? undefined
        : readValue('angularDisplacement', m.angularDisplacement, {
            components: dims === 2 ? 1 : 3,
            rule: 'finite',
          });
    const pivot =
      m.pivot === undefined ? pose.position : finite(sub(vector(dims, 'pivot', m.pivot), origin));
    return rigidMotion(
      shape,
      pose,
      vector(dims, 'displacement', m.displacement),
      dims === 2 && spin ? PLANAR_VIEWS.axial.lift(spin) : spin,
      pivot
    );
  }
  const A = motion(a, left),
    B = motion(b, right);
  const work = beginSimplex(options.cache, left.shape, right.shape);
  // The fixed-orientation kernel solves in the frame translating with B.
  const turning = A.angle > 0 || B.angle > 0;
  const hit = turning
    ? rigidSweep(A, B, margin, limit, false, undefined, work)
    : sweep(
        A.shape,
        A.pose,
        finite(sub(A.move, B.move)),
        shapeProxy(B.shape, B.pose),
        margin,
        limit,
        work
      );
  if (!hit) {
    finishSimplex(work);
    return;
  }
  const { near, fraction } = hit;
  const offset = turning ? origin : add(origin, scale(B.move, fraction));
  const result = {
    ...report(near, offset, dims),
    fraction,
    initialOverlap: fraction === 0 && near.separation < -COLLISION_DEFAULTS.tolerance,
  };
  finishSimplex(work);
  return result;
}
