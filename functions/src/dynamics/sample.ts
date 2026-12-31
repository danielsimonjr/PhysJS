/**
 * The acceleration sample an integrator advances one body with: linear and
 * angular acceleration plus the implicit damping factors. Rotations go through
 * MathTS quaternion functions; nothing here re-implements them.
 */

import {
  dotMultiply,
  mat3MulVec,
  quaternionConjugate,
  quaternionRotate,
} from '@danielsimonjr/mathts-functions';
import { BODY_FIELDS, type BodyTypeRecord, type World } from '@danielsimonjr/physjs-core';
import { loadAtSlot } from './persistent-loads';
import { locksAt } from '../world/mobility';

const LINEAR = BODY_FIELDS.linearVelocity.components;
const ANGULAR = BODY_FIELDS.angularVelocity.components;
const ORIENTATION = BODY_FIELDS.rotation.components;

/** Offsets into a sample buffer, sized from the velocity columns of `BODY_FIELDS`. */
export const SAMPLE_LAYOUT = Object.freeze({
  /** Linear acceleration, m/s^2, one number per linear velocity component. */
  linear: 0,
  /** Angular acceleration, rad/s^2, one number per angular velocity component. */
  angular: LINEAR,
  /** Factor `1 / (1 + c dt)` on the new linear velocity. */
  linearFactor: LINEAR + ANGULAR,
  /** Factor `1 / (1 + c dt)` on the new angular velocity. */
  angularFactor: LINEAR + ANGULAR + 1,
  /** Buffer length. */
  length: LINEAR + ANGULAR + 2,
});

/** Whether any of `count` numbers of `column` from `start` is non-zero. */
function anyNonZero(column: Float64Array, start: number, count: number): boolean {
  for (let k = start; k < start + count; k++) if (column[k] !== 0) return true;
  return false;
}

/**
 * `R I^-1 R^T x` for a body with orientation `q` and principal inverse inertia
 * `inverseInertia` (body frame): the angular acceleration of a torque, or the
 * angular velocity change of an angular impulse. Project both input and
 * output onto the free world axes. For a tilted asymmetric body, dropping
 * only the output would let a locked-axis load influence free rotation.
 */
export function worldInverseInertia(
  q: readonly number[],
  inverseInertia: readonly number[],
  x: readonly number[],
  locked?: boolean | readonly boolean[],
  cached?: readonly number[]
): number[] {
  if (locked === true) return [0, 0, 0];
  const input = locked ? x.map((v, k) => (locked[k] ? 0 : v)) : x;
  let result: number[];
  if (cached) {
    result = new Array<number>(3);
    mat3MulVec(result, cached as number[], input as number[]);
  } else {
    const local = quaternionRotate(quaternionConjugate(q), input as number[]);
    result = quaternionRotate(q as number[], dotMultiply(local, inverseInertia) as number[]);
  }
  if (locked) {
    for (let k = 0; k < ANGULAR; k++) if (locked[k]) result[k] = 0;
  }
  return result;
}

/**
 * Writes the sample of body `slot` into `out`. A body that is not dynamic gets
 * zero acceleration and no damping, so it moves by its own velocities.
 */
export function loadSample(
  world: World,
  slot: number,
  row: BodyTypeRecord,
  dt: number,
  out: Float64Array
): void {
  out.fill(0);
  out[SAMPLE_LAYOUT.linearFactor] = 1;
  out[SAMPLE_LAYOUT.angularFactor] = 1;
  if (!row.dynamic) return;
  const { fields } = world.bodies;
  const inverseMass = fields.inverseMass[slot]!;
  const gravityScale = inverseMass === 0 ? 0 : fields.gravityScale[slot]!;
  const held = loadAtSlot(world, slot);
  for (let k = 0; k < LINEAR; k++) {
    out[SAMPLE_LAYOUT.linear + k] =
      world.gravity[k]! * gravityScale +
      (fields.force[slot * LINEAR + k]! + (held?.force[k] ?? 0)) * inverseMass;
  }
  const alpha = torqueAcceleration(world, slot, held?.torque);
  if (alpha) out.set(alpha, SAMPLE_LAYOUT.angular);
  if (world.integrator === 'gyroscopic-euler') return;
  out[SAMPLE_LAYOUT.linearFactor] = 1 / (1 + dt * fields.linearDamping[slot]!);
  out[SAMPLE_LAYOUT.angularFactor] = 1 / (1 + dt * fields.angularDamping[slot]!);
}

/** Share the projected principal-axis transform with the WASM packer. */
export function torqueAcceleration(world: World, slot: number, persistent?: readonly number[]) {
  const { fields } = world.bodies;
  const at = slot * ANGULAR;
  if (!persistent && !anyNonZero(fields.torque, at, ANGULAR)) return;
  const q = Array.from(fields.rotation.subarray(slot * ORIENTATION, (slot + 1) * ORIENTATION));
  const inverseInertia = Array.from(fields.inverseInertia.subarray(at, at + ANGULAR));
  const torque = Array.from(fields.torque.subarray(at, at + ANGULAR));
  if (persistent) for (let k = 0; k < ANGULAR; k++) torque[k]! += persistent[k]!;
  return worldInverseInertia(q, inverseInertia, torque, locksAt(world, slot)?.rotation);
}
