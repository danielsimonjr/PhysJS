/**
 * Direct body-level spatial queries: whole-body sweeps (`castBody`, `castBodyAll`)
 * and single-body target queries (`raycastBody`, `shapeCastBody`,
 * `projectPointOnBody`, `collideMoverBody`).
 *
 * All queries are side-effect free: they never mutate or wake the queried body
 * or write to the broadphase or solver caches. Direct target queries can also
 * inspect disabled bodies (while still skipping disabled colliders), matching
 * Box3D `b3Body_*` semantics.
 */

import {
  quaternionMultiply,
  quaternionNormalize,
  quaternionRotate,
} from '@danielsimonjr/mathts-functions';
import {
  BODY_FIELDS,
  COLLISION_DEFAULTS,
  type BodyHandle,
  type ColliderHandle,
  type ColliderRecord,
  type NumericInput,
  type ShapeDescriptor,
  type World,
} from '@danielsimonjr/physjs-core';
import { copyShape, requireWorldShape } from '../world/colliders';
import { requireSlot } from '../world/handles';
import { originPose } from '../world/mass-frame';
import { PLANAR_VIEWS, readWorldRotation, readWorldVector } from '../world/planar';
import { readValue } from '../world/validate';
import { acceptChainContact, acceptChainRay } from './chain';
import { isHalfSpace } from './half-space';
import { checkRayOptions, normalizeRay, rayOnPose } from './local-ray';
import { proximity } from './narrowphase';
import { moverSlop } from './planes';
import {
  bodyPose,
  composeColliderPose,
  directionToLocal,
  directionToWorld,
  makePose,
  type Pose,
} from './pose';
import { boundaryProjection } from './projection';
import { pointProxy, shapeProxy, type Proxy } from './proxy';
import { passesFilter, prepareFilter, type QueryFilter } from './query-filter';
import { castMotion, ignoreSeparatingOverlap, rigidMotion, rigidSweep } from './rigid-sweep';
import { validateShape } from './shapes';
import { acceptSurfaceContact, contactFaces } from './surface-contact';
import { sweep } from './sweep';
import { sweepTarget } from './sweep-target';
import { add, cross, length, neg, scale, sub, unit, type Vec } from './vector';
import {
  scanShapes,
  type CastOptions,
  type FeatureProjection,
  type MoverOptions,
  type MoverPlane,
  type PointProjection,
  type ProjectionOptions,
  type RayOptions,
  type SceneRayHit,
  type ShapeCastHit,
} from './queries';

/** Reference frame used to interpret a hypothetical body pose. */
export type BodyQueryFrame = 'solver' | 'origin';

/** Optional hypothetical placement of a body for whole-body world queries. */
export interface BodyPoseOverride {
  /** Hypothetical world position (defaults to the body's current position). */
  readonly position?: NumericInput;
  /** Hypothetical world orientation (defaults to the body's current rotation). */
  readonly rotation?: NumericInput;
  /** Interpret `position`/`rotation` in the solver COM frame (default) or authored origin frame. */
  readonly frame?: BodyQueryFrame;
}

/** Optional hypothetical placement of the target body for single-body queries. */
export interface BodyTargetOptions {
  /** Hypothetical world position of the target body (defaults to its current position). */
  readonly bodyPosition?: NumericInput;
  /** Hypothetical world orientation of the target body (defaults to its current rotation). */
  readonly bodyRotation?: NumericInput;
  /** Interpret `bodyPosition`/`bodyRotation` in the solver COM frame (default) or authored origin frame. */
  readonly bodyFrame?: BodyQueryFrame;
}

/** Options for sweeping a body's colliders through the world. */
export interface BodyCastOptions extends Omit<CastOptions, 'rotation'>, BodyPoseOverride {}

/** Swept hit produced by `castBody` or `castBodyAll`. */
export interface BodyCastHit extends ShapeCastHit {
  /** Handle of the moving body's collider that struck `collider`. */
  readonly sourceCollider: ColliderHandle;
}

