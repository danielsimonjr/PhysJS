/** Bounded per-pair search state for scene contact passes. */
import {
  SOLVER_DEFAULTS,
  type ColliderHandle,
  type ContactSimplex,
  type ContactSimplexState,
  type ShapeDescriptor,
  type World,
} from '@danielsimonjr/physjs-core';
import type { ContactPair } from './contacts';
import type { SimplexWork } from './simplex-cache';
import type { Vec } from './vector';

/** Work measured in the last scene pass, continuous step or recording replay. */
export interface ContactSimplexStats {
  /** Eligible core distance evaluations, including threshold rechecks. */
  readonly evaluations: number;
  /** Planar edges, spatial GJK passes and seed checks. Excludes EPA. */
  readonly iterations: number;
  /** Verified hints that provided the final answer. */
  readonly warmStarts: number;
  /** Hints rejected for geometric, contact threshold or patch-ordering reasons. */
  readonly fallbacks: number;
  /** Number of retained collider pairs after any invalidations. */
  readonly entries: number;
}

/** Explicit scene search hints. Kept separate from world snapshots and solver impulses. */
export interface ContactSimplexCache {
  readonly stats: ContactSimplexStats;
  clear(): void;
}

interface Binding {
  state?: ContactSimplexState;
  shapes: Map<ColliderHandle, ShapeDescriptor>;
}
const bindings = new WeakMap<ContactSimplexCache, Binding>();

function stats(state?: ContactSimplexState): ContactSimplexStats {
  return Object.freeze({
    evaluations: state?.evaluations ?? 0,
    iterations: state?.iterations ?? 0,
    warmStarts: state?.warmStarts ?? 0,
    fallbacks: state?.fallbacks ?? 0,
    entries: state?.pairs.size ?? 0,
  });
}

/** Cache convex search hints across contact queries or continuous steps. */
export function createContactSimplexCache(): ContactSimplexCache {
  const cache: ContactSimplexCache = Object.freeze({
    get stats() {
      return stats(bindings.get(cache)!.state);
    },
    clear() {
      bindings.set(cache, { shapes: new Map() });
    },
  });
  cache.clear();
  return cache;
}

/** Enable or disable simplex verification on outer contact passes. */
export function setContactSimplexCaching(world: World, enabled: boolean) {
  if (typeof enabled !== 'boolean') throw new TypeError('expected a boolean simplex caching flag');
  const options = world.solver.options ?? { ...SOLVER_DEFAULTS, warmStart: true, sleeping: true };
  if (isContactSimplexCachingEnabled(world) !== enabled)
    Object.assign(world.solver, { options: { ...options, cacheContactSimplices: enabled } });
  if (!enabled) delete world.solver.contactSimplices;
}

/** Check the solver flag separately from manifold and impulse recycling. */
export function isContactSimplexCachingEnabled(world: World): boolean {
  return world.solver.options?.cacheContactSimplices === true;
}

/** Last outer contact pass. Internal solver island substeps are excluded. */
export function getContactSimplexStats(world: World): ContactSimplexStats {
  return stats(world.solver.contactSimplices);
}

/** Only finite vertex cores can be represented by bounded indices. */
export function vertexCount(shape: ShapeDescriptor) {
  switch (shape.type) {
    case 'circle':
    case 'sphere':
      return 1;
    case 'capsule':
    case 'capsule2d':
    case 'segment':
    case 'segment2d':
      return 2;
    case 'rectangle':
    case 'roundedRectangle':
      return 4;
    case 'box':
    case 'roundedBox':
      return 8;
    default:
      return 'vertices' in shape ? shape.vertices.length : 0;
  }
}

// Never trust local coordinates from workers or old snapshots. Reconstruct
// every vertex from the current shape and verify its support before reuse.
function vertex(shape: ShapeDescriptor, i: number): Vec {
  switch (shape.type) {
    case 'sphere':
      return [0, 0, 0];
    case 'capsule':
      return i ? [0, shape.halfHeight, 0] : [-0, -shape.halfHeight, -0];
    case 'box':
    case 'roundedBox':
      return Array.from(shape.halfExtents, (x, k) => (i & (1 << k) ? x : -x));
    default:
      if ('vertices' in shape) return Array.from(shape.vertices[i]!);
  }
  throw new RangeError('unsupported simplex core');
}

