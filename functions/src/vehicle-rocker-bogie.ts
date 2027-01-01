/** Physical 6-wheel rocker-bogie rover suspension with differential bar pitch averaging. */
import type { BodyHandle, JointHandle, World } from '@danielsimonjr/physjs-core';
import { bodyPose, directionToWorld, pointToWorld } from './collision/pose';
import { dot, scale, sub } from './collision/vector';
import { fields, scalar } from './continuum/common';
import { velocityAtPoint } from './dynamics/actions';
import type { PendingLoads } from './dynamics/pending-loads';
import { addJoint, getJoint, getJointCoordinate, getJointReaction } from './joints/joints';
import {
  addBody,
  getAngularVelocity,
  getBodyType,
  getMass,
  isBodyEnabled,
  removeBody,
  setBodyEnabled,
} from './world/bodies';
import { restore, snapshot } from './world/snapshot';
import { readValue } from './world/validate';
import type { Vehicle } from './vehicle';
import type { ResolvedVehicleAxle } from './vehicle-multi-axle';

/** Configuration of one rocker or bogie link arm (mirrored symmetrically across ±X). */
export interface VehicleRockerBogieLinkOptions {
  /** Mass of one side arm (left or right), kg. */
  readonly mass: number;
  /** Principal moments of inertia of one arm in chassis axes, kg m². */
  readonly inertia: readonly number[];
  /** Hinge pivot [up, forward] relative to chassis origin (Y, Z), m. */
  readonly pivot: readonly number[];
  /** Optional lateral half-span for the hinge pivot, m. Defaults to mean wheel half-track. */
  readonly pivotX?: number;
  /** Optional arm center of mass [up, forward] in chassis axes, m. Defaults to pivot. */
  readonly center?: readonly number[];
  /** Optional hinge travel limits [min, max] in rad relative to assembly pose. */
  readonly limits?: readonly number[];
  /** Optional passive viscous hinge damping, N m s/rad. Defaults to 0. */
  readonly damping?: number;
}

/** Physical 6-wheel rocker-bogie linkage with a bilateral differential bar between left and right rockers. */
export interface VehicleRockerBogieOptions {
  readonly rocker: VehicleRockerBogieLinkOptions;
  readonly bogie: VehicleRockerBogieLinkOptions;
  /** Which axle pair is carried by the bogie: 'midRear' (default: Curiosity/Perseverance/MER) or 'frontMid' (Sojourner). */
  readonly bogieAxles?: 'midRear' | 'frontMid';
  /** Optional differential bar backlash half-width in radians. Defaults to 0. */
  readonly differentialBacklash?: number;
  /** Normal tire radial damping when using tread tires (N s/m). Defaults to 0. */
  readonly tireDamping?: number;
}

export interface CheckedRockerBogieLink {
  readonly mass: number;
  readonly inertia: readonly number[];
  readonly pivot: readonly number[];
  readonly pivotX: number;
  readonly center: readonly number[];
  readonly limits?: readonly number[];
  readonly damping: number;
}

export interface CheckedRockerBogie {
  readonly bogieAxles: 'midRear' | 'frontMid';
  readonly rocker: CheckedRockerBogieLink;
  readonly bogie: CheckedRockerBogieLink;
  readonly differentialBacklash: number;
  readonly tireDamping?: number;
}

/** Handles for one side (left or right) of the rocker-bogie linkage. */
export interface VehicleRockerBogieSideHandles {
  readonly rocker: BodyHandle;
  readonly bogie: BodyHandle;
  readonly rockerJoint: JointHandle;
  readonly bogieJoint: JointHandle;
}

/** Installed physical rocker-bogie suspension handles and wheel-to-arm hub bindings. */
export interface VehicleRockerBogie {
  readonly bogieAxles: 'midRear' | 'frontMid';
  readonly left: VehicleRockerBogieSideHandles;
  readonly right: VehicleRockerBogieSideHandles;
  /** Six wheel hub attachments in standard vehicle order (FL, FR, ML, MR, RL, RR). */
  readonly wheels: readonly { readonly body: BodyHandle; readonly localHub: readonly number[] }[];
}

