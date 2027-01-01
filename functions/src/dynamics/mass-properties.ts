import type { BodyHandle, NumericInput, World } from '@danielsimonjr/physjs-core';
import { bodyPose } from '../collision/pose';
import { AXES, cross, dot, sub, unit } from '../collision/vector';
import { requireSlot } from '../world/handles';
import { readWorldVector } from '../world/planar';
import { worldInverseInertia } from './sample';
import { invertResponse } from './response';

/** A detached view of the principal moments and the body's world-space response to impulses. */
export interface BodyMassProperties {
  readonly mass: number;
  readonly inverseMass: number;
  /** One entry per translation axis. A locked axis has zero response. */
  readonly effectiveInverseMass: number[];
  /** Principal values in the solver frame, one in 2D or three in 3D. */
  readonly principalInertia: number[];
  readonly inversePrincipalInertia: number[];
  /** Square matrix, indexed by row then column. A planar body has a single z row and column. */
  readonly effectiveWorldInverseInertia: number[][];
  /** Pseudoinverse on the mobile angular subspace, in kg m². */
  readonly effectiveAngularInertia: number[][];
  /**
   * Authored symmetrized 3x3 inertia tensor in body coordinates, when supplied via
   * 3x3 or singular input. Absent for an infinite moment about a turned principal axis.
   */
  readonly rawInertiaTensor?: number[][];
}

function response(world: World, body: BodyHandle) {
  const slot = requireSlot(world.bodies, body);
  const fields = world.bodies.fields;
  const lock = world.locks?.get(body);
  const { rotation, position } = bodyPose(world, body);
  const inverseMass = fields.inverseMass[slot]!;
  const triple = (field: Float64Array) => Array.from(field.subarray(3 * slot, 3 * slot + 3));
  const inverse = triple(fields.inverseInertia);
  const linear = AXES.map((_, k) => (lock?.translation[k] ? 0 : inverseMass));
  const angular = (moment: readonly number[]) =>
    worldInverseInertia(rotation, inverse, moment, lock?.rotation);
  return {
    mass: fields.mass[slot]!,
    inverseMass,
    linear,
    angular,
    position,
    inverse,
    principal: triple(fields.inertia),
  };
}

/** Inspect a body's current mass and the world response including motion locks. */
export function getBodyMassProperties(world: World, body: BodyHandle): BodyMassProperties {
  const { mass, inverseMass, linear, angular, inverse, principal } = response(world, body);
  const start = world.dims === 2 ? 2 : 0;
  const axes = AXES.slice(start);
  const rows = axes.map((axis) => angular(axis).slice(start));
  // The projected tensor is symmetric. Mirror one triangle to remove rotation roundoff.
  for (let i = 1; i < rows.length; i++) for (let j = 0; j < i; j++) rows[i]![j] = rows[j]![i]!;
  const value = rows[0]![0]!;
  const raw = world.bodies.rawInertia?.get(body);
  return {
    mass,
    inverseMass,
    effectiveInverseMass: linear.slice(0, world.dims),
    principalInertia: principal.slice(start),
    inversePrincipalInertia: inverse.slice(start),
    effectiveWorldInverseInertia: rows,
    effectiveAngularInertia:
      world.dims === 2
        ? [[value > 0 ? 1 / value : 0]]
        : invertResponse(rows.flat(), axes.length).mass,
    ...(raw !== undefined && {
      rawInertiaTensor: [
        [raw[0]!, raw[1]!, raw[2]!],
        [raw[3]!, raw[4]!, raw[5]!],
        [raw[6]!, raw[7]!, raw[8]!],
      ],
    }),
  };
}

/**
 * Effective mass in kg seen by an impulse along a world direction at a
 * world point. Returns Infinity if the point cannot move in that direction.
 * Accounts for the moment arm about the mass centre. Excludes external joints.
 */
export function effectiveMassAtPoint(
  world: World,
  body: BodyHandle,
  point: NumericInput,
  direction: NumericInput
): number {
  const { linear, angular, position } = response(world, body);
  const normal = unit(readWorldVector(world, 'direction', direction));
  if (!normal || !normal.every(Number.isFinite) || !normal.some(Boolean))
    throw new RangeError('invalid impulse direction');
  const arm = sub(readWorldVector(world, 'point', point), position);
  const moment = cross(arm, normal);
  const inverse =
    normal.reduce((total, x, i) => total + linear[i]! * x * x, 0) + dot(moment, angular(moment));
  if (!Number.isFinite(inverse)) throw new RangeError('point response overflow');
  return inverse > 0 ? 1 / inverse : Infinity;
}
