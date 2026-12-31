/** `findContacts`: broadphase pairs through the narrowphase into manifolds. */

import {
  COLLISION_DEFAULTS,
  SolverFlags,
  type ColliderRecord,
  type ColliderHandle,
  type BodyHandle,
  type CachedManifold,
  type ContactManifold,
  type ContactPoint,
  type World,
} from '@danielsimonjr/physjs-core';
import { readValue, rejectUnknownKeys, requireRecord } from '../world/validate';
import { requireSlot } from '../world/handles';
import { isPlanar } from '../world/planar';
import {
  startContactSearch,
  endContactSearch,
  simplexPass,
  type SimplexSlot,
  type ContactSimplexCache,
} from './contact-simplex';
import { filterPair, type PairHooks } from './interaction';
import { transport, getContactRecycleDistance } from './recycle';
import { hasVoxelLinks } from './voxel-contact';
import { contactFaces, acceptSurfaceContact, resolveSurfaceContact } from './surface-contact';
import type { TriangleEdgePass } from './triangle-edges';
import { neg } from './vector';
import { chainPatch } from './chain-patch';
import { pairSkin, skinRoundoff } from './skin';
import { sweepAndPrune, treePairs, type RetainedPairs } from './broadphase';
import { manifoldPoints, projectedTriangleManifold, proximity, witnessPoint } from './narrowphase';
import { colliderPose, type Pose } from './pose';
import { shapeProxy, type Proxy } from './proxy';
import { pocketContact, trackPair } from './pocket';
import { rollerPatch } from './roller-patch';
import {
  boxCylinderPair,
  rollerContactShape,
  rollerSampling,
  rollerSeedValid,
} from './box-cylinder';
import { boxPlanePair, envelopeBox, envelopeFeature } from './box-plane';

/** What `findContacts` takes. */
export interface ContactOptions {
  /** Report pairs within this additional distance beyond their contact skins, metres, >= 0. */
  readonly margin?: number;
  /** Per-body box envelope for 3D half-space contacts in metres.
   * At most half of margin. Zero by default. */
  readonly boxPlaneEnvelope?: number;
  /** Inward rounding in metres for one closest witness per solid box/cylinder pair.
   * Zero (default) keeps ordinary manifold clipping. */
  readonly boxCylinderMargin?: number;
  /** Bounded finite-volume GJK stopping for the Chrono 10 diagnostic.
   * Requires positive boxCylinderMargin. Defaults to the closest pair. */
  readonly boxCylinderSearch?: 'closest' | 'chrono10';
  /** Explicit unit seed from box toward cylinder, in world axes.
   * Enables fixed-order radial arithmetic for the chrono10 search. */
  readonly boxCylinderSeed?: readonly number[];
  /** Preview the retained rolling supports for the selected geometry
   * without advancing their age. Requires positive margin and inward radius. */
  readonly boxCylinderPersistence?: boolean;
  /** Optional independent search hints. Leaves the stepper cache unchanged. */
  readonly simplexCache?: ContactSimplexCache;
}

const OPTION_KEYS: ReadonlySet<string> = new Set([
  'margin',
  'simplexCache',
  'boxPlaneEnvelope',
  'boxCylinderMargin',
  'boxCylinderSearch',
  'boxCylinderSeed',
  'boxCylinderPersistence',
]);

/** The proxy of a collider in its body's current pose. */
export const colliderProxy = (world: World, collider: ColliderRecord): Proxy =>
  shapeProxy(collider.shape, colliderPose(world, collider));

/** Reads the contact margin from options, defaulting to `COLLISION_DEFAULTS.margin`. */
function readMargin(options: ContactOptions | undefined): number {
  if (options === undefined) return COLLISION_DEFAULTS.margin;
  requireRecord('contact options', options);
  rejectUnknownKeys('contact options', options, OPTION_KEYS);
  if (options.margin === undefined) return COLLISION_DEFAULTS.margin;
  return readValue('margin', options.margin, {
    components: 1,
    scalar: true,
    rule: 'nonNegative',
  })[0]!;
}