/** Live kinematic and bearing-reaction telemetry for one side of the rocker-bogie linkage. */
export interface VehicleRockerBogieSideState {
  readonly rocker: BodyHandle;
  readonly bogie: BodyHandle;
  readonly rockerJoint: JointHandle;
  readonly bogieJoint: JointHandle;
  /** Rocker pitch relative to chassis about chassis +X (rad) and rate (rad/s). */
  readonly rockerAngle: number;
  readonly rockerSpeed: number;
  /** Bogie pitch relative to rocker about chassis +X (rad) and rate (rad/s). */
  readonly bogieAngle: number;
  readonly bogieSpeed: number;
  /** Live world hub centers of the three wheels on this side (front, mid, rear). */
  readonly wheelCenters: readonly (readonly number[])[];
  /** World bearing reactions (N, N m). */
  readonly rockerForce: readonly number[];
  readonly rockerTorque: readonly number[];
  readonly bogieForce: readonly number[];
  readonly bogieTorque: readonly number[];
}

/** Live state of the physical rocker-bogie linkage and differential bar. */
export interface VehicleRockerBogieState {
  readonly left: VehicleRockerBogieSideState;
  readonly right: VehicleRockerBogieSideState;
  /** Differential bar closure residual theta_L_rel + theta_R_rel, rad. */
  readonly differentialError: number;
  /** Signed differential bar reaction torque about chassis +X on each rocker, N m. */
  readonly differentialTorque: number;
  /** Net reaction torque transmitted to the chassis about +X (-2 * differentialTorque), N m. */
  readonly chassisDifferentialTorque: number;
}

function checkedLink(
  name: string,
  raw: VehicleRockerBogieLinkOptions,
  defaultPivotX: number
): CheckedRockerBogieLink {
  fields(name, raw, ['mass', 'inertia', 'pivot', 'pivotX', 'center', 'limits', 'damping']);
  const mass = scalar(`${name}.mass`, raw.mass);
  const inertia = Object.freeze(
    readValue(`${name}.inertia`, raw.inertia, { components: 3, rule: 'positive' })
  );
  const pivot = Object.freeze(
    readValue(`${name}.pivot`, raw.pivot, { components: 2, rule: 'finite' })
  );
  const pivotX = raw.pivotX === undefined ? defaultPivotX : scalar(`${name}.pivotX`, raw.pivotX);
  const center =
    raw.center === undefined
      ? pivot
      : Object.freeze(readValue(`${name}.center`, raw.center, { components: 2, rule: 'finite' }));
  const limits =
    raw.limits === undefined
      ? undefined
      : Object.freeze(readValue(`${name}.limits`, raw.limits, { components: 2, rule: 'finite' }));
  if (limits && limits[0]! > limits[1]!) throw new RangeError(`${name}.limits must be ordered`);
  const damping =
    raw.damping === undefined ? 0 : scalar(`${name}.damping`, raw.damping, 'nonNegative');
  return Object.freeze({
    mass,
    inertia,
    pivot,
    pivotX,
    center,
    ...(limits && { limits }),
    damping,
  });
}

