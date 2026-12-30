/** Box3D 0.1.0 updates its local inverse tensor on a manual mass edit.
 * Torque and off-centre linear impulses still use the previous world tensor
 * until a transform, geometric rebuild or completed active step refreshes it. */
import { mat3MulVec } from '@danielsimonjr/mathts-functions';
import type { BodyHandle, World } from '@danielsimonjr/physjs-core';
import { bodyPose } from './collision/pose';
import { cross, sub } from './collision/vector';
import { applyImpulse } from './dynamics/actions';
import { worldInverseInertia } from './dynamics/sample';
import { isSleeping } from './dynamics/sleep';
import { getBodyType, isBodyEnabled } from './world/bodies';
import { requireSlot } from './world/handles';
import { constrainVelocity } from './world/mobility';

export function currentBoxInertia(world: World, body: BodyHandle) {
  const slot = requireSlot(world.bodies, body);
  const inverse = Array.from(world.bodies.fields.inverseInertia.subarray(3 * slot, 3 * slot + 3));
  const q = bodyPose(world, body).rotation;
  return [
    [1, 0, 0],
    [0, 1, 0],
    [0, 0, 1],
  ].flatMap((v) => worldInverseInertia(q, inverse, v));
}

function validate(matrix: readonly number[]) {
  if (matrix.length !== 9 || ![...matrix].every(Number.isFinite))
    throw new RangeError('invalid Box world inverse inertia');
  // Matrix products in the native cache use single precision.
  const tolerance = 1e-5 * Math.max(...matrix.map(Math.abs));
  if (
    matrix.some((x, k) =>
      k % 4 === 0
        ? x < -tolerance
        : Math.abs(x - matrix[(k % 3) * 3 + Math.floor(k / 3)]!) > tolerance
    )
  )
    throw new RangeError('invalid Box world inverse inertia');
}

/** Ignore single-precision rounding of a tensor already consistent with its body. */
export function hasPendingInertia(world: World, body: BodyHandle, matrix: readonly number[]) {
  validate(matrix);
  const expected = currentBoxInertia(world, body);
  const tolerance = 1e-5 * Math.max(...matrix.map(Math.abs), ...expected.map(Math.abs));
  return matrix.some((x, i) => Math.abs(x - expected[i]!) > tolerance);
}

function accelerate(
  world: World,
  body: BodyHandle,
  matrix: readonly number[],
  load: number[],
  factor: number
) {
  const delta = mat3MulVec(new Array<number>(3), [...matrix], load);
  const spin = world.bodies.fields.angularVelocity;
  const first = 3 * requireSlot(world.bodies, body);
  for (let k = 0; k < 3; k++) {
    const next = spin[first + k]! + delta[k]! * factor;
    if (!Number.isFinite(next)) throw new RangeError('Box angular velocity overflow');
    spin[first + k] = next;
  }
  constrainVelocity(world, body);
}

/** Track pending changes to the world inertia tensor during Box replay. */
export class BoxInertia {
  readonly pending: Map<BodyHandle, readonly number[]>;
  private readonly advanced = new Set<BodyHandle>();
  constructor(
    private readonly world: World,
    initial?: ReadonlyMap<BodyHandle, readonly number[]>
  ) {
    this.pending = structuredClone(new Map(initial));
    for (const [body, matrix] of this.pending) {
      validate(matrix);
      if (world.dims !== 3 || getBodyType(world, body) !== 'dynamic')
        throw new RangeError('invalid Box world inverse inertia');
    }
  }

  preserve(body: BodyHandle) {
    if (this.world.dims === 3 && !this.pending.has(body))
      this.pending.set(body, currentBoxInertia(this.world, body));
  }

  impulse(body: BodyHandle, value: number[], point?: number[]) {
    const matrix = this.pending.get(body);
    if (!matrix || !point) return applyImpulse(this.world, body, value, point);
    applyImpulse(this.world, body, value);
    const r = sub(point, bodyPose(this.world, body).position);
    accelerate(this.world, body, matrix, cross(r, value), 1);
  }

  // The ordered frame integrates on a private copy that commits as a unit.
  beforeSubstep(destination: World, dt: number, commit = destination === this.world) {
    for (const [body, matrix] of this.pending) {
      if (!isBodyEnabled(destination, body) || isSleeping(destination, body)) continue;
      if (commit) this.advanced.add(body);
      const slot = requireSlot(destination.bodies, body);
      const { torque, angularDamping } = destination.bodies.fields;
      const load = Array.from(torque.subarray(3 * slot, 3 * slot + 3));
      if (load.every((x) => x === 0)) continue;
      // PhysJS damps the entire velocity update. Box damps the previous
      // velocity only, so undo damping on this extra torque contribution.
      accelerate(destination, body, matrix, load, dt * (1 + dt * angularDamping[slot]!));
      torque.fill(0, 3 * slot, 3 * slot + 3);
    }
  }

  finishFrame() {
    for (const body of this.advanced) this.pending.delete(body);
    this.advanced.clear();
  }
}
