/**
 * Scene queries: `raycast`, `overlap` and `pointQuery`. Each tests the
 * colliders whose bounding boxes pass, in handle order, through the same
 * kernels and narrowphase as `findContacts`.
 */

import { activeCollider } from '../world/handles';
import type {
  BodyHandle,
  BodyTypeName,
  ColliderRecord,
  InteractionGroups,
  ColliderHandle,
  NumericInput,
  RayHit,
  ShapeDescriptor,
  World,
} from '@danielsimonjr/physjs-core';
import { checkedMask } from './interaction';
import {
  boundaryProjection,
  rayFeature,
  type SurfaceProjection,
  type ShapeFeature,
} from './projection';
import { BODY_FIELDS, COLLISION_DEFAULTS, QueryFilterFlags } from '@danielsimonjr/physjs-core';
import { readWorldRotation, readWorldVector } from '../world/planar';
import { readValue } from '../world/validate';
import { groupsMatch, aabbOverlap, colliderAabb, poseAabb } from './broadphase';
import { colliderProxy } from './contacts';
import {
  halfSpaceNormal,
  halfSpaceBounds,
  isHalfSpace,
  planeAt,
  sharedSpace,
  touchesPlane,
} from './half-space';
import { kernelOf } from './shape-kernels';
import { proximity } from './narrowphase';
import { colliderPose, directionToLocal, directionToWorld, makePose, pointToLocal } from './pose';
import { pointProxy, shapeProxy, type Proxy } from './proxy';
import { copyShape, requireWorldShape } from '../world/colliders';
import { validateShape } from './shapes';
import { contactFaces, acceptSurfaceContact } from './surface-contact';
import { acceptChainContact, acceptChainRay } from './chain';
import { sweep } from './sweep';
import { rigidMotion, castMotion, rigidSweep } from './rigid-sweep';
import { sweepTarget } from './sweep-target';
import { add, cross, dot, scale, length, neg, sub, unit } from './vector';
import { moverSlop, type CollisionPlane } from './planes';

import { getBodyType } from '../world/bodies';

export type { ShapeFeature, SurfaceProjection } from './projection';

/** Selection rules for a spatial query. */
export interface QueryFilter {
  /** Bitwise OR of QueryFilterFlags, applied alongside the other restrictions. */
  readonly flags?: number;
  readonly excludeBody?: BodyHandle;
  readonly excludeCollider?: ColliderHandle;
  readonly excludeSensors?: boolean;
  readonly groups?: InteractionGroups;
  readonly types?: readonly BodyTypeName[];
  readonly predicate?: (handle: ColliderHandle, collider: ColliderRecord) => boolean;
}

const excludedTypes: Record<BodyTypeName, number> = {
  static: QueryFilterFlags.EXCLUDE_FIXED,
  dynamic: QueryFilterFlags.EXCLUDE_DYNAMIC,
  'kinematic-position': QueryFilterFlags.EXCLUDE_KINEMATIC,
  'kinematic-velocity': QueryFilterFlags.EXCLUDE_KINEMATIC,
};

function* candidates(world: World, filter: QueryFilter = {}) {
  const flags = filter.flags === undefined ? 0 : checkedMask('flags', filter.flags);
  for (const [handle, c] of world.colliders.byHandle) {
    if (
      !activeCollider(world, c) ||
      filter.excludeBody === c.body ||
      filter.excludeCollider === handle ||
      (filter.excludeSensors && c.sensor) ||
      (flags & (c.sensor ? QueryFilterFlags.EXCLUDE_SENSORS : QueryFilterFlags.EXCLUDE_SOLIDS)) !==
        0 ||
      (flags !== 0 && (flags & excludedTypes[getBodyType(world, c.body)]) !== 0) ||
      (filter.groups && !groupsMatch(filter.groups, c.collisionGroups)) ||
      (filter.types && !filter.types.includes(getBodyType(world, c.body))) ||
      (filter.predicate && !filter.predicate(handle, c))
    )
      continue;
    yield [handle, c] as const;
  }
}

// A filtered-out neighbour must not obscure an otherwise exposed face.
function filteredNeighbours(world: World, options: QueryFilter) {
  return options.flags ||
    options.predicate ||
    options.types ||
    options.excludeBody !== undefined ||
    options.excludeCollider !== undefined
    ? new Map(candidates(world, options))
    : undefined;
}

const triple = (v: readonly number[]): [number, number, number] => [v[0]!, v[1]!, v[2]!];

