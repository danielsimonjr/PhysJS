/** Shaft inertia reflected through a moving bearing housing. */
import type { BodyHandle, NumericInput, World } from '@danielsimonjr/physjs-core';
import { choFactor } from '@danielsimonjr/mathts-functions';
import { bodyPose, directionToWorld, type Pose } from './collision/pose';
import { add, cross, dot, scale, sub, type Vec } from './collision/vector';
import { worldInverseInertia } from './dynamics/sample';
import { requireSlot } from './world/handles';
import { readColumn } from './world/storage';
import { readValue } from './world/validate';
import { getAngularVelocity } from './world/bodies';
import { predictedBearingAxis } from './vehicle-spin';
import type { VehicleWheel } from './vehicle';

export interface ShaftHousingReaction {
  /** Predicted velocity kick divided by dt, world axes in rad/s². */
  readonly angularAcceleration: Vec;
  /** Signed inertial torques added to the relative shaft equations, in shaft state order. */
  readonly shaftInertiaTorques: readonly number[];
  /** Signed inertial torques added to the relative wheel equations, in wheel order. */
  readonly wheelInertiaTorques: readonly number[];
}

export interface HousingFrame {
  /** Wheel bearings followed by transverse and longitudinal shaft bearings. */
  readonly axes: Vec[];
  readonly history?: Float64Array;
  readonly omega: Vec;
  readonly damping: number;
  readonly torque: Vec;
  readonly response: (torque: Vec) => Vec;
}

const x = [1, 0, 0],
  z = [0, 0, 1],
  zero = [0, 0, 0];

/** A stand measures acceleration with fixed housing axes. Input and spindle
 * torques are external, so include them once in the total angular balance. */
export function standHousing(
  inertia: NumericInput | undefined,
  applied: NumericInput | undefined,
  input: number,
  road: Vec
): HousingFrame | undefined {
  if (inertia === undefined) {
    if (applied !== undefined) throw new RangeError('housingTorque requires housingInertia');
    return;
  }
  const moments = readValue('housingInertia', inertia, { components: 3, rule: 'nonNegative' });
  const torque =
    applied === undefined
      ? zero.slice()
      : Array.from(readValue('housingTorque', applied, { components: 3, rule: 'finite' }));
  torque[0]! += road.reduce((s, t) => s + t, 0);
  torque[2]! += input;
  return {
    axes: [x, x, x, x, x, z],
    torque,
    omega: zero,
    damping: 0,
    response: (t) => t.map((v, i) => (moments[i] ? v / moments[i]! : 0)),
  };
}

/** Sum the same support forces and free couples delivered to the chassis.
 * Separate upright degrees of freedom would require a larger mobility block. */
export function vehicleHousing(
  world: World,
  chassis: BodyHandle,
  pose: Pose,
  history: Float64Array,
  targets: Vec[],
  wheels: readonly { report: VehicleWheel; reaction: Vec }[],
  dt: number
): HousingFrame {
  const slot = requireSlot(world.bodies, chassis);
  const inverse = readColumn(world.bodies, 'inverseInertia', slot, [0, 0, 0]);
  const locks = world.locks?.get(chassis)?.rotation;
  const omega = getAngularVelocity(world, chassis);
  let torque = readColumn(world.bodies, 'torque', slot, [0, 0, 0]);
  for (const { report, reaction } of wheels) {
    torque = add(torque, reaction);
    if (!report.contact) continue;
    const { hit, force } = report.contact;
    const strips = report.tread?.strips ?? [{ force, envelope: report.envelope }];
    for (const strip of strips) {
      const supports = strip.envelope?.supports ?? [{ hit, weight: 1 }];
      for (const point of supports)
        torque = add(
          torque,
          cross(sub(point.hit.point, pose.position), scale(strip.force, point.weight))
        );
    }
  }
  const axes = [...targets, directionToWorld(pose, x), directionToWorld(pose, z)].map((a) =>
    predictedBearingAxis(a, omega, dt)
  );
  return {
    axes,
    history,
    omega,
    torque,
    damping: world.bodies.fields.angularDamping[slot]!,
    response: (t) => worldInverseInertia(pose.rotation, inverse, t, locks),
  };
}