/**
 * Every contact in the world, one manifold per touching collider pair, sorted
 * by collider handles.
 *
 * ```ts
 * const ground = addBody(world, { type: 'static' });
 * addCollider(world, ground, { shape: { type: 'box', halfExtents: [10, 1, 10] }, density: 1 });
 * const ball = addBody(world, { type: 'dynamic', position: [0, 1.4, 0] });
 * addCollider(world, ball, { shape: { type: 'sphere', radius: 0.5 }, density: 1000 });
 * findContacts(world); // one manifold, normal [0, 1, 0], depth 0.1
 * ```
 *
 * The configured broadphase excludes self-pairs and, by default, solid
 * pairs of two prescribed bodies. ActiveCollisionTypes can admit these
 * prescribed pairs. Normals point from `colliderA` to `colliderB`.
 */
export function findContacts(world: World, options?: ContactOptions): ContactManifold[] {
  const margin = readMargin(options);
  const cache = options?.simplexCache;
  return planContacts(world, margin, false, undefined, false, undefined, {
    queryCache: cache,
    boxPlaneEnvelope: options?.boxPlaneEnvelope,
    boxCylinderMargin: options?.boxCylinderMargin,
    boxCylinderSearch: options?.boxCylinderSearch,
    boxCylinderSeed: options?.boxCylinderSeed,
    boxCylinderPersistence: options?.boxCylinderPersistence,
  }).finish().manifolds;
}

function transform(world: World, c: ColliderRecord) {
  const slot = requireSlot(world.bodies, c.body);
  const { position, rotation } = world.bodies.fields;
  return [
    ...position.subarray(3 * slot, 3 * slot + 3),
    ...rotation.subarray(4 * slot, 4 * slot + 4),
  ];
}

const unchanged = (pose: readonly number[], now: number[]) =>
  pose.every((x, k) => Object.is(x, now[k]));

interface ContactShape {
  readonly handle: ColliderHandle;
  readonly record: ColliderRecord;
  readonly pose: Pose;
  readonly prediction?: number;
  readonly envelopeFace?: true;
  readonly pointContact?: 'closest' | 'chrono10';
  readonly seed?: readonly number[];
}

/** Serializable input. Sharing a shape between pairs avoids cloning it repeatedly per job. */
export type ContactPair = readonly [ContactShape, ContactShape];

/** A predictive pair extends the search horizon without inflating either shape.
 * The shared range is part of the cache key and of worker reply validation. */
export function pairMargin(a: ContactShape, b: ContactShape, margin: number): number {
  return a.record.sensor || b.record.sensor
    ? margin
    : Math.max(margin, a.prediction ?? 0, b.prediction ?? 0);
}

