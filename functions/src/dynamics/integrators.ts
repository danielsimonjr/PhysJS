/**
 * Integrator functions, keyed by the `INTEGRATOR_CATALOG` names. The type of
 * `INTEGRATORS` makes the compiler require one entry per catalog row.
 */

import {
  dotMultiply,
  quaternionConjugate,
  quaternionRotate,
  quaternionExp,
  quaternionMultiply,
  quaternionNormalize,
} from '@danielsimonjr/mathts-functions';
import {
  BODY_FIELDS,
  type BodyStore,
  type IntegratorName,
  type World,
} from '@danielsimonjr/physjs-core';
import { cross, length, scale, sub } from '../collision/vector';
import { locksAt } from '../world/mobility';
import { SAMPLE_LAYOUT, worldInverseInertia } from './sample';

const LINEAR = BODY_FIELDS.linearVelocity.components;
const ANGULAR = BODY_FIELDS.angularVelocity.components;
const ORIENTATION = BODY_FIELDS.rotation.components;

/**
 * One integrator in two phases. `velocity` advances the velocities of body
 * `slot` by `dt` with a sample from `loadSample`; `position` then moves the
 * pose with the velocities the contact solver left.
 */
export interface IntegratorFns {
  /** Drift with the solved velocity, then damp it for the next step. */
  readonly dampAfterMotion?: boolean;
  /** Optional correction between external acceleration and constraint projection. */
  readonly beforeSolve?: (world: World, slot: number, dt: number) => void;
  /** Velocity phase. */
  readonly velocity: (store: BodyStore, slot: number, sample: Float64Array, dt: number) => void;
  /** Orientation part of the position phase for batched translation. */
  readonly orient: (store: BodyStore, slot: number, dt: number) => void;
  /** Position phase. */
  readonly position: (store: BodyStore, slot: number, dt: number) => void;
}

/**
 * Turns the orientation of `slot` by the world angular velocity `w` over `dt`:
 * `q <- exp([0, w dt / 2]) q`, exact for an angular velocity constant over the
 * step. The MathTS quaternion functions allocate small arrays; allocation-free
 * kernels are MathTS #375.
 */
function turn(store: BodyStore, slot: number, w: readonly number[], dt: number): void {
  const { rotation } = store.fields;
  const offset = slot * ORIENTATION;
  const q = Array.from(rotation.subarray(offset, offset + ORIENTATION));
  const half = dt / 2;
  const spin = quaternionExp([0, w[0]! * half, w[1]! * half, w[2]! * half]);
  rotation.set(quaternionNormalize(quaternionMultiply(spin, q)), offset);
}

function translate(store: BodyStore, slot: number, dt: number) {
  const { position, linearVelocity } = store.fields;
  for (let k = 0; k < LINEAR; k++) {
    const i = slot * LINEAR + k;
    position[i] = position[i]! + linearVelocity[i]! * dt;
  }
}

/**
 * Semi-implicit (symplectic) Euler, in the two phases `step` runs with the
 * contact solver between them: the velocities take the sample first, with
 * implicit damping `v <- (v + a dt) / (1 + c dt)`, and the pose then moves with
 * the (solved) new velocities. Under constant acceleration the position leads
 * the exact solution by `a t dt / 2`. The angular update has no gyroscopic
 * term (`w x I w`), as in most real-time engines; a body spinning freely about
 * a non-principal axis keeps its world angular velocity.
 */
const semiImplicitEuler: IntegratorFns = {
  velocity: (store, slot, sample, dt) => {
    const { linearVelocity, angularVelocity } = store.fields;
    const linearFactor = sample[SAMPLE_LAYOUT.linearFactor]!;
    const angularFactor = sample[SAMPLE_LAYOUT.angularFactor]!;
    for (let k = 0; k < LINEAR; k++) {
      const i = slot * LINEAR + k;
      linearVelocity[i] =
        (linearVelocity[i]! + sample[SAMPLE_LAYOUT.linear + k]! * dt) * linearFactor;
    }
    for (let k = 0; k < ANGULAR; k++) {
      const i = slot * ANGULAR + k;
      angularVelocity[i] =
        (angularVelocity[i]! + sample[SAMPLE_LAYOUT.angular + k]! * dt) * angularFactor;
    }
  },
  position(store, slot, dt) {
    translate(store, slot, dt);
    semiImplicitEuler.orient(store, slot, dt);
  },
  orient(store, slot, dt) {
    const { angularVelocity } = store.fields;
    const w = Array.from(angularVelocity.subarray(slot * ANGULAR, (slot + 1) * ANGULAR));
    if (w.some((x) => x !== 0)) turn(store, slot, w, dt);
  },
};

