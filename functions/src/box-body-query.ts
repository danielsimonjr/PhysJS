/** Direct Box3D body queries. Express each target in the query origin frame
 * before composing collider offsets. No pose, solver or broadphase writes. */
import type {
  BodyHandle,
  ColliderHandle,
  ColliderRecord,
  NumericInput,
  ShapeDescriptor,
  World,
} from '@danielsimonjr/physjs-core';
import { boxQueryFilter, type BoxQueryFilter } from './box-filters';
import { massPose, type BoxBodyFrame } from './box-mass';
import { cloud } from './box-proxy';
import type { BoxHitIdentity, BoxQueryBindings, boxHitIdentity } from './box-scene';
import { normalizeRay, rayOnPose } from './collision/local-ray';
import { proximity } from './collision/narrowphase';
import {
  composeColliderPose,
  directionToLocal,
  directionToWorld,
  makePose,
} from './collision/pose';
import { shapeProxy } from './collision/proxy';
import { validateShape } from './collision/shapes';
import { sweepProxy } from './collision/sweep';
import { BOX_LINEAR_SLOP as slop } from './collision/sweep-target';
import { add, cross, length, neg, scale, sub, unit, type Vec } from './collision/vector';
import { copyShape, requireWorldShape } from './world/colliders';
import { requireSlot } from './world/handles';
import { readWorldVector, readWorldRotation } from './world/planar';

/** An absolute pose of the original Box3D body origin. The default orientation is identity. */
export interface BoxBodyTransform {
  readonly position: NumericInput;
  readonly rotation?: NumericInput;
}

/** Up to 64 relative points, in metres, swept with an optional spherical radius. */
export interface BoxShapeProxy {
  readonly points: readonly NumericInput[];
  readonly radius?: number;
}
export type BoxQueryShape = ShapeDescriptor | BoxShapeProxy;

/** Masks and initial probe orientation, independent of the body's placement. */
export interface BoxBodyOptions {
  readonly filter?: BoxQueryFilter;
  readonly rotation?: NumericInput;
}

export interface BoxBodyCastOptions extends BoxBodyOptions {
  /** Fraction of the original translation available, in [0, 1]. */
  readonly maxFraction?: number;
  /** Allow a probe already touching a surface to move one extra slop. */
  readonly canEncroach?: boolean;
}
export interface BoxBodyMoverOptions extends BoxBodyOptions {
  /** Maximum number of planes. Newest shapes are considered first. */
  readonly planeCapacity?: number;
}

/** Body casts return world points. The normal is zero on initial overlap. */
export interface BoxBodyHit extends BoxHitIdentity {
  readonly body: BodyHandle;
  readonly fraction: number;
  readonly distance: number;
  readonly point: readonly [number, number, number];
  readonly normal: readonly [number, number, number];
}

/** A mover plane and the obstacle's core point relative to the mover origin. */
export interface BoxBodyPlane extends BoxHitIdentity {
  readonly body: BodyHandle;
  readonly normal: readonly [number, number, number];
  readonly point: readonly [number, number, number];
  readonly offset: number;
}

interface Source {
  world: World;
  bindings: BoxQueryBindings;
  indexed: boolean;
}
type Part = readonly [ColliderHandle, ColliderRecord];
const capturedParts = new WeakMap<World, Map<BodyHandle, Part[]>>();
const zero = [0, 0, 0],
  identity = [1, 0, 0, 0],
  full = 0xffffffffffffffffn;
const triple = (v: Vec): [number, number, number] => [v[0]!, v[1]!, v[2]!];

function bodyParts({ world, indexed }: Source, body: BodyHandle) {
  // Direct calls can see shapes on a disabled body. Such shapes have no leaves
  // in a scene tree, so index the captured records by their original owner.
  if (!indexed) {
    const list: Part[] = [];
    for (const entry of world.colliders.byHandle) if (entry[1].body === body) list.push(entry);
    return list;
  }
  let byBody = capturedParts.get(world);
  if (!byBody) {
    byBody = new Map();
    for (const entry of world.colliders.byHandle) {
      const owner = entry[1].body;
      const list = byBody.get(owner);
      if (list) list.push(entry);
      else byBody.set(owner, [entry]);
    }
    capturedParts.set(world, byBody);
  }
  return byBody.get(body) ?? [];
}

function orientation(world: World, rotation?: NumericInput) {
  const q = rotation === undefined ? identity : readWorldRotation(world, 'rotation', rotation);
  const norm = Math.hypot(...q);
  if (!norm || !Number.isFinite(norm)) throw new RangeError('invalid body query rotation');
  return makePose(
    zero,
    q.map((x) => x / norm)
  );
}