/** Options for casting a ray directly against a single body. */
export interface BodyRayOptions extends RayOptions, BodyTargetOptions {}

/** Options for casting a shape directly against a single body. */
export interface BodyShapeCastOptions extends CastOptions, BodyTargetOptions {
  /** Fraction of the full displacement to search, in `(0, 1]`. Defaults to `1`. */
  readonly maxFraction?: number;
}

/** Options for projecting a point onto a single body. */
export interface BodyProjectionOptions extends ProjectionOptions, BodyTargetOptions {}

/** Options for gathering mover contact planes directly from a single body. */
export interface BodyMoverOptions extends MoverOptions, BodyTargetOptions {
  /** Maximum number of planes to return (non-negative safe integer). */
  readonly planeCapacity?: number;
}

const triple = (v: Vec): readonly [number, number, number] => [v[0]!, v[1]!, v[2]!];

function checkSkipInitial(skip?: boolean) {
  if (skip !== undefined && typeof skip !== 'boolean')
    throw new TypeError('skipInitial must be boolean');
}

function normalizedRotation(world: World, label: string, input: NumericInput): number[] {
  const q = readWorldRotation(world, label, input);
  const mag = Math.hypot(...q);
  if (!mag || !Number.isFinite(mag)) throw new RangeError(`invalid ${label}`);
  return q.map((x) => x / mag);
}

/** Resolve the solver-frame pose of `body` (optionally shifted by `-shift` before applying
 * mass-frame offsets to preserve precision at large world coordinates). */
export function resolveBodyPose(
  world: World,
  body: BodyHandle,
  position?: NumericInput,
  rotation?: NumericInput,
  frame: BodyQueryFrame = 'solver',
  shift?: Vec
): Pose {
  requireSlot(world.bodies, body);
  if (frame !== 'solver' && frame !== 'origin')
    throw new RangeError('body frame must be solver or origin');
  const subtract = (p: Vec) => (shift ? sub(p, shift) : p);
  if (position === undefined && rotation === undefined) {
    const current = bodyPose(world, body);
    return shift ? makePose(sub(current.position, shift), current.rotation) : current;
  }
  if (frame === 'origin') {
    const orig = originPose(world, body);
    const pos =
      position === undefined ? orig.position : readWorldVector(world, 'position', position);
    const rot =
      rotation === undefined ? orig.rotation : normalizedRotation(world, 'rotation', rotation);
    const basePos = subtract(pos);
    const massFrame = world.bodies.massFrames?.get(body);
    if (!massFrame) return makePose(basePos, rot);
    const worldPos = add(basePos, quaternionRotate([...rot], [...massFrame.position]));
    if (!worldPos.every(Number.isFinite)) throw new RangeError('body query transform out of range');
    const worldRot = quaternionNormalize(quaternionMultiply([...rot], [...massFrame.rotation]));
    return makePose(worldPos, worldRot);
  }
  const current = bodyPose(world, body);
  const pos =
    position === undefined ? current.position : readWorldVector(world, 'position', position);
  const rot =
    rotation === undefined ? current.rotation : normalizedRotation(world, 'rotation', rotation);
  return makePose(subtract(pos), rot);
}

function bodyEndSolverRotation(
  world: World,
  body: BodyHandle,
  endRotation: NumericInput,
  frame: BodyQueryFrame = 'solver'
): number[] {
  const q = normalizedRotation(world, 'endRotation', endRotation);
  if (frame !== 'origin') return q;
  const massFrame = world.bodies.massFrames?.get(body);
  return massFrame ? quaternionNormalize(quaternionMultiply(q, [...massFrame.rotation])) : q;
}

