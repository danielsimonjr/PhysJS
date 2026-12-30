/** Native identifiers are replay bindings, independent of the PhysJS world.
 * Retain those bindings together with geometry when capturing a query tree. */
import type {
  BodyHandle,
  ColliderHandle,
  NumericInput,
  ShapeDescriptor,
  World,
} from '@danielsimonjr/physjs-core';
import {
  checkedBoxShape,
  boxQueryFilter,
  type BoxShapeFilter,
  type BoxQueryFilter,
} from './box-filters';
import type { BoxSurface } from './box-material';
import { queryCapture, type QueryIndex } from './collision/query-index';
import { requireSlot } from './world/handles';
import { checkQueryFrame, boxBodyQueries, type BoxBodyTransform } from './box-body-query';
import type { BoxBodyFrame } from './box-mass';
import {
  raycastAll,
  shapeCastAll,
  visitAabb,
  visitOverlaps,
  visitPointHits,
  type QueryFilter,
  type RayOptions,
  type CastOptions,
  type SceneRayHit,
  type ShapeCastHit,
  type OverlapVisitor,
} from './collision/queries';
import { BOX_LINEAR_SLOP } from './collision/sweep-target';

/** The query bindings from the same decoded snapshot, replay result or retained frame. */
export interface BoxQueryBindings {
  readonly shapeFilters: ReadonlyMap<ColliderHandle, BoxShapeFilter>;
  readonly surfaces: ReadonlyMap<ColliderHandle, BoxSurface>;
  /** Centre and principal axes relative to Box origins. Used by bodyAt. */
  readonly bodyFrames?: ReadonlyMap<BodyHandle, BoxBodyFrame>;
}

/** Identifiers of the PhysJS collider and its corresponding native shape part. */
export interface BoxHitIdentity {
  readonly collider: ColliderHandle;
  /** Full native ID including generation. Omitted for an unbound local collider. */
  readonly shapeId?: bigint;
  /** Unsigned application ID on the selected material, including zero. */
  readonly userMaterialId?: bigint;
  /** Material slot on a bound Box3D shape. */
  readonly materialIndex?: number;
  /** Present for a Box3D mesh or height field. Holes consume two face IDs each. */
  readonly triangleIndex?: number;
  /** Present for a Box3D compound, including its first child at index zero. */
  readonly childIndex?: number;
}

/** For grouped overlaps the first matching collider represents the whole shape. */
export interface BoxOverlapHit extends BoxHitIdentity {
  readonly body: BodyHandle;
}
/** Fraction of maxDistance when the ray has a finite extent. */
export type BoxRayHit = SceneRayHit & BoxHitIdentity & { readonly fraction?: number };
export type BoxShapeHit = ShapeCastHit & BoxHitIdentity;

/** Filter by full-width native masks and, optionally, ordinary PhysJS exclusions. */
export interface BoxSceneOptions extends Omit<QueryFilter, 'groups'> {
  readonly filter?: BoxQueryFilter;
  /** Report every matching collider instead of the first hit per native shape. */
  readonly perCollider?: boolean;
}
export type BoxRayOptions = BoxSceneOptions & Omit<RayOptions, 'groups'>;
export type BoxCastOptions = BoxSceneOptions & Omit<CastOptions, 'groups'>;

/** Read feature identity from the same point in the recording as the query. */
export function boxHitIdentity(
  dims: 2 | 3,
  collider: ColliderHandle,
  filter?: BoxShapeFilter,
  surface?: BoxSurface
): BoxHitIdentity {
  const { shapeId, triangleIndex, childIndex } = filter ?? {};
  return {
    collider,
    ...(shapeId !== undefined && { shapeId }),
    ...(triangleIndex !== undefined && { triangleIndex }),
    ...(childIndex !== undefined && { childIndex }),
    ...(surface && { userMaterialId: surface.userMaterialId }),
    ...(surface && dims === 3 && { materialIndex: surface.materialIndex ?? 0 }),
  };
}