/** Reject malformed bindings before replacing an earlier query capture. */
export function checkQueryFrame(frame: BoxBodyFrame) {
  if (
    frame.center.length !== 3 ||
    frame.rotation.length !== 4 ||
    ![...frame.center, ...frame.rotation].every(Number.isFinite) ||
    Math.abs(Math.hypot(...frame.rotation) - 1) > 1e-6
  )
    throw new RangeError('invalid Box body frame');
}

function probe(world: World, shape: BoxQueryShape, rotation?: NumericInput) {
  const pose = orientation(world, rotation);
  if ('points' in shape) {
    const { points, radius = 0 } = shape;
    if (
      !Array.isArray(points) ||
      points.length < 1 ||
      points.length > 64 ||
      !Number.isFinite(radius) ||
      radius < 0
    )
      throw new RangeError('expected 1 to 64 points and a nonnegative finite radius');
    const core = Array.from(points, (p) =>
      directionToWorld(pose, readWorldVector(world, 'point', p))
    );
    return (offset: number[]) =>
      cloud(
        core.map((p) => add(p, offset)),
        radius,
        false
      );
  }
  validateShape(shape);
  requireWorldShape(world, shape);
  const local = copyShape(shape);
  if (local.type === 'halfSpace') throw new RangeError('expected a finite Box3D probe');
  return (offset: number[]) => shapeProxy(local, { ...pose, position: offset });
}

function limitOf({ maxFraction = 1 }: { maxFraction?: number }) {
  if (!Number.isFinite(maxFraction) || maxFraction < 0 || maxFraction > 1)
    throw new RangeError('maxFraction must be in [0, 1]');
  return maxFraction;
}

/** A frame is fixed relative to the original body origin, even when the body
 * is re-centred or diagonalized between queries. */
