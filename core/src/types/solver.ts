/** Contact solver state kept between steps. */

import type { Aabb, ContactManifold } from './collision';
import type { SolverDefaults } from '../config';
import type { BodyHandle } from './body';
import type { ColliderHandle } from './collider';
import type { JointHandle } from './joint';

/** The impulses of one contact point, kept to warm-start the next step. */
export interface CachedImpulse {
  /** Contact position, world frame, metres. */
  readonly position: readonly [number, number, number];
  /** Contact positions in both body frames. Legacy cache entries only have a world position. */
  readonly localA?: readonly number[];
  readonly localB?: readonly number[];
  /** Previous world contact normal, used to transport tangential impulses. */
  readonly direction?: readonly number[];
  /** Optional reference state for a retained Box3D mesh or solid footprint.
   * The local anchors stay fixed until the next geometric refresh. */
  readonly meshAnchor?: {
    readonly index: number;
    readonly count: number;
    readonly depth: number;
    readonly rotationA: readonly number[];
    readonly rotationB: readonly number[];
    /** Clipped face and edge identities for solid hulls. */
    readonly feature?: string;
    /** Native single-precision anchors need a wider matching tolerance. */
    readonly imported?: true;
  };
  /** Participating reduced-coordinate endpoints and step length, absent on rigid pairs. */
  readonly articulation?: {
    readonly linkA: string | undefined;
    readonly linkB: string | undefined;
    readonly dt: number;
  };
  /** Free angular impulses on body B in world coordinates (N m s). The
   * radius-scaled manifold impulse is shared according to normal load. */
  readonly angular?: {
    readonly dt: number;
    readonly rolling?: readonly number[];
    readonly spinning?: readonly number[];
    readonly radius?: readonly number[];
  };
  /** Smooth-contact (SMC) persistent tangential elastic displacement and onset speed. */
  readonly smc?: {
    /** Accumulated world-space tangential elastic displacement [dx, dy, dz], metres. */
    readonly shear: readonly [number, number, number];
    /** Approach speed at contact onset (m/s), used by Flores hysteresis damping. */
    readonly impactSpeed: number;
  };
  /** Accumulated normal impulse, N s. */
  readonly normal: number;
  /** Accumulated impulses along the two tangents, N s. */
  readonly tangent: readonly [number, number];
}

/** A pair of colliders in contact. */
export interface TouchingPair {
  /** No begin event was emitted. Used to suppress an unmatched end on removal. */
  readonly silentStart?: true;
  /** Lower collider handle. */
  readonly colliderA: ColliderHandle;
  /** Higher collider handle. */
  readonly colliderB: ColliderHandle;
  /** Body of `colliderA`. */
  readonly bodyA: BodyHandle;
  /** Body of `colliderB`. */
  readonly bodyB: BodyHandle;
}

/** Immutable geometry and reference poses from the last full narrowphase test. */
export interface CachedManifold {
  readonly manifold: ContactManifold;
  /** Optional moving box/cylinder supports, distinct from ordinary geometry recycling. */
  readonly rollerPatch?: {
    readonly inward: number;
    readonly search: 'closest' | 'chrono10';
    readonly seed?: readonly number[];
    readonly range: number;
  };
  readonly poseA: readonly number[];
  readonly poseB: readonly number[];
  readonly margin: number;
}

/** Contact response and constraint solver work requested by a dynamic body. */
export interface BodySolverOptions {
  /** Higher groups impose one-way contact on lower groups. Integer in [-127, 127]. */
  readonly dominanceGroup?: number;
  /** Velocity of this body seen by lower groups. Defaults to the current point velocity. */
  readonly dominanceMotion?: 'moving' | 'stationary';
  /** Additional projected Gauss-Seidel sweeps. The highest request in a connected island wins. */
  readonly additionalPgsIterations?: number;
  /** Extra integration and constraint substeps for this body's rigid island.
   * The maximum connected request is added to the default one substep. */
  readonly additionalSolverIterations?: number;
  /** Include this body in selective time-of-impact sweeps. Default false. */
  readonly ccdEnabled?: boolean;
  /** Speculative contact range in metres, in addition to the usual skin. Default zero. */
  readonly softCcdPrediction?: number;
  /** Allow automatic sleep whenever the world also permits it. */
  readonly canSleep?: boolean;
  /** Per-body rest thresholds in m/s, rad/s and seconds. Default to the world values. */
  readonly sleepLinearSpeed?: number;
  readonly sleepAngularSpeed?: number;
  readonly sleepTime?: number;
}

/** A verified separating simplex references only indices in the two local cores. */
export type ContactSimplex = readonly (readonly [number, number])[];

/** Contact search hints and work counters from a completed detection pass. */
export interface ContactSimplexState {
  readonly pairs: Map<string, ContactSimplex>;
  evaluations: number;
  iterations: number;
  warmStarts: number;
  fallbacks: number;
}