/** The ray's entry distance into a box, or `undefined` when it misses within `limit`. */
function rayAabb(
  origin: number[],
  direction: number[],
  box: ReturnType<typeof colliderAabb>,
  limit: number
) {
  let enter = 0;
  let exit = limit;
  for (let k = 0; k < 3; k++) {
    const d = direction[k]!;
    if (d === 0) {
      if (origin[k]! < box.min[k]! || origin[k]! > box.max[k]!) return undefined;
      continue;
    }
    const lo = (box.min[k]! - origin[k]!) / d;
    const hi = (box.max[k]! - origin[k]!) / d;
    enter = Math.max(enter, Math.min(lo, hi));
    exit = Math.min(exit, Math.max(lo, hi));
  }
  return enter <= exit ? enter : undefined;
}

/** Ray filters and rules for rays that start inside a shape. */
export interface RayOptions extends QueryFilter {
  /** Identify the local feature and boundary point. Defaults to false. */
  readonly features?: boolean;
  /** False finds the exit surface when starting inside. Defaults to true. */
  readonly solid?: boolean;
}

/** Extended ray result. A solid hit in the strict interior has no feature. */
export interface SceneRayHit extends RayHit {
  readonly feature?: ShapeFeature;
  readonly localPoint?: readonly [number, number, number];
}

/** Reverse an exterior ray along the same line. Convexity makes that first
 * intersection the far wall, including rounded edges and corners. */
function exitRay(shape: ShapeDescriptor, o: number[], d: number[]) {
  if (isHalfSpace(shape)) {
    const n = halfSpaceNormal(shape);
    const rate = dot(n, d);
    if (rate <= 0) return;
    const t = -dot(n, o) / rate;
    if (Number.isFinite(t)) return { t: Math.max(0, t), normal: neg(n) };
    return;
  }
  const kernel = kernelOf(shape);
  const half = kernel.halfExtents(shape);
  let bound = Infinity;
  for (let k = 0; k < 3; k++) {
    if (!d[k]) continue;
    const edge = Math.sign(d[k]!) * half[k]!;
    bound = Math.min(bound, (edge - o[k]!) / d[k]!);
  }
  // Start strictly beyond the local bounding slab, including when the
  // original point lies exactly on that slab.
  const padding = Math.max(
    0.125 * bound,
    4 * COLLISION_DEFAULTS.tolerance,
    32 * Number.EPSILON * Math.max(...o.map(Math.abs))
  );
  const span = bound + padding;
  if (!(span > 0 && Number.isFinite(span))) return;
  const hit = kernel.raycast(shape, add(o, scale(d, span)), neg(d));
  if (!hit) return;
  const t = span - hit.t;
  const error = 64 * Number.EPSILON * Math.max(span, ...o.map(Math.abs));
  if (t < -error) return;
  return { t: t <= error ? 0 : t, normal: neg(hit.normal) };
}

/**
 * The nearest collider hit by the ray from `origin` along `direction`, within
 * `maxDistance` metres, or `undefined`. A ray starting inside a collider hits
 * it at distance 0 with the normal `-direction` by default. Use `solid:false`
 * to find the exit with a normal facing the ray origin.
 *
 * ```ts
 * raycast(world, [0, 10, 0], [0, -1, 0]); // { collider, body, distance: 8.5, point, normal: [0, 1, 0] }
 * ```
 */
export function raycast(
  world: World,
  origin: NumericInput,
  direction: NumericInput,
  maxDistance = Infinity,
  filter?: RayOptions
): SceneRayHit | undefined {
  return raycastAll(world, origin, direction, maxDistance, filter)[0];
}