/** Damping must not disguise negative support inertia. A trace bound
 * avoids a second factorization for ordinary vehicles. Check the exact
 * normalized Schur complement near the limit, even on a moving chassis. */
function checkMass(inertias: number[], columns: Vec[], inverse: Vec[]) {
  const trace = columns.reduce((s, b, i) => s + dot(b, inverse[i]!) / inertias[i]!, 0);
  if (trace < 1 - 1e-12) return;
  const test = columns.map((a, i) =>
    inverse.map(
      (v, j) =>
        (i === j ? 1 - 1e-12 : 0) - dot(a, v) / Math.sqrt(inertias[i]!) / Math.sqrt(inertias[j]!)
    )
  );
  try {
    choFactor(test);
  } catch {
    throw new RangeError('housing inertia must include the locked rotor inertias');
  }
}

export function validateHousing(
  world: World,
  chassis: BodyHandle,
  axes: Float64Array,
  shafts: readonly number[],
  longitudinal: number,
  wheel: number
) {
  const bearings = Array.from({ length: 4 }, (_, i) => Array.from(axes.subarray(3 * i, 3 * i + 3)));
  const frame = vehicleHousing(world, chassis, bodyPose(world, chassis), axes, bearings, [], 0);
  housingMass(frame, shafts, longitudinal, wheel);
}

function housingMass(
  f: HousingFrame,
  shaftInertias: readonly number[],
  longitudinal: number,
  wheelInertia: number
) {
  const n = shaftInertias.length;
  const inertias = [...shaftInertias, wheelInertia, wheelInertia, wheelInertia, wheelInertia];
  const indices = inertias.map((_, i) => (i < n ? (i < longitudinal ? 5 : 4) : i - n));
  const columns = inertias.map((j, i) => scale(f.axes[indices[i]!]!, j));
  const inverse = columns.map((b) => f.response(b));
  checkMass(inertias, columns, inverse);
  return { inertias, indices, columns, inverse };
}

/** With relative rotor rates u, rotor inertia J, and bearing columns
 * B_i = J_i axis_i, the angular inertia has blocks [H B; B' J].
 * Eliminate the housing using the same velocity kick as the world.
 * The resulting J - B' inv(H) B acts on the entire constraint solve. */
export function coupleHousing(
  f: HousingFrame,
  dt: number,
  shaftInertias: readonly number[],
  longitudinal: number,
  wheelInertia: number,
  speeds: Float64Array,
  loads: number[]
) {
  const n = shaftInertias.length;
  const factor = 1 / (1 + dt * f.damping);
  const { inertias, indices, columns, inverse } = housingMass(
    f,
    shaftInertias,
    longitudinal,
    wheelInertia
  );
  const before = speeds.slice();
  const effects = inverse.map((v) => scale(v, factor));
  let torque = f.torque;
  // Reorient the entering relative momentum and account for the change
  // in carrier velocity projected onto each axis (including steering).
  const turns = inertias.map((j, i) => {
    if (!f.history) return 0;
    const k = indices[i]!;
    const previous = Array.from(f.history.subarray(3 * k, 3 * k + 3));
    const change = scale(sub(f.axes[k]!, previous), j / dt);
    torque = sub(torque, scale(change, before[i]!));
    return dot(change, f.omega);
  });
  const free = scale(sub(f.response(torque), scale(f.omega, f.damping)), factor);
  const mass = columns.map((a, i) => {
    loads[i]! -= dot(a, free) + turns[i]!;
    return effects.map((v, k) => (i === k ? inertias[i]! : 0) - dot(a, v));
  });
  return {
    mass,
    finish(rates: Float64Array): ShaftHousingReaction {
      let alpha = free;
      for (const [i, v] of effects.entries())
        alpha = sub(alpha, scale(v, (rates[i]! - before[i]!) / dt));
      const torques = columns.map((b, i) => -dot(b, alpha) - turns[i]!);
      if (![...alpha, ...torques].every(Number.isFinite))
        throw new RangeError('housing acceleration overflow');
      return {
        angularAcceleration: alpha,
        shaftInertiaTorques: torques.slice(0, n),
        wheelInertiaTorques: torques.slice(n),
      };
    },
  };
}