/** Test a candidate pair for contact. */
export function testContact(
  pair: ContactPair,
  margin: number,
  planar: boolean,
  simplex?: SimplexSlot
): ContactManifold | undefined {
  const [a, b] = pair;
  const role = trackPair(a.record, b.record);
  if (role === 'skip') return;
  if (role === 'pocket') return pocketContact(pair, pairMargin(a, b, margin));
  const A = shapeProxy(a.record.shape, a.pose);
  const B = shapeProxy(b.record.shape, b.pose);
  if (a.envelopeFace) envelopeFeature(A);
  if (b.envelopeFace) envelopeFeature(B);
  const work = simplex && startContactSearch(pair, planar, simplex);
  margin = pairMargin(a, b, margin);
  const skin = pairSkin(a.record, b.record);
  const slack = skinRoundoff(skin);
  const limit = margin + skin + slack;
  const sample =
    a.pointContact === 'chrono10' ? rollerSampling(pair, A, B, margin, limit) : undefined;
  let near = proximity(A, B, work, sample);
  let clipped: ContactPoint[] | undefined;
  if (work && simplex) {
    // Preserve the ordinary search at both speculative and touching
    // thresholds. Roundoff in a valid witness can otherwise flip an event.
    // A tiny change to a normal can also reverse two equally deep points
    // and change the solver's row order. Recheck extended contact patches.
    if (work.stats.warmStarts) {
      const threshold =
        Math.min(Math.abs(near.separation - limit), Math.abs(near.separation - skin)) <=
        COLLISION_DEFAULTS.tolerance;
      if (!threshold && near.separation <= limit && A.core !== 'point' && B.core !== 'point')
        clipped = manifoldPoints(A, B, near, limit);
      if (threshold || (clipped && clipped.length > 1)) {
        work.seed = undefined;
        delete work.result;
        near = proximity(A, B, work);
        clipped = undefined;
      }
    }
    endContactSearch(work, simplex);
  }
  if (near.separation > limit) return;
  let normal = near.normal;
  // Box2D 3.2.0 evaluates sensor pairs against chains with two-sided distance proxies
  // rather than one-sided solid surface or corner ownership rules.
  const sensorPair = !!(a.record.sensor || b.record.sensor);
  const chainA =
    !sensorPair &&
    a.record.cornerPolicy === 'box2d' &&
    B.planar &&
    b.record.shape.type !== 'segment2d';
  const chainB =
    !sensorPair &&
    b.record.cornerPolicy === 'box2d' &&
    A.planar &&
    a.record.shape.type !== 'segment2d';
  if (chainA || chainB) {
    const patch = chainA
      ? chainPatch(a.record, A, B, near, true)
      : chainPatch(b.record, B, A, near, false);
    if (!patch) return;
    normal = chainA ? patch.normal : neg(patch.normal);
    const adjusted = { ...near, normal };
    if (
      !(chainA
        ? acceptSurfaceContact(b.record, B, adjusted, false, a.record)
        : acceptSurfaceContact(a.record, A, adjusted, true, b.record))
    )
      return;
    clipped = patch.points;
  } else {
    const decA = resolveSurfaceContact(a.record, A, near, true, b.record, true, B);
    if (decA.action === 'reject') return;
    const decB = resolveSurfaceContact(b.record, B, near, false, a.record, true, A);
    if (decB.action === 'reject') return;
    if (decA.action === 'project' || decB.action === 'project') {
      const triangleIsA = decA.action === 'project';
      normal = triangleIsA
        ? [...decA.worldNormal]
        : neg(
            (
              decB as {
                readonly action: 'project';
                readonly worldNormal: readonly [number, number, number];
              }
            ).worldNormal
          );
      const projected = projectedTriangleManifold(A, B, triangleIsA, normal, limit);
      if (projected.length === 0) return;
      const adjusted = { ...near, normal };
      if (
        !(triangleIsA
          ? acceptSurfaceContact(b.record, B, adjusted, false, a.record)
          : acceptSurfaceContact(a.record, A, adjusted, true, b.record))
      )
        return;
      clipped = projected;
    }
  }
  // Keep the geometric witnesses for clipping, sensor tests and the
  // application point. Only the normal constraint uses effective penetration.
  const geometric = a.pointContact
    ? [witnessPoint(near)]
    : (clipped ?? manifoldPoints(A, B, near, limit, a.envelopeFace || b.envelopeFace));
  // A multi-point patch would require another verification on every frame.
  if (simplex?.result && geometric.length > 1) simplex.result = { ...simplex.result, pairs: [] };
  const points =
    skin === 0
      ? geometric
      : geometric.map(({ position, depth }) => {
          const effective = depth + skin;
          return {
            position,
            depth:
              Math.abs(effective) <= slack
                ? 0
                : (chainA || chainB) && geometric.length > 1
                  ? effective
                  : Math.max(-margin, effective),
          };
        });
  const [nx, ny, nz] = normal;
  return {
    colliderA: a.handle,
    colliderB: b.handle,
    bodyA: a.record.body,
    bodyB: b.record.body,
    normal: [nx!, ny!, planar ? 0 : nz!],
    points: planar && !chainA && !chainB ? planarPoints(points) : points,
  };
}

