/** Geometry-only queries for two freely placed convex shapes. */
import {
  COLLISION_DEFAULTS,
  SHAPES,
  type NumericInput,
  type ShapeDescriptor,
} from '@danielsimonjr/physjs-core';
import { curvedMotion, type MotionTangents } from './cubic-motion';
import type { MotionTrajectory } from './prescribed-motion';
export type { MotionProfile, MotionTrajectory, MotionWaypoint } from './prescribed-motion';
export type { MotionTangents } from './cubic-motion';
import { copyShape } from '../world/colliders';
import { PLANAR_VIEWS } from '../world/planar';
import { readValue } from '../world/validate';
import { isHalfSpace } from './half-space';
import { proximity, type Proximity } from './narrowphase';
import {
  checkRayOptions,
  normalizeRay,
  rayOnPose,
  type SurfaceRayHit,
  type SurfaceRayOptions,
} from './local-ray';
import { makePose, pointToLocal, directionToLocal, type Pose } from './pose';
import { boundaryProjection, type SurfaceProjection } from './projection';
import { shapeProxy, type Proxy } from './proxy';
import { blendMotion, rigidMotion, rigidSweep, sample } from './rigid-sweep';
import { rotationCurve } from './rotation-curve';
import { checkLinearSlop, sweepTarget } from './sweep-target';
import { validateShape } from './shapes';
import { sweep } from './sweep';
import { beginSimplex, finishSimplex, type SimplexCache } from './simplex-cache';
import { add, length, neg, scale, sub, type Vec } from './vector';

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
  /** Prescribed offsets from the constant-rate path. Exclusive with tangents and endRotation. */
  readonly trajectory?: MotionTrajectory;
  /** Optional Hermite endpoint derivatives. Exclusive with endRotation. */
  readonly tangents?: MotionTangents;
  /** Linear travel of the pivot over the full interval, metres. */
  readonly displacement?: NumericInput;
  /** Total world rotation over the interval, [angle] or axis times angle in radians. */
  readonly angularDisplacement?: NumericInput;
  /** Absolute final orientation for normalized linear interpolation. Exclusive with angularDisplacement. */
  readonly endRotation?: NumericInput;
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
  /** Return an initial touch or penetration even when stationary or separating. Default true.
   * When false, overlap sampling can miss a separation and return within 1/64 of a
   * sweep interval. For relative translation the gap is at most acceleration * step^2 / 8.
   */
  readonly stopAtPenetration?: boolean;
  /** Reuse a separating simplex across samples and successive queries. */
  readonly cache?: SimplexCache;
  /** End of the search interval in [0,1]. Defaults to one. */
  readonly maxFraction?: number;
  /** Desired non-negative gap at first approach, metres. Defaults to zero. */
  readonly targetDistance?: number;
  /** Box-style core clearance in metres, typically 0.005. Exclusive with targetDistance. */
  readonly linearSlop?: number;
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

function rotation(dims: number, value?: NumericInput, label = 'rotation') {
  if (value === undefined) return [1, 0, 0, 0];
  const q = readValue(label, value, { components: dims === 2 ? 1 : 4, rule: 'finite' });
  if (dims === 2) return PLANAR_VIEWS.angle.lift(q);
  const size = Math.max(...q.map(Math.abs));
  if (!size) throw new RangeError(label + ' must be nonzero');
  return q.map((x) => x / size);
}

/** Hit on an independently placed shape with the ray parameter at contact. */
export interface ShapeRayHit extends SurfaceRayHit {
  /** Parameter t of origin + direction * t. */
  readonly timeOfImpact: number;
}

/** Intersect an independently placed shape without creating a world. Direction
 * can be a velocity or displacement. The limit bounds the ray parameter. */