function* ownedTargetColliders(world: World, body: BodyHandle, filter: QueryFilter, flags: number) {
  // Direct single-body target queries see enabled colliders even on disabled bodies
  // (matching Box3D b3Body_*), while still skipping disabled colliders and applying filters.
  for (const [handle, collider] of world.colliders.byHandle) {
    if (collider.body !== body || collider.enabled === false) continue;
    if (!passesFilter(world, handle, collider, filter, flags, true)) continue;
    yield [handle, collider] as const;
  }
}

/** Build per-part cast options for sweeping one collider of a body. */
export function bodyPartCastOptions(
  world: World,
  body: BodyHandle,
  parent: Pose,
  collider: ColliderRecord,
  options: BodyCastOptions
): { readonly origin: number[]; readonly castOptions: CastOptions } {
  const pose = composeColliderPose(parent, collider);
  const origin = pose.position.slice(0, world.dims);
  const rotation =
    world.dims === 2 ? PLANAR_VIEWS.angle.project(pose.rotation) : [...pose.rotation];
  const rotating = options.angularDisplacement !== undefined || options.endRotation !== undefined;
  let endRotation: NumericInput | undefined;
  if (options.endRotation !== undefined) {
    const bodyEnd = bodyEndSolverRotation(world, body, options.endRotation, options.frame);
    const localRot = collider.rotation ?? BODY_FIELDS.rotation.initial;
    const partEnd = quaternionNormalize(quaternionMultiply(bodyEnd, [...localRot]));
    endRotation = world.dims === 2 ? PLANAR_VIEWS.angle.project(partEnd) : partEnd;
  }
  const userPredicate = options.predicate;
  const castOptions: CastOptions = {
    ...options,
    rotation,
    ...(endRotation !== undefined && { endRotation }),
    ...(rotating && options.pivot === undefined && { pivot: parent.position.slice(0, world.dims) }),
    predicate: (handle, record) =>
      record.body !== body && (userPredicate === undefined || userPredicate(handle, record)),
  };
  return { origin, castOptions };
}

/**
 * Sweep every enabled collider attached to `body` along `displacement` (and optional
 * rotation/trajectory) and return the earliest blocking hit against other bodies,
 * along with `sourceCollider` identifying which attached collider struck first.
 * Never mutates or wakes `body`.
 */
export function castBody(
  world: World,
  body: BodyHandle,
  displacement: NumericInput,
  options: BodyCastOptions = {}
): BodyCastHit | undefined {
  checkSkipInitial(options.skipInitial);
  prepareFilter(options);
  readWorldVector(world, 'displacement', displacement);
  const parent = resolveBodyPose(world, body, options.position, options.rotation, options.frame);
  if (options.endRotation !== undefined)
    bodyEndSolverRotation(world, body, options.endRotation, options.frame);
  let best: BodyCastHit | undefined;
  let limit = 1;
  for (const [sourceCollider, collider] of world.colliders.byHandle) {
    if (collider.body !== body || collider.enabled === false) continue;
    const { origin, castOptions } = bodyPartCastOptions(world, body, parent, collider, options);
    const hit = scanShapes(
      world,
      collider.shape,
      origin,
      displacement,
      castOptions,
      undefined,
      limit
    );
    if (!hit) continue;
    if (
      !best ||
      hit.fraction < best.fraction ||
      (hit.fraction === best.fraction &&
        (hit.collider < best.collider ||
          (hit.collider === best.collider && sourceCollider < best.sourceCollider)))
    ) {
      best = { ...hit, sourceCollider };
      limit = hit.fraction;
    }
  }
  return best;
}

/**
 * Sweep every enabled collider attached to `body` and return all obstacle hits sorted
 * by time `fraction`, then obstacle `collider`, then `sourceCollider`.
 */