function index(shape: ShapeDescriptor, p: Vec) {
  switch (shape.type) {
    case 'sphere':
      return 0;
    case 'capsule':
      return p[1]! > 0 ? 1 : 0;
    case 'box':
    case 'roundedBox':
      return (p[0]! > 0 ? 1 : 0) | (p[1]! > 0 ? 2 : 0) | (p[2]! > 0 ? 4 : 0);
    default:
      if ('vertices' in shape)
        return shape.vertices.findIndex((v) => v[0] === p[0] && v[1] === p[1] && v[2] === p[2]);
  }
  return -1;
}

/** Pending state lives in a plan, never in the source world or in a manifold. */
export interface SimplexSlot {
  readonly seed: ContactSimplex;
  result?: {
    readonly pairs: ContactSimplex;
    readonly iterations: number;
    readonly warm: boolean;
    readonly rechecked: boolean;
  };
}

export function validSimplex(pairs: ContactSimplex, a: number, b: number, planar: boolean) {
  return (
    pairs.length <= (planar ? 2 : 3) &&
    pairs.every(
      ([i, j]) => Number.isInteger(i) && i >= 0 && i < a && Number.isInteger(j) && j >= 0 && j < b
    )
  );
}

export function startContactSearch(
  [a, b]: ContactPair,
  planar: boolean,
  slot: SimplexSlot
): SimplexWork {
  return startSearch(a.record.shape, b.record.shape, planar, slot.seed);
}

function startSearch(
  A: ShapeDescriptor,
  B: ShapeDescriptor,
  planar: boolean,
  seed: ContactSimplex
): SimplexWork {
  return {
    a: A,
    b: B,
    seed: !seed.length
      ? undefined
      : planar
        ? { kind: 'planar', pairs: seed }
        : { kind: 'spatial', pairs: seed.map(([i, j]) => ({ a: vertex(A, i), b: vertex(B, j) })) },
    stats: { evaluations: 0, iterations: 0, warmStarts: 0, fallbacks: 0, geometryChanged: false },
  };
}

function indices({ a, b, result }: SimplexWork): ContactSimplex {
  if (!result) return [];
  return result.kind === 'planar'
    ? result.pairs
    : result.pairs.map((p) => [index(a, p.a), index(b, p.b)] as const);
}

export function endContactSearch(work: SimplexWork, slot: SimplexSlot) {
  const { stats } = work;
  const warm = stats.warmStarts > 0 && stats.evaluations === 1;
  const pairs = warm ? slot.seed : indices(work);
  slot.result = { pairs, iterations: stats.iterations, warm, rechecked: stats.evaluations > 1 };
}

/** Retain just the previous broadphase candidates that yielded a separating
 * simplex. A query binding also checks shape identity after edits or restore. */
