/**
 * World records. A world is plain data: typed-array columns generated from
 * `BODY_FIELDS`, plus the settings `createWorld` resolved.
 */

import type { BodyHandle } from './body';
import type { BodyFieldName } from '../catalog/body-fields';
import type { IntegratorName } from '../catalog/integrators';
import type { SupportedDims } from '../config';
import type { ColliderMassProperties, ColliderStore } from './collider';
import type { BroadphaseState } from './collision';
import type { PhysicsEvent } from './events';
import type { JointStore } from './joint';
import type { SolverState } from './solver';
import type { NumericInput } from './numeric';

/** What `createWorld` takes. */
export interface WorldOptions {
  /** World dimension: 3, or 2 for the plane z = 0 of the same engine (vectors are `[x, y]`). */
  dims: SupportedDims;
  /** Gravity, m/s^2 (`[gx, gy]` in 2-D). Defaults to MathTS standard gravity along -up. */
  gravity?: NumericInput;
  /** Integrator name. Defaults to `WORLD_DEFAULTS.integrator`. */
  integrator?: IntegratorName;
  /** Overrides for this world's contact solver, joints and sleeping. */
  solver?: Partial<NonNullable<SolverState['options']>>;
  /** Bodies the store holds before it first grows. A positive integer. */
  initialBodyCapacity?: number;
}

/** Struct-of-arrays body storage. Index `i` of every column is one body slot. */
export interface BodyStore {
  /** Solver frame in authored coordinates for bodies with automatic mass frames. */
  massFrames?: Map<BodyHandle, { position: number[]; rotation: number[] }>;
  /** Accepted velocity of an origin-driven platform. Separate from the next solve. */
  targetMotion?: Map<BodyHandle, { linear: number[]; angular: number[] }>;
  /** Constant world loads, keyed by generation-tagged dynamic bodies. */
  persistentLoads?: Map<BodyHandle, { force: number[]; torque: number[] }>;
  /** Mass added to collider-derived properties in the original body frame. */
  additionalMass?: Map<BodyHandle, number | ColliderMassProperties>;
  /** Symmetrized row-major 3x3 inertia tensor (9 entries) as authored, preserved even when singular. */
  rawInertia?: Map<BodyHandle, number[]>;
  /** Paused bodies retain their slots and component state. */
  disabled?: Map<BodyHandle, true>;
  /** Slots allocated in every column. */
  capacity: number;
  /** Slots ever handed out: the high-water mark that `step` scans. */
  size: number;
  /** Live bodies. */
  live: number;
  /** Generation of each slot; bumped when its body is removed. */
  generation: Uint32Array;
  /** 1 when the slot holds a live body. */
  alive: Uint8Array;
  /** Index into `BODY_TYPES` of each slot's body. */
  typeIndex: Uint8Array;
  /** Released slots, reused last-in first-out. */
  freeSlots: number[];
  /** One column per `BODY_FIELDS` entry, `components` numbers per slot. */
  fields: Record<BodyFieldName, Float64Array>;
}

/** A simulation world. Create with `createWorld`; change through PhysJS functions. */
export interface World {
  /** World dimension. */
  readonly dims: SupportedDims;
  /** Gravity, m/s^2. */
  readonly gravity: Float64Array;
  /** Integrator used by `step`. */
  readonly integrator: IntegratorName;
  /** Simulated time, seconds. */
  time: number;
  /** Steps taken. */
  steps: number;
  /** Body storage. */
  readonly bodies: BodyStore;
  /** World-axis locks. Partial angular constraints store three flags in x, y, z order. */
  locks?: Map<BodyHandle, { translation: boolean[]; rotation: boolean | boolean[] }>;
  /** One-step prescribed motion, keyed by live kinematic-position handles. */
  targets?: Map<
    BodyHandle,
    {
      position: number[];
      rotation: number[];
      /** Present for authored-origin targets. Rotation limit in radians for the velocity solve. */
      angularStepLimit?: number;
    }
  >;
  /** Colliders, keyed by handle. */
  readonly colliders: ColliderStore;
  /** Sweep-and-prune order kept between `findContacts` calls. */
  readonly broadphase: BroadphaseState;
  /** Joints, keyed by handle. */
  readonly joints: JointStore;
  /** Contact solver state carried between steps. */
  readonly solver: SolverState;
  /** Events queued by `step`, oldest first; read them with `drainEvents`. */
  readonly events: PhysicsEvent[];
}