export function castBodyAll(
  world: World,
  body: BodyHandle,
  displacement: NumericInput,
  options: BodyCastOptions = {}
): BodyCastHit[] {
  checkSkipInitial(options.skipInitial);
  prepareFilter(options);
  readWorldVector(world, 'displacement', displacement);
  const parent = resolveBodyPose(world, body, options.position, options.rotation, options.frame);
  if (options.endRotation !== undefined)
    bodyEndSolverRotation(world, body, options.endRotation, options.frame);
  const hits: BodyCastHit[] = [];
  for (const [sourceCollider, collider] of world.colliders.byHandle) {
    if (collider.body !== body || collider.enabled === false) continue;
    const { origin, castOptions } = bodyPartCastOptions(world, body, parent, collider, options);
    scanShapes(world, collider.shape, origin, displacement, castOptions, (hit) => {
      hits.push({ ...hit, sourceCollider });
      return 1;
    });
  }
  return hits.sort(
    (a, b) =>
      a.fraction - b.fraction || a.collider - b.collider || a.sourceCollider - b.sourceCollider
  );
}

/**
 * Cast a ray directly against a single body's enabled colliders at its current pose or
 * a hypothetical `bodyPosition`/`bodyRotation`. Works on disabled bodies without touching
 * the broadphase and evaluates in query-origin relative coordinates for large-coordinate accuracy.
 */
export function raycastBody(
  world: World,
  body: BodyHandle,
  origin: NumericInput,
  direction: NumericInput,
  maxDistance = Infinity,
  options?: BodyRayOptions
): SceneRayHit | undefined {
  checkRayOptions(options);
  checkSkipInitial(options?.skipInitial);
  const o = readWorldVector(world, 'origin', origin);
  const { direction: d } = normalizeRay(readWorldVector(world, 'direction', direction));
  readValue('maxDistance', maxDistance, {
    components: 1,
    scalar: true,
    rule: 'positiveOrInfinite',
  });
  const flt = options ?? {};
  const flags = prepareFilter(flt);
  const relativeParent = resolveBodyPose(
    world,
    body,
    options?.bodyPosition,
    options?.bodyRotation,
    options?.bodyFrame,
    o
  );
  let best: SceneRayHit | undefined;
  let limit = maxDistance;
  for (const [handle, collider] of ownedTargetColliders(world, body, flt, flags)) {
    const result = rayOnPose(
      collider.shape,
      composeColliderPose(relativeParent, collider),
      [0, 0, 0],
      d,
      limit,
      options
    );
    if (
      !result ||
      (options?.skipInitial && result.hit.distance === 0) ||
      !acceptChainRay(collider, result.localNormal)
    )
      continue;
    const { distance } = result.hit;
    if (
      !best ||
      distance < best.distance ||
      (distance === best.distance && handle < best.collider)
    ) {
      const worldPoint = add(result.hit.point, o);
      if (world.dims === 2) worldPoint[2] = 0;
      best = {
        collider: handle,
        body,
        ...result.hit,
        point: triple(worldPoint),
      };
      limit = distance;
    }
  }
  return best;
}

/**
 * Cast a probe `shape` directly against a single body's enabled colliders at its current
 * pose or a hypothetical `bodyPosition`/`bodyRotation`. Works on disabled bodies without
 * scanning the rest of the scene.
 * Set `stopAtPenetration` to `false` to skip an initial contact at rest or moving apart.
 */
