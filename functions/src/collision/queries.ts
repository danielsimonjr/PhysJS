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
import { BODY_FIELDS, COLLISION_DEFAULTS } from '@danielsimonjr/physjs-core';
import { readWorldRotation, readWorldVector } from '../world/planar';
import { readValue } from '../world/validate';
import { groupsMatch, aabbOverlap, colliderAabb, poseAabb } from './broadphase';
import { colliderProxy } from './contacts';
import { halfSpaceBounds, isHalfSpace, planeAt, sharedSpace, touchesPlane } from './half-space';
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
import { add, scale, length, neg, unit } from './vector';

import { getBodyType } from '../world/bodies';

/** Selection rules for a spatial query. */
export interface QueryFilter {
  readonly excludeBody?: BodyHandle;
  readonly excludeCollider?: ColliderHandle;
  readonly excludeSensors?: boolean;
  readonly groups?: InteractionGroups;
  readonly types?: readonly BodyTypeName[];
  readonly predicate?: (handle: ColliderHandle, collider: ColliderRecord) => boolean;
}

function* candidates(world: World, filter: QueryFilter = {}) {
  for (const [handle, c] of world.colliders.byHandle) {
    if (
      !activeCollider(world, c) ||
      filter.excludeBody === c.body ||
      filter.excludeCollider === handle ||
      (filter.excludeSensors && c.sensor) ||
      (filter.groups && !groupsMatch(filter.groups, c.collisionGroups)) ||
      (filter.types && !filter.types.includes(getBodyType(world, c.body))) ||
      (filter.predicate && !filter.predicate(handle, c))
    )
      continue;
    yield [handle, c] as const;
  }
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

/**
 * The nearest collider hit by the ray from `origin` along `direction`, within
 * `maxDistance` metres, or `undefined`. A ray starting inside a collider hits
 * it at distance 0 with the normal `-direction`.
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
  filter?: QueryFilter
): RayHit | undefined {
  return raycastAll(world, origin, direction, maxDistance, filter)[0];
}

/** All ray intersections sorted by distance then collider handle. */
export function raycastAll(
  world: World,
  origin: NumericInput,
  direction: NumericInput,
  maxDistance = Infinity,
  filter?: QueryFilter
): RayHit[] {
  const o = readWorldVector(world, 'origin', origin);
  const d = unit(readWorldVector(world, 'direction', direction));
  if (d === undefined) throw new RangeError('direction must not be the zero vector');
  readValue('maxDistance', maxDistance, {
    components: 1,
    scalar: true,
    rule: 'positiveOrInfinite',
  });
  const hits: RayHit[] = [];
  for (const [handle, collider] of candidates(world, filter)) {
    const limit = maxDistance;
    if (rayAabb(o, d, colliderAabb(world, collider), limit) === undefined) continue;
    const pose = colliderPose(world, collider);
    const hit = kernelOf(collider.shape).raycast(
      collider.shape,
      pointToLocal(pose, o),
      directionToLocal(pose, d)
    );
    if (hit === undefined || hit.t > limit || !acceptChainRay(collider, hit.normal)) {
      continue;
    }
    hits.push({
      collider: handle,
      body: collider.body,
      distance: hit.t,
      point: triple(add(o, scale(d, hit.t))),
      normal: triple(directionToWorld(pose, hit.normal)),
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
    ? halfSpaceBounds(local, pose, 0)
    : poseAabb(pose, kernelOf(local).halfExtents(local), 0);
  return touching(world, shapeProxy(local, pose), box, filter);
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

/** Nearest point of the closed solid. Points inside project to themselves. */
export function projectPoint(
  world: World,
  point: NumericInput,
  filter?: QueryFilter
): PointProjection | undefined {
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
  const { tolerance } = COLLISION_DEFAULTS;
  let best: ShapeCastHit | undefined;
  const filterLinks =
    options.slide &&
    (options.predicate ||
      options.types ||
      options.excludeBody !== undefined ||
      options.excludeCollider !== undefined);
  const filtered = filterLinks ? new Map(candidates(world, options)) : undefined;
  for (const [handle, c] of filtered ?? candidates(world, options)) {
    if (isHalfSpace(local) && isHalfSpace(c.shape))
      throw new RangeError('cannot cast one half-space against another');
    if (!aabbOverlap(box, colliderAabb(world, c))) continue;
    const hit = motion.angle
      ? rigidSweep(
          motion,
          rigidMotion(c.shape, colliderPose(world, c), [0, 0, 0]),
          skin,
          best?.fraction,
          options.slide
        )
      : sweep(local, pose, v, colliderProxy(world, c), skin, best?.fraction);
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