/** All ray intersections sorted by distance then collider handle. */
export function raycastAll(
  world: World,
  origin: NumericInput,
  direction: NumericInput,
  maxDistance = Infinity,
  filter?: RayOptions
): SceneRayHit[] {
  if (filter?.features !== undefined && typeof filter.features !== 'boolean')
    throw new TypeError('features must be boolean');
  if (filter?.solid !== undefined && typeof filter.solid !== 'boolean')
    throw new TypeError('solid must be boolean');
  const o = readWorldVector(world, 'origin', origin);
  const d = unit(readWorldVector(world, 'direction', direction));
  if (d === undefined) throw new RangeError('direction must not be the zero vector');
  readValue('maxDistance', maxDistance, {
    components: 1,
    scalar: true,
    rule: 'positiveOrInfinite',
  });
  const hits: SceneRayHit[] = [];
  for (const [handle, collider] of candidates(world, filter)) {
    const limit = maxDistance;
    if (rayAabb(o, d, colliderAabb(world, collider), limit) === undefined) continue;
    const pose = colliderPose(world, collider);
    const { shape } = collider;
    const local = pointToLocal(pose, o),
      ray = directionToLocal(pose, d);
    let hit = kernelOf(shape).raycast(shape, local, ray);
    if (
      filter?.solid === false &&
      hit?.t === 0 &&
      shape.type !== 'segment2d' &&
      shape.type !== 'triangle'
    )
      hit = exitRay(shape, local, ray);
    if (hit === undefined || hit.t > limit || !acceptChainRay(collider, hit.normal)) {
      continue;
    }
    hits.push({
      collider: handle,
      body: collider.body,
      distance: hit.t,
      point: triple(add(o, scale(d, hit.t))),
      normal: triple(directionToWorld(pose, hit.normal)),
      ...(filter?.features &&
        rayFeature(
          shape,
          add(local, scale(ray, hit.t)),
          hit.normal,
          hit.t === 0 && filter.solid !== false
        )),
    });
  }
  return hits.sort((a, b) => a.distance - b.distance || a.collider - b.collider);
}

/** Colliders overlapping `probe`, whose bounding box is `box`, in handle order. */
function touching(
  world: World,
  probe: Proxy,
  box: ReturnType<typeof colliderAabb>,
  filter?: QueryFilter
): ColliderHandle[] {
  return [...candidates(world, filter)]
    .filter(([, collider]) => aabbOverlap(colliderAabb(world, collider), box))
    .filter(([, collider]) => {
      const target = colliderProxy(world, collider);
      if (probe.halfSpace && target.halfSpace)
        return sharedSpace(probe.center, probe.halfSpace, target.center, target.halfSpace);
      const near = proximity(probe, target);
      return (
        near.separation <= 0 &&
        ((probe.core === 'point' && probe.radius === 0) ||
          acceptChainContact(collider, target, near, false))
      );
    })
    .map(([handle]) => handle)
    .sort((a, b) => a - b);
}

function placedShape(
  world: World,
  shape: ShapeDescriptor,
  position: NumericInput,
  rotation?: NumericInput,
  margin = 0
) {
  validateShape(shape);
  requireWorldShape(world, shape);
  const local = copyShape(shape);
  const pose = makePose(
    readWorldVector(world, 'position', position),
    rotation === undefined
      ? [...BODY_FIELDS.rotation.initial]
      : readWorldRotation(world, 'rotation', rotation)
  );
  const box = isHalfSpace(local)
    ? halfSpaceBounds(local, pose, margin)
    : poseAabb(pose, kernelOf(local).halfExtents(local), margin);
  return { probe: shapeProxy(local, pose), box, pose };
}

/**
 * Colliders that overlap or touch `shape` placed at `position` with `rotation`
 * (a `[w, x, y, z]` quaternion, normalized), in handle order.
 *
 * ```ts
 * overlap(world, { type: 'sphere', radius: 1 }, [0, 0, 0]); // [handles...]
 * ```
 */
export function overlap(
  world: World,
  shape: ShapeDescriptor,
  position: NumericInput,
  rotation?: NumericInput,
  filter?: QueryFilter
): ColliderHandle[] {
  const { probe, box } = placedShape(world, shape, position, rotation);
  return touching(world, probe, box, filter);
}

/** Initial orientation and query settings for a moving shape. */
export interface MoverOptions extends QueryFilter {
  /** Initial mover orientation. An angle in 2D or a wxyz quaternion in 3D. */
  readonly rotation?: NumericInput;
}

/** Collision plane with the body and collider that constrain motion. */
export interface MoverPlane extends CollisionPlane {
  readonly body: BodyHandle;
  readonly collider: ColliderHandle;
  readonly normal: number[];
  /** Obstacle core witness relative to the query origin, along world axes. */
  readonly point: number[];
}

/** When the cores intersect in 3D, pick a perpendicular in the target's
 * frame. A point mover has no axis and falls back to local +Y. */
function radialNormal(probe: Proxy, target: Proxy) {
  const [bottom, top] = probe.ends!;
  const pose = target.pose!;
  const axis = unit(directionToLocal(pose, sub(top, bottom)), moverSlop);
  if (!axis) return directionToWorld(pose, [0, 1, 0]);
  const reference = Math.abs(axis[0]!) > 0.5 ? [0, 0, 1] : [1, 0, 0];
  return directionToWorld(pose, unit(cross(axis, reference))!);
}