export function shapeCastBody(
  world: World,
  body: BodyHandle,
  shape: ShapeDescriptor,
  origin: NumericInput,
  displacement: NumericInput,
  options: BodyShapeCastOptions = {}
): ShapeCastHit | undefined {
  checkSkipInitial(options.skipInitial);
  const ignoreSeparating = ignoreSeparatingOverlap(options);
  const maxFraction = options.maxFraction ?? 1;
  if (!Number.isFinite(maxFraction) || maxFraction <= 0 || maxFraction > 1)
    throw new RangeError('maxFraction must lie in (0, 1]');
  const { motion, skin } = castMotion(world, shape, origin, displacement, options);
  const { shape: local, pose, move: v } = motion;
  const slop = options.linearSlop;
  const cast =
    slop === undefined ? undefined : { linearSlop: slop, canEncroach: !!options.canEncroach };
  const { tolerance } = COLLISION_DEFAULTS;
  const flags = prepareFilter(options);
  const linearOnly =
    !motion.angle && options.tangents === undefined && options.trajectory === undefined;
  const shift = linearOnly ? pose.position : [0, 0, 0];
  const probePose = linearOnly ? makePose([0, 0, 0], pose.rotation) : pose;
  const targetParent = resolveBodyPose(
    world,
    body,
    options.bodyPosition,
    options.bodyRotation,
    options.bodyFrame,
    linearOnly ? shift : undefined
  );

  let best: ShapeCastHit | undefined;
  let limit = maxFraction;
  for (const [handle, c] of ownedTargetColliders(world, body, options, flags)) {
    if (isHalfSpace(local) && isHalfSpace(c.shape))
      throw new RangeError('cannot cast one half-space against another');
    const partPose = composeColliderPose(targetParent, c);
    const target = slop === undefined ? skin : sweepTarget(local, c.shape, slop);
    const hit = linearOnly
      ? sweep(local, probePose, v, shapeProxy(c.shape, partPose), target, limit, undefined, cast)
      : rigidSweep(
          motion,
          rigidMotion(c.shape, partPose, [0, 0, 0]),
          target,
          limit,
          ignoreSeparating,
          slop === undefined ? undefined : slop * 0.25
        );
    if (!hit) continue;
    if (
      options.slide
        ? !acceptSurfaceContact(contactFaces(world, c), hit.proxyB, hit.near, false)
        : !acceptChainContact(c, hit.proxyB, hit.near, false)
    )
      continue;
    const { near, fraction, closing } = hit;
    if (
      fraction === 0 &&
      (options.skipInitial || (linearOnly && ignoreSeparating && closing <= tolerance))
    )
      continue;
    if (
      best &&
      (fraction > best.fraction || (fraction === best.fraction && handle >= best.collider))
    )
      continue;
    const normal = neg(near.normal);
    const point = add(near.pointB, shift);
    const shapePoint = add(near.pointA, shift);
    if (world.dims === 2) {
      normal[2] = 0;
      point[2] = 0;
      shapePoint[2] = 0;
    }
    best = {
      body,
      collider: handle,
      point: triple(point),
      shapePoint: triple(shapePoint),
      normal: triple(unit(normal) ?? normal),
      initialOverlap: fraction === 0 && near.separation < 0,
      fraction,
      distance: motion.curve?.distance?.(fraction) ?? fraction * length(v),
    };
    limit = fraction;
  }
  return best;
}

/**
 * Project a world `point` directly onto a single body's enabled colliders at its current
 * pose or a hypothetical `bodyPosition`/`bodyRotation`. Set `solid: false` for the nearest
 * boundary and local feature even when inside a solid.
 */
export function projectPointOnBody(
  world: World,
  body: BodyHandle,
  point: NumericInput,
  options: BodyProjectionOptions & { readonly solid: false }
): FeatureProjection | undefined;
export function projectPointOnBody(
  world: World,
  body: BodyHandle,
  point: NumericInput,
  options?: BodyProjectionOptions
): PointProjection | undefined;
export function projectPointOnBody(
  world: World,
  body: BodyHandle,
  point: NumericInput,
  options?: BodyProjectionOptions
): PointProjection | FeatureProjection | undefined {
  if (options?.solid !== undefined && typeof options.solid !== 'boolean')
    throw new TypeError('solid must be boolean');
  const p = readWorldVector(world, 'point', point);
  const flt = options ?? {};
  const flags = prepareFilter(flt);
  const parent = resolveBodyPose(
    world,
    body,
    options?.bodyPosition,
    options?.bodyRotation,
    options?.bodyFrame
  );
  if (options?.solid === false) {
    let best: FeatureProjection | undefined;
    for (const [handle, c] of ownedTargetColliders(world, body, flt, flags)) {
      const hit = boundaryProjection(c.shape, composeColliderPose(parent, c), p);
      if (
        !best ||
        hit.distance < best.distance ||
        (hit.distance === best.distance && handle < best.collider)
      )
        best = { ...hit, collider: handle, body };
    }
    return best;
  }
  const probe = pointProxy(p);
  let best: PointProjection | undefined;
  for (const [handle, c] of ownedTargetColliders(world, body, flt, flags)) {
    const near = proximity(probe, shapeProxy(c.shape, composeColliderPose(parent, c)));
    const distance = Math.max(0, near.separation);
    if (
      best &&
      (distance > best.distance || (distance === best.distance && handle >= best.collider))
    )
      continue;
    const inside = near.separation <= 0;
    best = {
      collider: handle,
      body,
      point: triple(inside ? p : near.pointB),
      normal: triple(neg(near.normal)),
      distance,
      inside,
    };
  }
  return best;
}