export function castRayOnShape(
  target: ShapePose,
  origin: NumericInput,
  direction: NumericInput,
  maxTimeOfImpact = Infinity,
  options?: SurfaceRayOptions
): ShapeRayHit | undefined {
  validateShape(target.shape);
  checkRayOptions(options);
  const dims = SHAPES.find((row) => row.type === target.shape.type)!.dims;
  const pose = makePose(vector(dims, 'position', target.position), rotation(dims, target.rotation));
  const read = (name: string, v: NumericInput) => {
    const value = readValue(name, v, { components: dims, rule: 'finite' });
    return dims === 2 ? PLANAR_VIEWS.vector.lift(value) : value;
  };
  const o = read('origin', origin);
  const { direction: d, speed } = normalizeRay(read('direction', direction));
  if (!(typeof maxTimeOfImpact === 'number' && maxTimeOfImpact >= 0))
    throw new RangeError('maxTimeOfImpact must be non-negative');
  const hit = rayOnPose(copyShape(target.shape), pose, o, d, Infinity, options)?.hit;
  if (!hit) return;
  const timeOfImpact = hit.distance / speed;
  if (!Number.isFinite(timeOfImpact) || timeOfImpact > maxTimeOfImpact) return;
  return { ...hit, timeOfImpact };
}

/** Project onto a placed shape boundary without a world. Point and normal
 * results use world xyz even for planar shapes, like scene projections. */
export function projectPointOnShape(target: ShapePose, point: NumericInput): SurfaceProjection {
  validateShape(target.shape);
  const dims = SHAPES.find((row) => row.type === target.shape.type)!.dims;
  const pose = makePose(vector(dims, 'position', target.position), rotation(dims, target.rotation));
  const p = readValue('point', point, { components: dims, rule: 'finite' });
  return boundaryProjection(
    copyShape(target.shape),
    pose,
    dims === 2 ? PLANAR_VIEWS.vector.lift(p) : p
  );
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
  const { near, origin, dims, work } = measure(a, b, options);
  const result = report(near, origin, dims);
  finishSimplex(work);
  return result;
}

function measure(a: ShapePose, b: ShapePose, options: ShapeDistanceOptions) {
  if (options.useRadii !== undefined && typeof options.useRadii !== 'boolean')
    throw new TypeError('useRadii must be boolean');
  const { left, right, dims, origin } = pair(a, b);
  const core = (p: Proxy) => (options.useRadii === false ? { ...p, radius: 0 } : p);
  const work = beginSimplex(options.cache, left.shape, right.shape);
  const near = proximity(
    core(shapeProxy(left.shape, left.pose)),
    core(shapeProxy(right.shape, right.pose)),
    work
  );
  return { near, origin, dims, work, left, right };
}

/** Both witnesses in their own shape frames as well as the shared world frame. */
export interface ShapeContact extends ShapeDistance {
  readonly localPointA: number[];
  readonly localPointB: number[];
  readonly localNormalA: number[];
  readonly localNormalB: number[];
}

function localWitnesses(near: Proximity, a: Pose, b: Pose, dims: number, ratio = 1) {
  const trim = (p: number[]) => finite((ratio === 1 ? p : scale(p, ratio)).slice(0, dims));
  return {
    localPointA: trim(pointToLocal(a, near.pointA)),
    localPointB: trim(pointToLocal(b, near.pointB)),
    localNormalA: trim(directionToLocal(a, near.normal)),
    localNormalB: trim(directionToLocal(b, neg(near.normal))),
  };
}

/** Return the closest contact within prediction metres, including penetrating
 * pairs. Both shapes may come directly from getColliderPose. */
export function shapeContact(
  a: ShapePose,
  b: ShapePose,
  prediction = 0,
  options: ShapeDistanceOptions = {}
): ShapeContact | undefined {
  if (!Number.isFinite(prediction) || prediction < 0)
    throw new RangeError('invalid contact prediction');
  const { near, left, right, dims, origin, work } = measure(a, b, options);
  const result = report(near, origin, dims);
  const hit =
    near.separation <= prediction
      ? { ...result, ...localWitnesses(near, left.pose, right.pose, dims) }
      : undefined;
  finishSimplex(work);
  return hit;
}

/** A placed shape translating at a fixed world velocity in metres per second. */
export interface TranslatingShape extends ShapePose {
  /** Defaults to zero. */
  readonly velocity?: NumericInput;
}

/** Controls a cast between two shapes with constant velocities. */
export interface PairCastOptions extends Pick<
  ImpactOptions,
  'cache' | 'targetDistance' | 'stopAtPenetration'
> {
  /** End of the closed search interval in seconds. Defaults to one. */
  readonly maxTimeOfImpact?: number;
  /** Control stationary casts and local witness lengths in initial ball overlaps.
   * Default surface preserves geometric witnesses and unit normals. */
  readonly convention?: 'surface' | 'rapier';
}