/**
 * Gather current contact planes for a finite mover, sorted by collider
 * handle. The returned offsets constrain translations from the given
 * origin. As with overlap(), this query includes sensors unless excluded.
 */
export function collideMover(
  world: World,
  shape: ShapeDescriptor,
  origin: NumericInput,
  options: MoverOptions = {}
): MoverPlane[] {
  const { tolerance } = COLLISION_DEFAULTS;
  const { probe, box, pose } = placedShape(world, shape, origin, options.rotation, tolerance);
  if (probe.halfSpace) throw new RangeError('the mover must be a finite shape');
  const out: MoverPlane[] = [];
  const selected = filteredNeighbours(world, options);
  for (const [collider, c] of selected ?? candidates(world, options)) {
    if (!aabbOverlap(box, colliderAabb(world, c))) continue;
    const target = colliderProxy(world, c);
    const near = proximity(probe, target);
    if (
      near.separation > tolerance ||
      !acceptSurfaceContact(
        contactFaces(world, c, undefined, undefined, selected),
        target,
        near,
        false
      )
    )
      continue;
    let normal = neg(near.normal);
    let offset = Math.max(0, -near.separation);
    // Capsule movers use the gap between their axis and the obstacle core.
    // An embedded axis has no unique closest-point normal.
    if (probe.ends && probe.radius > 0 && !target.halfSpace) {
      if (world.dims === 3 && target.ends && near.coreGap < moverSlop) {
        normal = radialNormal(probe, target);
        offset = probe.radius + target.radius;
      } else if (near.coreGap <= tolerance) continue;
    }
    const core = add(near.pointB, scale(near.normal, target.radius));
    out.push({
      collider,
      body: c.body,
      normal: normal.slice(0, world.dims),
      offset,
      point: sub(core, pose.position).slice(0, world.dims),
    });
  }
  return out.sort((a, b) => a.collider - b.collider);
}

/** Colliders containing `point` (boundary included), in handle order. */
export function pointQuery(
  world: World,
  point: NumericInput,
  filter?: QueryFilter
): ColliderHandle[] {
  const p = readWorldVector(world, 'point', point);
  const at = triple(p);
  return touching(world, pointProxy(p), { min: at, max: at }, filter);
}

/** Broadphase query. May include false positives near rotated and curved shapes. */
export function queryAabb(
  world: World,
  min: NumericInput,
  max: NumericInput,
  filter?: QueryFilter
): ColliderHandle[] {
  const box = {
    min: triple(readWorldVector(world, 'min', min)),
    max: triple(readWorldVector(world, 'max', max)),
  };
  if (box.min.some((x, k) => x > box.max[k]!)) throw new RangeError('min must not exceed max');
  return [...candidates(world, filter)]
    .filter(([, c]) =>
      isHalfSpace(c.shape)
        ? touchesPlane(planeAt(c.shape, colliderPose(world, c)), box)
        : aabbOverlap(box, colliderAabb(world, c))
    )
    .map(([h]) => h)
    .sort((a, b) => a - b);
}

/** Closest point returned by a projection. */
export interface PointProjection extends RayHit {
  readonly inside: boolean;
}

/** Point projection filter and treatment of interior points. */
export interface ProjectionOptions extends QueryFilter {
  /** False searches the boundary even when inside a solid. Defaults to true. */
  readonly solid?: boolean;
}

/** Nearest surface point and local feature on a scene collider. */
export interface FeatureProjection extends PointProjection, SurfaceProjection {}

/** Nearest boundary by absolute distance, with outward normal and signed depth. */
export function projectPointAndGetFeature(
  world: World,
  point: NumericInput,
  filter?: QueryFilter
): FeatureProjection | undefined {
  const p = readWorldVector(world, 'point', point);
  let best: FeatureProjection | undefined;
  for (const [handle, c] of candidates(world, filter)) {
    const hit = boundaryProjection(c.shape, colliderPose(world, c), p);
    if (
      best &&
      (hit.distance > best.distance || (hit.distance === best.distance && handle > best.collider))
    )
      continue;
    best = { ...hit, collider: handle, body: c.body };
  }
  return best;
}