function radialNormal(probe: Proxy, target: Proxy) {
  const [bottom, top] = probe.ends!;
  const pose = target.pose!;
  const axis = unit(directionToLocal(pose, sub(top, bottom)), moverSlop);
  if (!axis) return directionToWorld(pose, [0, 1, 0]);
  const reference = Math.abs(axis[0]!) > 0.5 ? [0, 0, 1] : [1, 0, 0];
  return directionToWorld(pose, unit(cross(axis, reference))!);
}

/**
 * Gather contact planes for a finite mover directly against a single body's enabled
 * colliders at its current pose or a hypothetical `bodyPosition`/`bodyRotation`.
 * Matches `collideMover` plane conventions and supports optional `planeCapacity` truncation.
 */
export function collideMoverBody(
  world: World,
  body: BodyHandle,
  shape: ShapeDescriptor,
  origin: NumericInput,
  options: BodyMoverOptions = {}
): MoverPlane[] {
  const capacity = options.planeCapacity;
  if (capacity !== undefined && (!Number.isSafeInteger(capacity) || capacity < 0))
    throw new RangeError('planeCapacity must be a non-negative safe integer');
  validateShape(shape);
  requireWorldShape(world, shape);
  const local = copyShape(shape);
  if (isHalfSpace(local)) throw new RangeError('the mover must be a finite shape');
  const o = readWorldVector(world, 'origin', origin);
  const rot =
    options.rotation === undefined
      ? [...BODY_FIELDS.rotation.initial]
      : readWorldRotation(world, 'rotation', options.rotation);
  const flags = prepareFilter(options);
  const relParent = resolveBodyPose(
    world,
    body,
    options.bodyPosition,
    options.bodyRotation,
    options.bodyFrame,
    o
  );
  if (capacity === 0) return [];
  const { tolerance } = COLLISION_DEFAULTS;
  const relProbe = shapeProxy(local, makePose([0, 0, 0], rot));
  const out: MoverPlane[] = [];
  for (const [collider, c] of ownedTargetColliders(world, body, options, flags)) {
    const target = shapeProxy(c.shape, composeColliderPose(relParent, c));
    const near = proximity(relProbe, target);
    if (near.separation > tolerance) continue;
    if (c.oneSided && !acceptChainContact(c, target, near, false)) continue;
    let normal = neg(near.normal);
    let offset = Math.max(0, -near.separation);
    if (relProbe.ends && relProbe.radius > 0 && !target.halfSpace) {
      if (world.dims === 3 && target.ends && near.coreGap < moverSlop) {
        normal = radialNormal(relProbe, target);
        offset = relProbe.radius + target.radius;
      } else if (near.coreGap <= tolerance) continue;
    }
    const core = add(near.pointB, scale(near.normal, target.radius));
    out.push({
      collider,
      body,
      normal: normal.slice(0, world.dims),
      offset,
      point: core.slice(0, world.dims),
    });
  }
  out.sort((a, b) => a.collider - b.collider);
  return capacity !== undefined && out.length > capacity ? out.slice(0, capacity) : out;
}