/** Validate rocker-bogie geometry against the three resolved rover axles. */
export function checkedRockerBogie(
  raw: VehicleRockerBogieOptions,
  axles: readonly ResolvedVehicleAxle[]
): CheckedRockerBogie {
  fields('rockerBogie', raw, [
    'rocker',
    'bogie',
    'bogieAxles',
    'differentialBacklash',
    'tireDamping',
  ]);
  if (axles.length !== 3) throw new RangeError('rockerBogie requires exactly three axles');
  const z0 = axles[0]!.z,
    z1 = axles[1]!.z,
    z2 = axles[2]!.z;
  if (!(z0 > z1 && z1 > z2))
    throw new RangeError('rockerBogie axles must be ordered strictly from front (+Z) to rear (-Z)');
  const bogieAxles = raw.bogieAxles ?? 'midRear';
  if (bogieAxles !== 'midRear' && bogieAxles !== 'frontMid')
    throw new RangeError('unknown rockerBogie bogieAxles layout');
  const defaultPivotX = (axles[0]!.track + axles[1]!.track + axles[2]!.track) / 6;
  const rocker = checkedLink('rockerBogie.rocker', raw.rocker, defaultPivotX);
  const bogie = checkedLink('rockerBogie.bogie', raw.bogie, defaultPivotX);
  const zRp = rocker.pivot[1]!,
    zBp = bogie.pivot[1]!;
  if (bogieAxles === 'midRear') {
    if (!(z2 < zBp && zBp < z1))
      throw new RangeError('midRear bogie pivot Z must lie strictly between middle and rear axles');
    if (!(zBp < zRp && zRp < z0))
      throw new RangeError(
        'midRear rocker pivot Z must lie strictly between bogie pivot and front axle'
      );
  } else {
    if (!(z1 < zBp && zBp < z0))
      throw new RangeError(
        'frontMid bogie pivot Z must lie strictly between front and middle axles'
      );
    if (!(z2 < zRp && zRp < zBp))
      throw new RangeError(
        'frontMid rocker pivot Z must lie strictly between rear axle and bogie pivot'
      );
  }
  const differentialBacklash =
    raw.differentialBacklash === undefined
      ? 0
      : scalar('rockerBogie.differentialBacklash', raw.differentialBacklash, 'nonNegative');
  const tireDamping =
    raw.tireDamping === undefined
      ? undefined
      : scalar('rockerBogie.tireDamping', raw.tireDamping, 'nonNegative');
  return Object.freeze({
    bogieAxles,
    rocker,
    bogie,
    differentialBacklash,
    ...(tireDamping !== undefined && { tireDamping }),
  });
}