/**
 * Torque and contact updates occur at fixed orientation. During the free turn,
 * transport world angular momentum L, evaluating ω = R I⁻¹ Rᵀ L at a predicted
 * midpoint orientation. This captures gyroscopic precession without inverting
 * a general tensor. Infinite moments (locked axes) keep the basic turn.
 */
const momentum: IntegratorFns = {
  velocity: semiImplicitEuler.velocity,
  position(store, slot, dt) {
    translate(store, slot, dt);
    momentum.orient(store, slot, dt);
  },
  orient(store, slot, dt) {
    const { inertia, inverseInertia, angularVelocity, rotation } = store.fields;
    const j = slot * ANGULAR;
    const triple = (field: Float64Array) => Array.from(field.subarray(j, j + 3));
    const moments = triple(inertia);
    const w = triple(angularVelocity);
    if (
      !moments.every(Number.isFinite) ||
      !w.some((x) => x !== 0) ||
      moments.every((x) => x === moments[0])
    ) {
      semiImplicitEuler.orient(store, slot, dt);
      return;
    }
    const k = slot * ORIENTATION;
    const q = Array.from(rotation.subarray(k, k + 4));
    // The tensor transform accepts any diagonal, including the moments themselves.
    const L = worldInverseInertia(q, moments, w);
    const inverse = triple(inverseInertia);
    turn(store, slot, w, dt / 2);
    const omega = () => worldInverseInertia(Array.from(rotation.subarray(k, k + 4)), inverse, L);
    angularVelocity.set(omega(), j);
    rotation.set(q, k);
    semiImplicitEuler.orient(store, slot, dt);
    angularVelocity.set(omega(), j);
  },
};

/** Locked axes exert external reaction torques, so the free-flight angular
 * momentum update no longer applies. Turn with the projected solved velocity,
 * as for infinite principal moments. CCD must use the same angular path. */
export function positionModel(world: World, slot: number): IntegratorName {
  return world.integrator === 'angular-momentum' && locksAt(world, slot)?.rotation
    ? 'semi-implicit-euler'
    : world.integrator;
}

/**
 * Explicit Euler in principal coordinates, projected back onto the sphere
 * of constant angular momentum magnitude. The leading error is first order
 * in the step. This is a separate choice from midpoint momentum transport.
 */
function gyroscopicCorrection(world: World, slot: number, dt: number) {
  if (world.dims !== 3 || locksAt(world, slot)?.rotation) return;
  const { inertia, inverseInertia, angularVelocity, rotation } = world.bodies.fields;
  const j = slot * ANGULAR;
  const read = (values: Float64Array) => Array.from(values.subarray(j, j + 3));
  const moments = read(inertia);
  if (!moments.every((x) => x > 0 && Number.isFinite(x)) || moments.every((x) => x === moments[0]))
    return;
  const w = read(angularVelocity);
  if (!w.some(Boolean)) return;
  const q = Array.from(rotation.subarray(slot * ORIENTATION, (slot + 1) * ORIENTATION));
  const omega = quaternionRotate(quaternionConjugate(q), w);
  const momentum = dotMultiply(moments, omega) as number[];
  const trial = sub(momentum, scale(cross(omega, momentum), dt));
  const size = length(trial);
  if (!size) return;
  const corrected = scale(trial, length(momentum) / size);
  const local = dotMultiply(corrected, read(inverseInertia)) as number[];
  angularVelocity.set(quaternionRotate(q, local), j);
}

/** Apply damping once to the final velocities, including any relaxation solve. */
export function dampVelocities(store: BodyStore, slot: number, dt: number) {
  const { linearVelocity, angularVelocity, linearDamping, angularDamping } = store.fields;
  const f = 1 / (1 + dt * linearDamping[slot]!);
  const g = 1 / (1 + dt * angularDamping[slot]!);
  for (let k = 0; k < LINEAR; k++) linearVelocity[slot * LINEAR + k]! *= f;
  for (let k = 0; k < ANGULAR; k++) angularVelocity[slot * ANGULAR + k]! *= g;
}

/** Every integrator, keyed by its catalog name. */
export const INTEGRATORS: Readonly<Record<IntegratorName, IntegratorFns>> = Object.freeze({
  'semi-implicit-euler': semiImplicitEuler,
  'angular-momentum': momentum,
  'gyroscopic-euler': {
    ...semiImplicitEuler,
    beforeSolve: gyroscopicCorrection,
    dampAfterMotion: true,
  },
});