export function simplexPass(world: World, cache?: ContactSimplexCache) {
  const binding = cache === undefined ? undefined : bindings.get(cache);
  if (cache !== undefined && !binding)
    throw new TypeError('expected a cache from createContactSimplexCache');
  const prior = binding ? binding.state : world.solver.contactSimplices;
  const next: ContactSimplexState = {
    pairs: new Map(),
    evaluations: 0,
    iterations: 0,
    warmStarts: 0,
    fallbacks: 0,
  };
  const shapes = binding ? new Map<ColliderHandle, ShapeDescriptor>() : undefined;
  function slot([a, b]: ContactPair): SimplexSlot | undefined {
    const A = a.record.shape,
      B = b.record.shape;
    if (a.record.cornerPolicy === 'box2d' || b.record.cornerPolicy === 'box2d') return;
    const na = vertexCount(A),
      nb = vertexCount(B);
    // Spatial point/segment pairs have a direct analytical solution.
    if (!na || !nb || (world.dims === 3 ? na <= 2 && nb <= 2 : na === 1 && nb === 1)) return;
    const old = prior?.pairs.get(a.handle + ':' + b.handle);
    const same =
      !binding || (binding.shapes.get(a.handle) === A && binding.shapes.get(b.handle) === B);
    return { seed: old && same && validSimplex(old, na, nb, world.dims === 2) ? old : [] };
  }
  function record(a: ColliderHandle, b: ColliderHandle, cached: boolean, work?: SimplexSlot) {
    if (!cached && !work) return;
    const key = a + ':' + b;
    if (cached) {
      const old = prior?.pairs.get(key);
      if (old) next.pairs.set(key, old);
      return;
    }
    const sample = work!.result!;
    next.evaluations += sample.rechecked ? 2 : 1;
    next.iterations += sample.iterations;
    if (sample.warm) next.warmStarts++;
    else if (work!.seed.length) next.fallbacks++;
    if (!sample.pairs.length) return;
    next.pairs.set(key, sample.pairs);
    if (shapes) {
      shapes.set(a, world.colliders.byHandle.get(a)!.shape);
      shapes.set(b, world.colliders.byHandle.get(b)!.shape);
    }
  }
  function finish() {
    if (cache) bindings.set(cache, { state: next, shapes: shapes! });
    return next;
  }
  return { slot, record, finish };
}

/** Keep speculative searches private across CCD retries. Only verified vertex
 * indices are published after a successful step or a complete recording. */
export function sweepPass(cache: ContactSimplexCache | undefined, planar: boolean) {
  if (cache === undefined) return;
  const binding = bindings.get(cache);
  if (!binding) throw new TypeError('expected a cache from createContactSimplexCache');
  type Entry = { a: ColliderHandle; b: ColliderHandle; work: SimplexWork };
  const stats = {
    evaluations: 0,
    iterations: 0,
    warmStarts: 0,
    fallbacks: 0,
    geometryChanged: false,
  };
  let active = new Map<string, Entry>();
  let previous: Map<string, Entry> | undefined;
  function search(a: ColliderHandle, b: ColliderHandle, A: ShapeDescriptor, B: ShapeDescriptor) {
    const na = vertexCount(A),
      nb = vertexCount(B);
    if (!na || !nb || (planar ? na === 1 && nb === 1 : na <= 2 && nb <= 2)) return;
    const key = a + ':' + b;
    const prior = active.get(key) ?? previous?.get(key);
    if (prior && prior.work.a === A && prior.work.b === B) {
      active.set(key, prior);
      return prior.work;
    }
    const old =
      !previous && binding!.shapes.get(a) === A && binding!.shapes.get(b) === B
        ? binding!.state?.pairs.get(key)
        : undefined;
    const seed = old && validSimplex(old, na, nb, planar) ? old : [];
    const work = { ...startSearch(A, B, planar, seed), stats };
    active.set(key, { a, b, work });
    return work;
  }
  function nextFrame() {
    // Keep the previous frame available for one more pass. New handles or
    // changed geometry cannot borrow a previous child or fallback sphere.
    previous = active;
    active = new Map();
  }
  function finish() {
    const shapes = new Map<ColliderHandle, ShapeDescriptor>();
    const pairs = new Map<string, ContactSimplex>();
    for (const [key, { a, b, work }] of active) {
      const seed = indices(work);
      if (!seed.length || !validSimplex(seed, vertexCount(work.a), vertexCount(work.b), planar))
        continue;
      shapes.set(a, work.a);
      shapes.set(b, work.b);
      pairs.set(key, seed);
    }
    bindings.set(cache!, {
      shapes,
      state: {
        pairs,
        evaluations: stats.evaluations,
        warmStarts: stats.warmStarts,
        iterations: stats.iterations,
        fallbacks: stats.fallbacks,
      },
    });
  }
  return { search, nextFrame, finish };
}

export type SweepPass = ReturnType<typeof sweepPass>;