/** Create the four linkage bodies, four hinge joints and bilateral differential bar constraint. */
export function mountRockerBogie(
  world: World,
  chassis: BodyHandle,
  axles: readonly ResolvedVehicleAxle[],
  rb: CheckedRockerBogie
): VehicleRockerBogie {
  const pose = bodyPose(world, chassis);
  const axisX = directionToWorld(pose, [1, 0, 0]);
  const angularVelocity = getAngularVelocity(world, chassis);
  const enabled = isBodyEnabled(world, chassis);
  const saved = snapshot(world);
  try {
    const mountSide = (side: -1 | 1) => {
      const rpLocal = [side * rb.rocker.pivotX, rb.rocker.pivot[0]!, rb.rocker.pivot[1]!];
      const rcLocal = [side * rb.rocker.pivotX, rb.rocker.center[0]!, rb.rocker.center[1]!];
      const bpLocal = [side * rb.bogie.pivotX, rb.bogie.pivot[0]!, rb.bogie.pivot[1]!];
      const bcLocal = [side * rb.bogie.pivotX, rb.bogie.center[0]!, rb.bogie.center[1]!];
      const rcWorld = pointToWorld(pose, rcLocal);
      const bcWorld = pointToWorld(pose, bcLocal);
      const rocker = addBody(world, {
        type: 'dynamic',
        mass: rb.rocker.mass,
        inertia: rb.rocker.inertia,
        position: rcWorld,
        rotation: pose.rotation,
        enabled,
        linearVelocity: velocityAtPoint(world, chassis, rcWorld),
        angularVelocity,
      });
      const bogie = addBody(world, {
        type: 'dynamic',
        mass: rb.bogie.mass,
        inertia: rb.bogie.inertia,
        position: bcWorld,
        rotation: pose.rotation,
        enabled,
        linearVelocity: velocityAtPoint(world, chassis, bcWorld),
        angularVelocity,
      });
      const rpWorld = pointToWorld(pose, rpLocal);
      const bpWorld = pointToWorld(pose, bpLocal);
      const rockerJoint = addJoint(world, {
        type: 'hinge',
        bodyA: chassis,
        bodyB: rocker,
        anchorA: rpWorld,
        anchorB: rpWorld,
        axis: axisX,
        continuousAngle: true,
        ...(rb.rocker.limits && { limits: rb.rocker.limits }),
      });
      const bogieJoint = addJoint(world, {
        type: 'hinge',
        bodyA: rocker,
        bodyB: bogie,
        anchorA: bpWorld,
        anchorB: bpWorld,
        axis: axisX,
        continuousAngle: true,
        ...(rb.bogie.limits && { limits: rb.bogie.limits }),
      });
      return {
        handles: Object.freeze({ rocker, bogie, rockerJoint, bogieJoint }),
        rcLocal,
        bcLocal,
      };
    };
    const left = mountSide(-1);
    const right = mountSide(1);
    // Bilateral differential bar: theta_R_rel = -theta_L_rel (theta_L_rel + theta_R_rel = 0).
    const rightRecord = world.joints.byHandle.get(right.handles.rockerJoint)!;
    world.joints.byHandle.set(right.handles.rockerJoint, {
      ...rightRecord,
      mimic: {
        joint: left.handles.rockerJoint,
        multiplier: -1,
        offset: 0,
        ...(rb.differentialBacklash > 0 && { backlash: rb.differentialBacklash }),
      },
    });
    const wheels = Array.from({ length: 6 }, (_, i) => {
      const axleIndex = Math.floor(i / 2);
      const axle = axles[axleIndex]!;
      const side = i % 2 === 0 ? -1 : 1;
      const sideData = side < 0 ? left : right;
      const onBogie = rb.bogieAxles === 'midRear' ? axleIndex !== 0 : axleIndex !== 2;
      const hubChassis = [side * (axle.track / 2), axle.anchorY - axle.restLength, axle.z];
      const armCenter = onBogie ? sideData.bcLocal : sideData.rcLocal;
      return Object.freeze({
        body: onBogie ? sideData.handles.bogie : sideData.handles.rocker,
        localHub: Object.freeze(sub(hubChassis, armCenter)),
      });
    });
    return Object.freeze({
      bogieAxles: rb.bogieAxles,
      left: left.handles,
      right: right.handles,
      wheels: Object.freeze(wheels),
    });
  } catch (error) {
    restore(world, saved);
    throw error;
  }
}

export function rockerBogieBodies(rb: VehicleRockerBogie): readonly BodyHandle[] {
  return [rb.left.rocker, rb.left.bogie, rb.right.rocker, rb.right.bogie];
}

export function rockerBogieCornerMass(
  world: World,
  rb: VehicleRockerBogie,
  wheelIndex: number
): number {
  const side = wheelIndex % 2 === 0 ? rb.left : rb.right;
  const axleIndex = Math.floor(wheelIndex / 2);
  const onBogie = rb.bogieAxles === 'midRear' ? axleIndex !== 0 : axleIndex !== 2;
  return onBogie ? 0.5 * getMass(world, side.bogie) : getMass(world, side.rocker);
}

/** Reject removed, detached or disabled rocker-bogie bodies or hinges. */
export function checkRockerBogie(world: World, vehicle: Vehicle, active = false): void {
  const rb = vehicle.rockerBogie;
  if (!rb) return;
  for (const side of [rb.left, rb.right]) {
    if (
      getBodyType(world, side.rocker) !== 'dynamic' ||
      getBodyType(world, side.bogie) !== 'dynamic'
    )
      throw new RangeError('rockerBogie arm body is missing or detached');
    if (active && (!isBodyEnabled(world, side.rocker) || !isBodyEnabled(world, side.bogie)))
      throw new RangeError('disabled vehicle carrier');
    const rj = getJoint(world, side.rockerJoint);
    const bj = getJoint(world, side.bogieJoint);
    if (
      rj?.type !== 'hinge' ||
      rj.bodyA !== vehicle.chassis ||
      rj.bodyB !== side.rocker ||
      bj?.type !== 'hinge' ||
      bj.bodyA !== side.rocker ||
      bj.bodyB !== side.bogie
    )
      throw new RangeError('rockerBogie hinge joint is missing or detached');
  }
  const rightJoint = getJoint(world, rb.right.rockerJoint);
  if (rightJoint?.mimic?.joint !== rb.left.rockerJoint)
    throw new RangeError('rockerBogie differential bar constraint is missing or detached');
}