/** World contact and the two local surface points and outward normals at impact. */
export interface PairCastHit extends ShapeContact {
  readonly timeOfImpact: number;
  readonly initialOverlap: boolean;
}

function initialStop(value: boolean | undefined) {
  if (value !== undefined && typeof value !== 'boolean')
    throw new TypeError('stopAtPenetration must be boolean');
  return value ?? true;
}

/**
 * Sweep two fixed-orientation shapes with independent velocities. The sweep
 * parameter is seconds, so a long horizon does not scale the velocities.
 * Compute local witnesses in B's translating frame before adding a large
 * world offset, preserving sub-coordinate features on distant bodies.
 */
export function castShapePair(
  a: TranslatingShape,
  b: TranslatingShape,
  options: PairCastOptions = {}
): PairCastHit | undefined {
  const { maxTimeOfImpact: limit = 1, targetDistance: margin = 0 } = options;
  if (!Number.isFinite(limit) || limit < 0)
    throw new RangeError('maxTimeOfImpact must be non-negative and finite');
  if (!Number.isFinite(margin) || margin < 0)
    throw new RangeError('targetDistance must be non-negative and finite');
  const stop = initialStop(options.stopAtPenetration);
  const { left, right, dims, origin } = pair(a, b);
  const convention = options.convention === undefined ? 'surface' : options.convention;
  if (convention !== 'surface' && convention !== 'rapier')
    throw new TypeError('unknown pair cast convention');
  const vb = vector(dims, 'velocity', b.velocity);
  const relative = finite(sub(vector(dims, 'velocity', a.velocity), vb));
  const work = beginSimplex(options.cache, left.shape, right.shape);
  const hit = sweep(
    left.shape,
    left.pose,
    relative,
    shapeProxy(right.shape, right.pose),
    margin,
    limit,
    work
  );
  const ball = (s: ShapeDescriptor) => s.type === 'circle' || s.type === 'sphere';
  const radii =
    ball(left.shape) && ball(right.shape) ? left.shape.radius + right.shape.radius : undefined;
  // A stationary support-map cast in Rapier does not test overlap. The
  // dedicated ball solver does. Shape distance always tests geometry.
  const stationary =
    convention === 'rapier' &&
    radii === undefined &&
    !isHalfSpace(left.shape) &&
    !isHalfSpace(right.shape) &&
    !relative.some(Boolean);
  if (!hit || stationary || (!stop && hit.fraction === 0 && hit.closing <= 0)) {
    finishSimplex(work);
    return;
  }
  const { near, fraction: time } = hit;
  const placed = { ...left.pose, position: scale(relative, time) };
  // The analytic ball cast reports the centre displacement divided by
  // the requested centre distance, even inside the initial exclusion zone.
  // Limit this convention to the local fields. World values stay geometric.
  const ratio =
    convention === 'rapier' && time === 0 && radii !== undefined
      ? length(right.pose.position) / (radii + margin)
      : 1;
  const result = {
    ...report(near, add(origin, scale(vb, time)), dims),
    timeOfImpact: time,
    initialOverlap: time === 0 && near.separation < -COLLISION_DEFAULTS.tolerance,
    ...localWitnesses(near, placed, right.pose, dims, ratio),
  };
  finishSimplex(work);
  return result;
}

function motion(
  m: ShapeMotion,
  { shape, pose }: ReturnType<typeof pair>['left'],
  dims: number,
  origin: Vec
) {
  if (m.angularDisplacement !== undefined && m.endRotation !== undefined)
    throw new RangeError('supply endRotation or angularDisplacement, only one is allowed');
  const spin =
    m.angularDisplacement === undefined
      ? undefined
      : readValue('angularDisplacement', m.angularDisplacement, {
          components: dims === 2 ? 1 : 3,
          rule: 'finite',
        });
  const pivot =
    m.pivot === undefined ? pose.position : finite(sub(vector(dims, 'pivot', m.pivot), origin));
  const base = rigidMotion(
    shape,
    pose,
    vector(dims, 'displacement', m.displacement),
    dims === 2 && spin ? PLANAR_VIEWS.axial.lift(spin) : spin,
    pivot
  );
  if (m.tangents !== undefined || m.trajectory !== undefined) {
    if (m.endRotation !== undefined)
      throw new RangeError('trajectory or tangents cannot be combined with endRotation');
    return curvedMotion(base, dims, m.tangents, m.trajectory);
  }
  if (m.endRotation === undefined) return base;
  return blendMotion(
    base,
    rotationCurve(pose, rotation(dims, m.endRotation, 'endRotation'), dims === 2)
  );
}

