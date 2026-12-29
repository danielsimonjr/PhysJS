/** Event records queued by `step` and returned by `drainEvents`. */

import type { BodyEventName, PairEventName } from '../catalog/events';
import type { BodyHandle } from './body';
import type { ColliderHandle } from './collider';

interface PairHandles {
  /** Lower collider handle of the pair. */
  readonly colliderA: ColliderHandle;
  /** Higher collider handle of the pair. */
  readonly colliderB: ColliderHandle;
  /** Body of `colliderA`. */
  readonly bodyA: BodyHandle;
  /** Body of `colliderB`. */
  readonly bodyB: BodyHandle;
}

/** A solved impact, reported at the fastest approaching point of a manifold. */
export interface HitEvent extends PairHandles {
  readonly type: 'hit';
  readonly point: readonly [number, number, number];
  /** Unit normal from collider A toward B. */
  readonly normal: readonly [number, number, number];
  /** Closing velocity measured before the velocity solve, m/s. */
  readonly approachSpeed: number;
  readonly normalImpulse: number;
}

/** Normal forces acting on collider B over one solver step, in newtons. */
export interface ContactForceEvent extends PairHandles {
  readonly type: 'contactForce';
  readonly totalForce: readonly [number, number, number];
  readonly totalForceMagnitude: number;
  readonly maxForceDirection: readonly [number, number, number];
  readonly maxForceMagnitude: number;
  readonly pointCount: number;
}

/** An overlap transition, impact or contact force. */
export type PairEvent =
  | (PairHandles & { readonly type: Exclude<PairEventName, 'contactForce' | 'hit'> })
  | ContactForceEvent
  | HitEvent;

/** A body fell asleep or woke up. */
export interface BodyEvent {
  /** Event type. */
  readonly type: BodyEventName;
  /** The body. */
  readonly body: BodyHandle;
}

/** Any event. */
export type PhysicsEvent = PairEvent | BodyEvent;