/** Closest point on the closed solid. Set solid:false to search the nearest surface. */
export function projectPoint(
  world: World,
  point: NumericInput,
  filter?: ProjectionOptions
): PointProjection | undefined {
  if (filter?.solid !== undefined && typeof filter.solid !== 'boolean')
    throw new TypeError('solid must be boolean');
  if (filter?.solid === false) return projectPointAndGetFeature(world, point, filter);
  const p = readWorldVector(world, 'point', point);
  const probe = pointProxy(p);
  let best: PointProjection | undefined;
  for (const [handle, c] of candidates(world, filter)) {
    const near = proximity(probe, colliderProxy(world, c));
    const distance = Math.max(0, near.separation);
    if (best && best.distance <= distance) continue;
    const inside = near.separation <= 0;
    best = {
      collider: handle,
      body: c.body,
      distance,
      inside,
      point: triple(inside ? p : near.pointB),
      normal: triple(inside ? [0, 0, 0] : neg(near.normal)),
    };
  }
  return best;
}

/** Collider hit by a shape query. */
export interface ShapeHit extends RayHit {
  /** Fraction along the supplied displacement, from 0 to 1. */
  readonly fraction: number;
  readonly initialOverlap: boolean;
}

/** Contact information from a swept shape query. */
export interface ShapeCastHit extends ShapeHit {
  /** World-space witness on the swept shape. The obstacle witness is point. */
  readonly shapePoint: readonly [number, number, number];
}

/** Controls for a shape cast. */
export interface CastOptions extends QueryFilter {
  /** Total world rotation in radians, [angle] in 2D or axis times angle in 3D. */
  readonly angularDisplacement?: NumericInput;
  /** Absolute final orientation for normalized linear interpolation. Exclusive with angularDisplacement. */
  readonly endRotation?: NumericInput;
  /** Box-style core clearance in metres, typically 0.005. Exclusive with skin. */
  readonly linearSlop?: number;
  /** Permit an extra slop of travel from initial contact in a translation with linearSlop. */
  readonly canEncroach?: boolean;
  /** World centre of rotation at the start. Defaults to the shape origin. */
  readonly pivot?: NumericInput;
  readonly rotation?: NumericInput;
  /** Stop this many metres before touching. */
  readonly skin?: number;
  /** Ignore initial touches when travelling away from or tangent to the surface. */
  readonly slide?: boolean;
}

/** Conservative advancement using the current separating plane as a lower bound on travel. */
export function shapeCast(
  world: World,
  shape: ShapeDescriptor,
  origin: NumericInput,
  displacement: NumericInput,
  options: CastOptions = {}
): ShapeCastHit | undefined {
  const { motion, box, skin } = castMotion(world, shape, origin, displacement, options);
  const { shape: local, pose, move: v } = motion;
  const slop = options.linearSlop;
  const cast =
    slop === undefined ? undefined : { linearSlop: slop, canEncroach: !!options.canEncroach };
  const { tolerance } = COLLISION_DEFAULTS;
  let best: ShapeCastHit | undefined;
  const filtered = options.slide ? filteredNeighbours(world, options) : undefined;
  for (const [handle, c] of filtered ?? candidates(world, options)) {
    if (isHalfSpace(local) && isHalfSpace(c.shape))
      throw new RangeError('cannot cast one half-space against another');
    if (!aabbOverlap(box, colliderAabb(world, c))) continue;
    const target = slop === undefined ? skin : sweepTarget(local, c.shape, slop);
    const hit = motion.angle
      ? rigidSweep(
          motion,
          rigidMotion(c.shape, colliderPose(world, c), [0, 0, 0]),
          target,
          best?.fraction,
          options.slide,
          slop === undefined ? undefined : slop * 0.25
        )
      : sweep(local, pose, v, colliderProxy(world, c), target, best?.fraction, undefined, cast);
    if (!hit) continue;
    if (
      options.slide
        ? !acceptSurfaceContact(
            contactFaces(world, c, undefined, undefined, filtered),
            hit.proxyB,
            hit.near,
            false
          )
        : !acceptChainContact(c, hit.proxyB, hit.near, false)
    )
      continue;
    const { near, fraction, closing } = hit;
    if (options.slide && fraction === 0 && closing <= tolerance) continue;
    if (best && fraction === best.fraction && handle > best.collider) continue;
    const normal = neg(near.normal);
    const point = [...near.pointB];
    if (world.dims === 2) {
      normal[2] = 0;
      point[2] = 0;
    }
    best = {
      body: c.body,
      collider: handle,
      point: triple(point),
      shapePoint: [near.pointA[0]!, near.pointA[1]!, world.dims === 2 ? 0 : near.pointA[2]!],
      normal: triple(unit(normal) ?? normal),
      initialOverlap: fraction === 0 && near.separation < 0,
      fraction,
      distance: fraction * length(v),
    };
  }
  return best;
}