/** Evaluate shape origin and orientation along the same path as timeOfImpact. */
export function sampleShapeMotion(m: ShapeMotion, fraction: number) {
  if (!Number.isFinite(fraction) || fraction < 0 || fraction > 1)
    throw new RangeError('fraction must be in [0,1]');
  validateShape(m.shape);
  const dims = SHAPES.find((row) => row.type === m.shape.type)!.dims;
  const origin = vector(dims, 'position', m.position);
  const left = { shape: copyShape(m.shape), pose: makePose([0, 0, 0], rotation(dims, m.rotation)) };
  const path = motion(m, left, dims, origin);
  // A centred sphere does not rotate geometrically, but its frame does.
  const pose = sample(path.angle ? path : { ...path, angle: length(path.spin) }, fraction).proxy
    .pose!;
  return {
    position: finite(add(origin, pose.position).slice(0, dims)),
    rotation: finite(dims === 2 ? PLANAR_VIEWS.angle.project(pose.rotation) : [...pose.rotation]),
  };
}

/** Earliest approach of two independently translating and rotating shapes.
 * Returns undefined if the supplied motions miss over [0,maxFraction]. */
export function timeOfImpact(
  a: ShapeMotion,
  b: ShapeMotion,
  options: ImpactOptions = {}
): ShapeImpact | undefined {
  const stop = initialStop(options.stopAtPenetration);
  const limit = options.maxFraction === undefined ? 1 : options.maxFraction;
  const margin = options.targetDistance === undefined ? 0 : options.targetDistance;
  if (!Number.isFinite(limit) || limit < 0 || limit > 1)
    throw new RangeError('maxFraction must be in [0,1]');
  if (!Number.isFinite(margin) || margin < 0)
    throw new RangeError('targetDistance must be non-negative and finite');
  const { left, right, dims, origin } = pair(a, b);
  checkLinearSlop(options.linearSlop, options.targetDistance);
  const A = motion(a, left, dims, origin),
    B = motion(b, right, dims, origin);
  const work = beginSimplex(options.cache, left.shape, right.shape);
  // The fixed-orientation kernel solves in the frame translating with B.
  const slop = options.linearSlop;
  const target = slop === undefined ? margin : sweepTarget(A.shape, B.shape, slop);
  const worldFrame =
    A.angle > 0 ||
    B.angle > 0 ||
    slop !== undefined ||
    a.trajectory !== undefined ||
    b.trajectory !== undefined ||
    a.tangents !== undefined ||
    b.tangents !== undefined;
  let hit: { near: Proximity; fraction: number; closing?: number } | undefined = worldFrame
    ? rigidSweep(A, B, target, limit, !stop, slop === undefined ? undefined : slop * 0.25, work)
    : sweep(
        A.shape,
        A.pose,
        finite(sub(A.move, B.move)),
        shapeProxy(B.shape, B.pose),
        margin,
        limit,
        work
      );
  if (!stop && !worldFrame && hit?.fraction === 0 && hit.closing! <= 0) hit = undefined;
  if (
    !hit &&
    slop !== undefined &&
    limit > 0 &&
    (stop || proximity(sample(A, 0).proxy, sample(B, 0).proxy).separation > target + slop * 0.25)
  ) {
    // A final pose still within the TOI root tolerance counts as a hit,
    // even when the exact target lies just beyond the search interval.
    const near = proximity(sample(A, limit).proxy, sample(B, limit).proxy, work);
    if (near.separation <= target + slop * 0.25) hit = { near, fraction: limit };
  }
  if (!hit) {
    finishSimplex(work);
    return;
  }
  const { near, fraction } = hit;
  const offset = worldFrame ? origin : add(origin, scale(B.move, fraction));
  const result = {
    ...report(near, offset, dims),
    fraction,
    initialOverlap: fraction === 0 && near.separation < -COLLISION_DEFAULTS.tolerance,
  };
  finishSimplex(work);
  return result;
}
