/** A single ordered pair's warm start. No world state or query results are retained. */
import type { ShapeDescriptor } from '@danielsimonjr/physjs-core';
import type { Vec } from './vector';

/** Work performed by the last completed distance or time-of-impact query. */
export interface SimplexCacheStats {
  /** Number of distance evaluations, including all advancement samples. */
  readonly evaluations: number;
  /** Evaluations answered by reprojecting and verifying a saved simplex. */
  readonly warmStarts: number;
  /** Saved simplices that failed verification and caused a fresh search. */
  readonly fallbacks: number;
  /** Planar edge visits, spatial GJK passes and warm-start checks. Excludes EPA. */
  readonly iterations: number;
  /** The ordered geometry changed since the previous completed query. */
  readonly geometryChanged: boolean;
}

/** Opaque, reusable cache for one pair. Create one with createSimplexCache(). */
export interface SimplexCache {
  /** Vertex pairs in the last separating simplex, or zero if empty. */
  readonly count: number;
  /** Immutable counters for the last completed query. */
  readonly stats: SimplexCacheStats;
  /** Discard the simplex, geometry binding and counters. */
  clear(): void;
}

export type PlanarPair = readonly [number, number];
export type SpatialPair = { readonly a: Vec; readonly b: Vec };
type Seed =
  | { kind: 'planar'; pairs: readonly PlanarPair[] }
  | { kind: 'spatial'; pairs: readonly SpatialPair[] };
interface State {
  readonly key?: string;
  readonly seed?: Seed;
  readonly stats: SimplexCacheStats;
}

const empty = Object.freeze({
  evaluations: 0,
  iterations: 0,
  warmStarts: 0,
  fallbacks: 0,
  geometryChanged: false,
});
const states = new WeakMap<SimplexCache, State>();

/** Create an empty simplex cache for shapeDistance and timeOfImpact. A cache
 * can be reused with new poses or geometry. Failed queries leave it intact. */
export function createSimplexCache(): SimplexCache {
  const cache: SimplexCache = Object.freeze({
    get count() {
      return states.get(cache)!.seed?.pairs.length ?? 0;
    },
    get stats() {
      return states.get(cache)!.stats;
    },
    clear() {
      states.set(cache, { stats: empty });
    },
  });
  cache.clear();
  return cache;
}

/** A transaction spans all the distance evaluations inside a single sweep. */
interface BoundWork extends SimplexWork {
  readonly cache: SimplexCache;
  readonly key: string;
}

/** Reprojection data shared by pair queries and scene contact passes. */
export interface SimplexWork {
  readonly a: ShapeDescriptor;
  readonly b: ShapeDescriptor;
  readonly stats: { -readonly [K in keyof SimplexCacheStats]: SimplexCacheStats[K] };
  seed: Seed | undefined;
  result?: Seed;
}

export function beginSimplex(
  cache: SimplexCache | undefined,
  a: ShapeDescriptor,
  b: ShapeDescriptor
): BoundWork | undefined {
  if (cache === undefined) return;
  const previous = states.get(cache);
  if (!previous) throw new TypeError('expected a cache from createSimplexCache');
  // copyShape has normalized all inputs to finite numbers in catalog order.
  // Bind the cache to all geometric parameters, including vertex order.
  const key = JSON.stringify([a, b]);
  const geometryChanged = previous.key !== undefined && previous.key !== key;
  return {
    cache,
    key,
    a,
    b,
    stats: { ...empty, geometryChanged },
    seed: geometryChanged ? undefined : previous.seed,
  };
}

/** A terminal core touch may not have a unique separating simplex. Keep the
 * last verified one from this call only, so a later cast can start there. */
export function rememberSimplex(work: SimplexWork, seed: Seed) {
  work.result = work.seed = seed;
}

export function finishSimplex(work: BoundWork | undefined) {
  if (!work) return;
  states.set(work.cache, {
    key: work.key,
    ...(work.result && { seed: work.result }),
    stats: Object.freeze(work.stats),
  });
}