/** Preserve hit order, retaining each independent unbound collider and one hit per Box shape. */
export function firstBoxHits<T extends BoxHitIdentity>(hits: readonly T[]): T[] {
  const seen = new Set<bigint>();
  return hits.filter(({ shapeId }) => {
    if (shapeId === undefined) return true;
    if (seen.has(shapeId)) return false;
    seen.add(shapeId);
    return true;
  });
}

function checkBindings(world: World, { shapeFilters, surfaces, bodyFrames }: BoxQueryBindings) {
  if (bodyFrames)
    for (const [body, frame] of bodyFrames) {
      requireSlot(world.bodies, body);
      checkQueryFrame(frame);
    }
  for (const [h, f] of shapeFilters) checkedBoxShape(world, h, f);
  for (const [h, s] of surfaces) {
    if (
      !world.colliders.byHandle.has(h) ||
      typeof s.userMaterialId !== 'bigint' ||
      s.userMaterialId < 0n ||
      s.userMaterialId > 0xffffffffffffffffn ||
      (s.materialIndex !== undefined &&
        (!Number.isSafeInteger(s.materialIndex) || s.materialIndex < 0))
    )
      throw new RangeError('invalid Box surface identity');
  }
}

function settings<T extends BoxSceneOptions & { skipInitial?: boolean }>(
  dims: 2 | 3,
  bindings: BoxQueryBindings,
  options: T
) {
  const { perCollider, filter, predicate, ...others } = options;
  if (perCollider !== undefined && typeof perCollider !== 'boolean')
    throw new TypeError('perCollider must be boolean');
  if (options.skipInitial !== undefined && typeof options.skipInitial !== 'boolean')
    throw new TypeError('skipInitial must be boolean');
  const full = 0xffffffffffffffffn;
  const native = boxQueryFilter(
    bindings.shapeFilters,
    filter ?? { categoryBits: dims === 2 ? 1n : full, maskBits: full }
  );
  const query = {
    ...others,
    ...native,
    ...(predicate && { predicate: (h, c) => native.predicate!(h, c) && predicate(h, c) }),
  } satisfies QueryFilter;
  const identify = (h: ColliderHandle) =>
    boxHitIdentity(dims, h, bindings.shapeFilters.get(h), bindings.surfaces.get(h));
  const group = <H extends BoxHitIdentity>(hits: H[]) => (perCollider ? hits : firstBoxHits(hits));
  return { query, identify, group };
}

