/**
 * Collision results: contact manifolds from `findContacts`, ray hits from
 * `raycast`. Vectors are world-frame `[x, y, z]` arrays.
 */

import type { BodyHandle } from './body';
import type { ColliderHandle } from './collider';

/** An axis-aligned bounding box, world frame, metres. */
export interface Aabb {
  /** Lowest corner. */
  readonly min: readonly [number, number, number];
  /** Highest corner. */
  readonly max: readonly [number, number, number];
}

/** One point of a contact manifold. */
export interface ContactPoint {
  /** Contact between the geometric surfaces before contact skins, metres.
   * Usually the midpoint. A Box2D chain vertex pair uses the segment endpoint. */
  readonly position: readonly [number, number, number];
  /** Penetration including both contact skins, metres. A negative value
   * denotes separation. A Box2D chain patch may clip beyond the pair margin. */
  readonly depth: number;
  /** Optional rolling support. Each point keeps its own A-to-B world normal
   * and lever arms on the effective surfaces. Local anchors include the
   * contact envelope and are in the collider frames. */
  readonly roller?: {
    readonly normal: readonly [number, number, number];
    readonly pointA: readonly [number, number, number];
    readonly pointB: readonly [number, number, number];
    readonly localA: readonly [number, number, number];
    readonly localB: readonly [number, number, number];
    /** Number of successful transports of this point since its last refresh. */
    readonly age: number;
  };
}

/** The contact between two colliders. */
export interface ContactManifold {
  /** First collider; the lower handle of the pair. */
  readonly colliderA: ColliderHandle;
  /** Second collider. */
  readonly colliderB: ColliderHandle;
  /** Body of `colliderA`. */
  readonly bodyA: BodyHandle;
  /** Body of `colliderB`. */
  readonly bodyB: BodyHandle;
  /** Unit normal pointing from A to B. Rolling patches use the first point's normal. */
  readonly normal: readonly [number, number, number];
  /** Contact points, deepest first except for persistent rolling slots. At most `COLLISION_DEFAULTS.maxManifoldPoints`. */
  readonly points: readonly ContactPoint[];
}

/** The nearest collider a ray hits. */
export interface RayHit {
  /** Collider hit. */
  readonly collider: ColliderHandle;
  /** Body of the collider. */
  readonly body: BodyHandle;
  /** Distance along the ray, metres. */
  readonly distance: number;
  /** Hit point, metres. */
  readonly point: readonly [number, number, number];
  /** Unit surface normal at the hit, facing the ray origin. */
  readonly normal: readonly [number, number, number];
}

/** Sweep-and-prune state kept between calls, so the sort starts nearly sorted. */
export interface BroadphaseState {
  /** Collider handles in the order of the last sweep. */
  order: ColliderHandle[];
}