/** Keep cache hits in broadphase order, even when fresh pairs are tested concurrently. */
export function planContacts(
  world: World,
  margin: number,
  recycle: boolean,
  initiators?: ReadonlySet<BodyHandle>,
  predict = false,
  // Refresh geometry on a solver island without discovering new pairs.
  selected?: readonly (readonly [ColliderHandle, ColliderHandle])[],
  {
    queryCache,
    hooks,
    held,
    boxPlaneEnvelope = 0,
    boxCylinderMargin = 0,
    boxCylinderSearch = 'closest',
    boxCylinderSeed,
    boxCylinderPersistence = false,
  }: {
    hooks?: PairHooks | undefined;
    held?: RetainedPairs | undefined;
    queryCache?: ContactSimplexCache | undefined;
    boxPlaneEnvelope?: number | undefined;
    boxCylinderMargin?: number | undefined;
    boxCylinderSearch?: 'closest' | 'chrono10' | undefined;
    boxCylinderSeed?: readonly number[] | undefined;
    boxCylinderPersistence?: boolean | undefined;
  } = {}
) {
  if (
    !Number.isFinite(boxCylinderMargin) ||
    boxCylinderMargin < 0 ||
    (boxCylinderMargin && world.dims !== 3)
  )
    throw new RangeError('boxCylinderMargin requires a nonnegative distance in a 3D world');
  if (boxCylinderSearch !== 'closest' && (boxCylinderSearch !== 'chrono10' || !boxCylinderMargin))
    throw new RangeError('boxCylinderSearch requires a positive boxCylinderMargin for chrono10');
  if (
    typeof boxCylinderPersistence !== 'boolean' ||
    (boxCylinderPersistence && !(boxCylinderMargin && margin > 0))
  )
    throw new RangeError(
      'boxCylinderPersistence requires positive boxCylinderMargin and contact margin'
    );
  if (
    boxCylinderSeed !== undefined &&
    (boxCylinderSearch !== 'chrono10' || !rollerSeedValid(boxCylinderSeed))
  )
    throw new RangeError('boxCylinderSeed requires a unit 3-vector and chrono10 search');
  // Keep worker input and cached profile independent of caller-owned arrays.
  const seed = boxCylinderSeed && [...boxCylinderSeed];
  const rolling =
    boxCylinderPersistence && world.solver.options?.recycleContacts !== false
      ? {
          inward: boxCylinderMargin,
          search: boxCylinderSearch,
          range: margin,
          ...(seed && { seed }),
        }
      : undefined;
  if (
    !Number.isFinite(boxPlaneEnvelope) ||
    boxPlaneEnvelope < 0 ||
    boxPlaneEnvelope > margin / 2 ||
    (boxPlaneEnvelope && world.dims !== 3)
  )
    throw new RangeError(
      'boxPlaneEnvelope requires a 3D world and a distance from zero to half the contact margin'
    );
  const cache =
    queryCache !== undefined ||
    (predict && !selected && world.solver.options?.cacheContactSimplices)
      ? simplexPass(world, queryCache)
      : undefined;
  const { byHandle } = world.colliders;
  const filtering = hooks?.filterContactPair || hooks?.filterIntersectionPair;
  // The sweep writes the next axis order into the snapshot. Stage just that
  // field until the callbacks and core validation succeed.
  const scan =
    (filtering || boxCylinderMargin) && !selected && world.solver.options?.broadphase !== 'tree'
      ? { ...world, broadphase: { ...world.broadphase } }
      : world;
  const broadphase =
    selected ??
    (world.solver.options?.broadphase === 'tree'
      ? treePairs(world, margin, initiators, predict, held)
      : sweepAndPrune(scan, margin, initiators, predict, held));
  let observe: Set<number> | undefined;
  let admitted = 0;
  const candidates =
    filtering && hooks
      ? broadphase.filter(([a, b]) => {
          const decision = filterPair(world, hooks, a, b);
          if (decision === null) return false;
          if (decision === SolverFlags.EMPTY) (observe ??= new Set()).add(admitted);
          admitted++;
          return true;
        })
      : broadphase;
  const planar = isPlanar(world);
  const pending: ContactPair[] = [];
  const hits = new Map<number, { original: CachedManifold; current: ContactManifold }>();
  const limit = getContactRecycleDistance(world);
  const excluded = world.solver.freshContacts;
  const eligible = (a: ColliderHandle, b: ColliderHandle) =>
    // A third body's participation can change a seam without moving either
    // member of the pair. Never recycle a manifold on those boxes.
    // The effective corner positions depend on the current plane normal.
    !(boxCylinderMargin && boxCylinderPair(byHandle.get(a)!, byHandle.get(b)!)) &&
    !(boxPlaneEnvelope && boxPlanePair(byHandle.get(a)!, byHandle.get(b)!)) &&
    !byHandle.get(a)!.trackShoe?.roller &&
    !byHandle.get(b)!.trackShoe?.roller &&
    !byHandle.get(a)!.fixInternalEdges &&
    !byHandle.get(b)!.fixInternalEdges &&
    !hasVoxelLinks(world, byHandle.get(a)!) &&
    !hasVoxelLinks(world, byHandle.get(b)!) &&
    (held?.separation?.enabled(a, b) ??
      (!excluded ||
        (!excluded.has(byHandle.get(a)!.body) && !excluded.has(byHandle.get(b)!.body))));
  const inputs = new Map<ColliderHandle, ContactShape>();
  const pass: TriangleEdgePass = new Set();
  function input(handle: ColliderHandle) {
    let shape = inputs.get(handle);
    if (!shape) {
      const record = byHandle.get(handle)!;
      const prediction = predict && world.solver.bodyOptions?.get(record.body)?.softCcdPrediction;
      shape = {
        handle,
        record:
          record.fixInternalEdges && record.shape.type !== 'triangle'
            ? contactFaces(world, record)
            : record,
        pose: colliderPose(world, record),
        ...(prediction && { prediction }),
      };
      inputs.set(handle, shape);
    }
    return shape;
  }
  // Triangles get their edge data on the first solid pair, because sensor pairs do not use it.
  // Solid pairs share one annotated shape, so a worker job clones it only once.
  const edged = new Map<ColliderHandle, ContactShape>();
  function withEdges(shape: ContactShape, other: ContactShape): ContactShape {
    const { handle, record } = shape;
    if (
      record.shape.type !== 'triangle' ||
      !record.fixInternalEdges ||
      record.sensor ||
      other.record.sensor
    )
      return shape;
    let surface = edged.get(handle);
    if (!surface) {
      surface = {
        ...shape,
        record: contactFaces(world, record, undefined, undefined, undefined, pass),
      };
      edged.set(handle, surface);
    }
    return surface;
  }
  function forPair(shape: ContactShape, other: ContactShape): ContactShape {
    if (!hasVoxelLinks(world, shape.record)) {
      if (
        boxPlaneEnvelope &&
        shape.record.shape.type === 'box' &&
        boxPlanePair(shape.record, other.record)
      )
        return envelopeBox(shape, other, boxPlaneEnvelope);
      return withEdges(shape, other);
    }
    return { ...shape, record: contactFaces(world, shape.record, other.record) };
  }
  for (let index = 0; index < candidates.length; index++) {
    const [ha, hb] = candidates[index]!;
    const old = recycle && world.solver.manifolds?.get(ha + ':' + hb);
    if (
      old &&
      !old.rollerPatch &&
      old.margin === pairMargin(input(ha), input(hb), margin) &&
      eligible(ha, hb)
    ) {
      const a = byHandle.get(ha)!,
        b = byHandle.get(hb)!;
      const nowA = transform(world, a),
        nowB = transform(world, b);
      let current: ContactManifold | undefined;
      if (unchanged(old.poseA, nowA) && unchanged(old.poseB, nowB))
        current = structuredClone(old.manifold);
      else if (limit > 0 && !a.sensor && !b.sensor && !a.oneSided && !b.oneSided)
        current = transport(old, nowA, nowB, limit);
      if (current) {
        hits.set(index, { original: old, current });
        continue;
      }
    }
    const a = input(ha),
      b = input(hb);
    if (
      boxCylinderMargin &&
      boxCylinderPair(a.record, b.record) &&
      !hasVoxelLinks(world, a.record) &&
      !hasVoxelLinks(world, b.record)
    )
      pending.push([
        rollerContactShape(a, boxCylinderMargin, boxCylinderSearch, seed),
        rollerContactShape(b, boxCylinderMargin, boxCylinderSearch, seed),
      ]);
    else pending.push([forPair(a, b), forPair(b, a)]);
  }
  if (scan !== world) world.broadphase.order = scan.broadphase.order;
  const simplices = cache && pending.map(cache.slot);
  return { pending, margin, planar, finish, simplices };

  function finish(results?: readonly (ContactManifold | undefined)[]) {
    // Retain fresh Box witnesses even at zero distance. An ordinary
    // solve must also expire optional roller history. Queries do not
    // publish this map.
    const saveWitnesses = recycle || held?.separation;
    const next =
      saveWitnesses || (predict && (rolling || (!selected && world.solver.manifolds?.size)))
        ? new Map<string, CachedManifold>()
        : undefined;
    const manifolds: ContactManifold[] = [];
    const passive = observe && new Set<ContactManifold>();
    let slot = 0;
    for (let index = 0; index < candidates.length; index++) {
      const old = hits.get(index);
      const simplex = old ? undefined : simplices?.[slot];
      const pair = rolling && !old ? pending[slot] : undefined;
      let manifold = old
        ? old.current
        : results
          ? results[slot++]
          : testContact(pending[slot++]!, margin, planar, simplex);
      if (cache) {
        const [a, b] = candidates[index]!;
        cache.record(a, b, !!old, simplex);
      }
      if (
        pair?.[0].pointContact &&
        rolling &&
        !excluded?.has(pair[0].record.body) &&
        !excluded?.has(pair[1].record.body)
      ) {
        const [a, b] = pair;
        const key = a.handle + ':' + b.handle;
        const previous = world.solver.manifolds?.get(key);
        const distance = pairMargin(a, b, margin);
        manifold = rollerPatch(
          pair,
          rolling,
          manifold,
          previous?.margin === distance ? previous : undefined
        );
        if (manifold) {
          manifolds.push(manifold);
          next?.set(key, {
            manifold: structuredClone(manifold),
            poseA: transform(world, a.record),
            poseB: transform(world, b.record),
            rollerPatch: rolling,
            margin: distance,
          });
        }
        continue;
      }
      if (!manifold) continue;
      if (observe?.has(index)) passive!.add(manifold);
      manifolds.push(manifold);
      if (next && saveWitnesses) {
        const [ha, hb] = candidates[index]!;
        if (!eligible(ha, hb)) continue;
        next.set(
          ha + ':' + hb,
          old?.original ?? {
            manifold: structuredClone(manifold),
            poseA: transform(world, byHandle.get(ha)!),
            poseB: transform(world, byHandle.get(hb)!),
            margin: pairMargin(input(ha), input(hb), margin),
          }
        );
      }
    }
    const added = next && held?.separation ? held.separation.update(manifolds, next) : 0;
    let pairs = candidates.length;
    if (added) {
      // Both broadphase boxes have padding. Some retained gaps were
      // tested and others fell outside both boxes. Count each pair once.
      const tested = new Set(candidates.map(([a, b]) => a + ':' + b));
      for (const m of manifolds) if (!tested.has(m.colliderA + ':' + m.colliderB)) pairs++;
    }
    return {
      manifolds,
      next,
      recycled: hits.size + added,
      pairs,
      ...(passive && { passive }),
      ...(cache && { simplices: cache.finish() }),
      ...(held && { allocated: held.allocation() }),
    };
  }
}

/** Points closer than this in the plane are one 2-D contact, metres. */
const PLANAR_MERGE = 1e-6;

/** Merge coincident points when clipping yields a single endpoint. */
function planarPoints(points: readonly ContactPoint[]): ContactPoint[] {
  const out: ContactPoint[] = [];
  for (const point of points) {
    const [x, y] = point.position;
    const twin = out.findIndex(
      (p) => Math.hypot(p.position[0] - x, p.position[1] - y) <= PLANAR_MERGE
    );
    const flat: ContactPoint = { position: [x, y, 0], depth: point.depth };
    if (twin < 0) out.push(flat);
    else if (point.depth > out[twin]!.depth) out[twin] = flat;
  }
  return out;
}