/** Apply optional passive viscous damping torques at rocker and bogie hinges. */
export function applyRockerBogieDamping(world: World, vehicle: Vehicle, loads: PendingLoads): void {
  const rb = vehicle.rockerBogie;
  const opts = vehicle.options.rockerBogie;
  if (!rb || !opts) return;
  const rDamp = opts.rocker.damping ?? 0;
  const bDamp = opts.bogie.damping ?? 0;
  if (rDamp <= 0 && bDamp <= 0) return;
  const axisX = directionToWorld(bodyPose(world, vehicle.chassis), [1, 0, 0]);
  for (const side of [rb.left, rb.right]) {
    if (rDamp > 0) {
      const { speed } = getJointCoordinate(world, side.rockerJoint);
      const tau = -rDamp * speed;
      loads.add(side.rocker, [0, 0, 0], scale(axisX, tau));
      loads.add(vehicle.chassis, [0, 0, 0], scale(axisX, -tau));
    }
    if (bDamp > 0) {
      const { speed } = getJointCoordinate(world, side.bogieJoint);
      const tau = -bDamp * speed;
      loads.add(side.bogie, [0, 0, 0], scale(axisX, tau));
      loads.add(side.rocker, [0, 0, 0], scale(axisX, -tau));
    }
  }
}

export function setRockerBogieEnabled(
  world: World,
  rb: VehicleRockerBogie,
  enabled: boolean
): void {
  for (const body of rockerBogieBodies(rb)) setBodyEnabled(world, body, enabled);
}

export function detachRockerBogie(world: World, rb: VehicleRockerBogie): void {
  removeBody(world, rb.right.bogie);
  removeBody(world, rb.left.bogie);
  removeBody(world, rb.right.rocker);
  removeBody(world, rb.left.rocker);
}

/** Read live rocker/bogie pitch angles, wheel centers, bearing reactions and differential bar torque. */
export function getVehicleRockerBogieState(
  world: World,
  vehicle: Vehicle
): VehicleRockerBogieState {
  const rb = vehicle.rockerBogie;
  if (!rb) throw new RangeError('vehicle has no rockerBogie suspension');
  checkRockerBogie(world, vehicle);
  const axisX = directionToWorld(bodyPose(world, vehicle.chassis), [1, 0, 0]);
  const readSide = (
    side: VehicleRockerBogieSideHandles,
    sideIndex: 0 | 1
  ): VehicleRockerBogieSideState => {
    const rCoord = getJointCoordinate(world, side.rockerJoint);
    const bCoord = getJointCoordinate(world, side.bogieJoint);
    const rReact = getJointReaction(world, side.rockerJoint);
    const bReact = getJointReaction(world, side.bogieJoint);
    const wheelCenters = [0, 1, 2].map((a) => {
      const w = rb.wheels[2 * a + sideIndex]!;
      return pointToWorld(bodyPose(world, w.body), w.localHub);
    });
    return {
      ...side,
      rockerAngle: rCoord.position,
      rockerSpeed: rCoord.speed,
      bogieAngle: bCoord.position,
      bogieSpeed: bCoord.speed,
      wheelCenters,
      rockerForce: rReact.force,
      rockerTorque: rReact.torque,
      bogieForce: bReact.force,
      bogieTorque: bReact.torque,
    };
  };
  const left = readSide(rb.left, 0);
  const right = readSide(rb.right, 1);
  const mimicTorque = getJointReaction(world, rb.right.rockerJoint, 'mimic').torque;
  const differentialTorque = dot(mimicTorque, axisX);
  return {
    left,
    right,
    differentialError: left.rockerAngle + right.rockerAngle,
    differentialTorque,
    chassisDifferentialTorque: -2 * differentialTorque,
  };
}