export function boxBodyQueries(
  body: BodyHandle,
  transform: BoxBodyTransform,
  source: () => Source,
  identify: typeof boxHitIdentity
) {
  const initial = source().world;
  if (initial.dims !== 3) throw new RangeError('bodyAt requires a spatial world');
  requireSlot(initial.bodies, body);
  const position = readWorldVector(initial, 'body position', transform.position);
  const override = orientation(initial, transform.rotation);

  function targets(origin: NumericInput, filter?: BoxQueryFilter) {
    const current = source();
    const {
      world,
      bindings: { shapeFilters, surfaces, bodyFrames },
    } = current;
    requireSlot(world.bodies, body);
    const originPoint = readWorldVector(world, 'origin', origin);
    const auto = world.bodies.massFrames?.get(body);
    const frame =
      bodyFrames?.get(body) ?? (auto && { center: auto.position, rotation: auto.rotation });
    if (frame) checkQueryFrame(frame);
    const local = massPose(frame, sub(position, originPoint), [...override.rotation]);
    if (!local.position.every(Number.isFinite))
      throw new RangeError('relative transform out of range');
    const parent = makePose(local.position, local.rotation);
    const match = boxQueryFilter(
      shapeFilters,
      filter ?? { categoryBits: full, maskBits: full }
    ).predicate!;
    const parts = bodyParts(current, body);
    function* shapes() {
      for (let i = parts.length - 1; i >= 0; --i) {
        const [h, c] = parts[i]!;
        if (c.enabled === false || !match(h, c)) continue;
        const f = shapeFilters.get(h);
        yield {
          shape: c.shape,
          pose: composeColliderPose(parent, c),
          compound: f?.compound,
          info: () => ({ ...identify(3, h, f, surfaces.get(h)), body }),
        };
      }
    }
    return { world, originPoint, shapes };
  }

  return Object.freeze({
    /** Test a finite translation. An interior origin is a hit at fraction zero. */
    castRay(
      origin: NumericInput,
      translation: NumericInput,
      options: Pick<BoxBodyCastOptions, 'maxFraction' | 'filter'> = {}
    ): BoxBodyHit | undefined {
      const { world, originPoint, shapes } = targets(origin, options.filter);
      const v = readWorldVector(world, 'translation', translation);
      const { direction, speed } = v.every((x) => x === 0)
        ? { direction: [1, 0, 0], speed: 0 }
        : normalizeRay(v);
      let limit = limitOf(options) * speed;
      let best: BoxBodyHit | undefined;
      for (const part of shapes()) {
        const hit = rayOnPose(part.shape, part.pose, zero, direction, limit)?.hit;
        if (!hit) continue;
        limit = hit.distance;
        best = {
          ...part.info(),
          distance: limit,
          fraction: speed ? limit / speed : 0,
          point: triple(add(originPoint, hit.point)),
          normal: limit ? hit.normal : triple(zero),
        };
      }
      return best;
    },
    /** Translate a finite shape or a local support cloud. The Box slop is 5 mm. */
    castShape(
      shape: BoxQueryShape,
      origin: NumericInput,
      translation: NumericInput,
      options: BoxBodyCastOptions = {}
    ): BoxBodyHit | undefined {
      const { world, originPoint, shapes } = targets(origin, options.filter);
      const input = probe(world, shape, options.rotation);
      const initial = input(zero);
      const v = readWorldVector(world, 'translation', translation);
      const speed = length(v);
      if (!Number.isFinite(speed)) throw new RangeError('translation must have finite length');
      let limit = limitOf(options);
      const { canEncroach = false } = options;
      if (typeof canEncroach !== 'boolean') throw new TypeError('canEncroach must be boolean');
      const at = (t: number) => (t === 0 ? initial : input(scale(v, t)));
      let best: BoxBodyHit | undefined;
      for (const part of shapes()) {
        const target = shapeProxy(part.shape, part.pose);
        const gap = Math.max(slop - initial.radius - target.radius, -slop);
        const hit = sweepProxy(at, v, target, gap, limit, undefined, {
          linearSlop: slop,
          canEncroach,
        });
        // Box excludes the far endpoint of a translating shape cast.
        if (!hit || (hit.fraction > 0 && hit.fraction >= limit)) continue;
        const { fraction, near } = hit;
        const point = fraction ? near.pointB : scale(add(near.pointA, near.pointB), 0.5);
        best = {
          ...part.info(),
          distance: speed * fraction,
          fraction,
          point: triple(add(originPoint, point)),
          normal: triple(fraction ? neg(near.normal) : zero),
        };
        limit = fraction;
      }
      return best;
    },
    /** Test against a 0.5 mm overlap tolerance, independent of contact skins. */
    overlapShape(
      shape: BoxQueryShape,
      origin: NumericInput,
      options: BoxBodyOptions = {}
    ): boolean {
      const { world, shapes } = targets(origin, options.filter);
      const input = probe(world, shape, options.rotation)(zero);
      for (const part of shapes())
        if (proximity(input, shapeProxy(part.shape, part.pose)).separation < 0.1 * slop)
          return true;
      return false;
    },
    /** Box3D body movers test only standalone spheres, capsules and hulls. */
    collideMover(
      shape: BoxQueryShape,
      origin: NumericInput,
      options: BoxBodyMoverOptions = {}
    ): BoxBodyPlane[] {
      const { world, shapes } = targets(origin, options.filter);
      const mover = probe(world, shape, options.rotation)(zero);
      if (!mover.ends || mover.radius <= 0)
        throw new RangeError('expected a capsule or sphere mover');
      const { planeCapacity = Number.MAX_SAFE_INTEGER } = options;
      if (!Number.isSafeInteger(planeCapacity) || planeCapacity < 0)
        throw new RangeError('invalid mover plane capacity');
      const planes: BoxBodyPlane[] = [];
      if (!planeCapacity) return planes;
      for (const part of shapes()) {
        if (
          part.compound ||
          !['capsule', 'sphere', 'convexPolyhedron', 'box'].includes(part.shape.type)
        )
          continue;
        const target = shapeProxy(part.shape, part.pose);
        const near = proximity(mover, target);
        if (near.separation > 0 || (!target.ends && near.coreGap <= 0)) continue;
        let normal = neg(near.normal),
          offset = -near.separation;
        if (target.ends && near.coreGap < slop) {
          // The native perpendicular for intersecting cores is chosen in the body frame.
          const axis = unit(directionToLocal(override, sub(mover.ends[1], mover.ends[0])), slop);
          const perpendicular = axis
            ? unit(cross(axis, Math.abs(axis[0]!) > 0.5 ? [0, 0, 1] : [1, 0, 0]))!
            : [0, 1, 0];
          normal = directionToWorld(override, perpendicular);
          offset = mover.radius + target.radius;
        }
        const point = add(near.pointB, scale(near.normal, target.radius));
        planes.push({ ...part.info(), offset, point: triple(point), normal: triple(normal) });
        if (planes.length >= planeCapacity) break;
      }
      return planes;
    },
  });
}

export type BoxBodyQueries = ReturnType<typeof boxBodyQueries>;