/** What the solver carries from one step to the next. */
export interface SolverState {
  /** Resolved per-world settings. Absent in earlier snapshots. */
  readonly options?: SolverDefaults & {
    /** Normal compliance as an implicit unilateral spring (N/m) and damper (N s/m). */
    readonly contactStiffness?: number;
    readonly contactDamping?: number;
    /** Reuse contact geometry. Defaults to true when contactRecycleDistance is positive. */
    readonly recycleContacts?: boolean;
    /** Verify the last separating simplex before a fresh narrowphase search. Default false. */
    readonly cacheContactSimplices?: boolean;
    /** Maximum relative motion for transporting a manifold, in metres. Defaults to exact poses only. */
    readonly contactRecycleDistance?: number;
    /** Candidate search for discrete contacts and continuous sweeps. Defaults to sweep. */
    readonly broadphase?: 'sweep' | 'tree';
    /** Coulomb disk on total impulse, compression-only friction, or associated cone projection. */
    readonly frictionModel?: 'coulomb' | 'compression' | 'cone';
    /** Per-collider Smooth Contact (SMC) normal force law: 'hertz' (Tsuji), 'hooke', or 'flores'. */
    readonly contactForceModel?: 'hertz' | 'hooke' | 'flores';
    /** SMC tangential elastic history model: 'none', 'oneStep', or 'multiStep' (Mindlin). */
    readonly tangentialDisplacementModel?: 'none' | 'oneStep' | 'multiStep';
    /** SMC adhesion model: 'constant' (adhesion in N) or 'dmt' (work of adhesion in J/m^2). */
    readonly adhesionModel?: 'constant' | 'dmt';
    /** Characteristic impact speed (m/s) used by Hooke SMC stiffness scaling. Defaults to 1. */
    readonly characteristicImpactVelocity?: number;
    /** Characteristic curvature radius (m) for flat-on-flat SMC pairs. Defaults to 0.05. */
    readonly characteristicRadius?: number;
    /** Optional world-wide linear speed cap applied after constraint solves, m/s. */
    readonly maxLinearSpeed?: number;
    /** Optional default hit-event approach speed threshold, m/s. */
    readonly hitSpeedThreshold?: number;
    readonly warmStart: boolean;
    readonly sleeping: boolean;
  };
  /** Non-default settings keyed by complete generation-tagged handles. */
  bodyOptions?: Map<BodyHandle, Required<BodySolverOptions>>;
  /** Body handles that always request fresh contact geometry. */
  freshContacts?: Map<BodyHandle, true>;
  /** Previous narrowphase results, present only when recycling contacts. */
  manifolds?: Map<string, CachedManifold>;
  /** Present only after a simulation pass with simplex caching enabled. */
  contactSimplices?: ContactSimplexState;
  /** Optional Box2D graph assignments, relaxed impulses and compression loads. */
  box2D?: {
    readonly step: number;
    readonly colors: Map<string, number>;
    /** Stable serial order within the overflow colour. */
    overflowJoints?: JointHandle[];
    /** Serial contact keys, after all overflow joints. */
    overflowContacts?: string[];
    /** New and reactivated joints in their graph insertion order. */
    insertions?: JointHandle[];
    /** End before a possible same-frame re-entry after a topology edit. */
    ended?: Map<string, true>;
    /** Allocated broadphase contacts can outlive their manifolds. */
    allocated?: {
      /** Pairs awaiting proxy movement after an excluding joint was removed. */
      readonly deferred?: ReadonlyMap<string, true>;
      /** Released pair slots are reused in reverse release order. */
      readonly free?: readonly number[];
      readonly bounds: ReadonlyMap<ColliderHandle, Aabb>;
      readonly pairs: readonly {
        /** Broadphase slot. Contact transitions run in increasing slot order. */
        readonly slot?: number;
        /** In ordered Box3D replay the higher handle was the first contact
         * endpoint before dispatch by shape type. Omitted on older captures. */
        readonly reversed?: true;
        readonly colliderA: ColliderHandle;
        readonly colliderB: ColliderHandle;
      }[];
    };
    /** Excluding joints destroyed between detection intervals. */
    removed?: Map<string, true>;
    /** Bodies with an explicit request for proxy rediscovery. */
    rediscover?: Map<BodyHandle, true>;
    /** Imported joint lists whose attachment order differs from slot order. */
    attachments?: Map<BodyHandle, readonly JointHandle[]>;
    /** Biased loads for threshold queries on the last multi-substep frame. */
    readonly history?: Map<
      JointHandle,
      { substep: number; force: number; torque: number; nativeTorque?: number }[]
    >;
    readonly joints: Map<
      JointHandle,
      {
        readonly key: string;
        readonly impulses: readonly number[];
        readonly force: number;
        readonly torque: number;
        /** Box3D load in the quaternion constraint basis, when present. */
        readonly nativeTorque?: number;
      }
    >;
  };
  /** Spatial Box graph history. Cold steps can retain clipped geometry
   * without retaining the forces from the previous integration interval. */
  box3D?: NonNullable<SolverState['box2D']> & {
    readonly footprints?: Map<string, CachedImpulse[]>;
    /** Broadphase history for serial Box3D replay. Kept independently
     * from PhysJS scene queries and collision eligibility. */
    discovery?: {
      readonly trees: {
        root: number;
        readonly free: number[];
        readonly nodes: Map<
          number,
          {
            parent: number;
            bounds: Aabb;
            enlarged?: boolean;
            children?: [number, number];
            collider?: ColliderHandle;
          }
        >;
      }[];
      readonly moves: ColliderHandle[];
    };
    /** Active mesh graph entries can cover multiple triangle pairs. */
    meshPairs?: Map<string, readonly [ColliderHandle, ColliderHandle]>;
  };
  /** Impulses of the last step, keyed by collider pair. */
  cache: Map<string, CachedImpulse[]>;
  /** Pairs touching at the end of the last step, keyed by collider pair. */
  touching: Map<string, TouchingPair>;
}