function scene(
  world: World,
  read: () => BoxQueryBindings,
  index?: QueryIndex,
  captured?: () => World
) {
  const dims = world.dims;
  function rays(
    origin: NumericInput,
    direction: NumericInput,
    maxDistance: number,
    options: BoxRayOptions,
    closest: boolean
  ): BoxRayHit[] {
    const { query, identify, group } = settings(dims, read(), options);
    const skip = options.skipInitial ?? closest;
    // The native closest callback sees just the earliest child of each shape.
    // Rejecting its zero hit must also discard later children of the same shape.
    const opts = { ...query, skipInitial: false };
    const hits = index
      ? index.raycastAll(origin, direction, maxDistance, opts)
      : raycastAll(world, origin, direction, maxDistance, opts);
    const results = group(
      hits.map((h) => ({
        ...h,
        ...identify(h.collider),
        ...(Number.isFinite(maxDistance) && { fraction: h.distance / maxDistance }),
      }))
    );
    return skip ? results.filter((h) => h.distance !== 0) : results;
  }
  function sweeps(
    shape: ShapeDescriptor,
    origin: NumericInput,
    displacement: NumericInput,
    options: BoxCastOptions = {}
  ): BoxShapeHit[] {
    const { query, identify, group } = settings(dims, read(), options);
    const opts = {
      ...query,
      skipInitial: false,
      ...(options.skin === undefined &&
        options.linearSlop === undefined && { linearSlop: BOX_LINEAR_SLOP }),
    };
    const hits = index
      ? index.shapeCastAll(shape, origin, displacement, opts)
      : shapeCastAll(world, shape, origin, displacement, opts);
    const results = group(hits.map((h) => ({ ...h, ...identify(h.collider) })));
    return options.skipInitial ? results.filter((h) => h.fraction !== 0) : results;
  }
  function overlaps(
    options: BoxSceneOptions,
    run: (visitor: OverlapVisitor, query: QueryFilter) => void
  ) {
    const { query, identify, group } = settings(dims, read(), options);
    const hits: BoxOverlapHit[] = [];
    run((h, body) => {
      hits.push({ ...identify(h), body });
      return true;
    }, query);
    return group(hits);
  }
  return {
    /** Test one Box3D body at an explicit origin pose without moving the body. */
    bodyAt(body: BodyHandle, transform: BoxBodyTransform) {
      return boxBodyQueries(
        body,
        transform,
        () => ({ world: captured ? captured() : world, bindings: read(), indexed: !!captured }),
        boxHitIdentity
      );
    },
    /** Closest ray skips initial hits by default, like World_CastRayClosest. */
    raycast(
      origin: NumericInput,
      direction: NumericInput,
      maxDistance = Infinity,
      options: BoxRayOptions = {}
    ): BoxRayHit | undefined {
      return rays(origin, direction, maxDistance, options, true)[0];
    },
    /** Sorted by distance, including initial hits by default. */
    raycastAll(
      origin: NumericInput,
      direction: NumericInput,
      maxDistance = Infinity,
      options: BoxRayOptions = {}
    ): BoxRayHit[] {
      return rays(origin, direction, maxDistance, options, false);
    },
    /** Closest swept hit, with 5 mm linear slop unless skin or linearSlop is specified. */
    shapeCast(
      shape: ShapeDescriptor,
      origin: NumericInput,
      displacement: NumericInput,
      options?: BoxCastOptions
    ): BoxShapeHit | undefined {
      return sweeps(shape, origin, displacement, options)[0];
    },
    /** Swept hits sorted by original time fraction. */
    shapeCastAll: sweeps,
    overlap(
      shape: ShapeDescriptor,
      position: NumericInput,
      rotation?: NumericInput,
      options: BoxSceneOptions = {}
    ) {
      return overlaps(options, (fn, query) =>
        index
          ? index.visitOverlaps(shape, position, fn, rotation, query)
          : visitOverlaps(world, shape, position, fn, rotation, query)
      );
    },
    pointQuery(point: NumericInput, options: BoxSceneOptions = {}) {
      return overlaps(options, (fn, query) =>
        index ? index.visitPointHits(point, fn, query) : visitPointHits(world, point, fn, query)
      );
    },
    queryAabb(min: NumericInput, max: NumericInput, options: BoxSceneOptions = {}) {
      return overlaps(options, (fn, query) =>
        index ? index.visitAabb(min, max, fn, query) : visitAabb(world, min, max, fn, query)
      );
    },
  };
}

/** Query live Box bindings. For example, boxSceneQueries(replay.world, replay). */
export function boxSceneQueries(world: World, bindings: BoxQueryBindings) {
  checkBindings(world, bindings);
  return Object.freeze(scene(world, () => bindings));
}

/** Capture the world and its native identity maps together. Pass new bindings
 * to refresh after seeking a replay to another retained frame. */
export function createBoxQueryIndex(world: World, bindings: BoxQueryBindings) {
  const capture = ({ shapeFilters, surfaces, bodyFrames }: BoxQueryBindings) => {
    const result = structuredClone({ shapeFilters, surfaces, ...(bodyFrames && { bodyFrames }) });
    checkBindings(world, result);
    return result;
  };
  let source = bindings,
    held = capture(source);
  const { index, scene: captured } = queryCapture(world);
  return Object.freeze({
    ...scene(world, () => held, index, captured),
    get revision() {
      return index.revision;
    },
    get steps() {
      return index.steps;
    },
    get time() {
      return index.time;
    },
    get size() {
      return index.size;
    },
    refresh(next: BoxQueryBindings = source) {
      const trial = capture(next);
      index.refresh();
      source = next;
      held = trial;
    },
  });
}

/** Public live and captured query interfaces. */
export type BoxSceneQueries = ReturnType<typeof boxSceneQueries>;
export type BoxQueryIndex = ReturnType<typeof createBoxQueryIndex>;
