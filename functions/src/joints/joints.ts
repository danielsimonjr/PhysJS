/**
 * Adding, removing and reading joints. A descriptor is checked against its
 * `JOINT_TYPES` row: the shared fields, then exactly that row's parameters.
 * Anchors and the hinge axis are given in world frame and stored in each
 * body's frame, with the bodies' relative rotation as the reference.
 */

import { quaternionConjugate, quaternionMultiply } from '@danielsimonjr/mathts-functions';
import {
  JOINT_TYPES,
  type BodyHandle,
  type JointAxis,
  type JointAxisMotor,
  type JointDescriptor,
  type JointHandle,
  type JointRecord,
  type JointTypeRecord,
  type NumericInput,
  type World,
} from '@danielsimonjr/physjs-core';
import {
  bodyPose,
  directionToLocal,
  pointToLocal,
  pointToWorld,
  directionToWorld,
} from '../collision/pose';
import { add, cross, dot, length, sub, unit } from '../collision/vector';
import { editBoxConnection, removeBoxConnection } from '../dynamics/box-topology';
import { readColumn } from '../world/storage';
import {
  param,
  stops,
  motor,
  servo,
  drives,
  angularLimits,
  frequency,
  sphericalDrive,
  sphericalLimits,
  steeringDrive,
  moverDrive,
  specialControls,
  vectorDrive,
  checkedSpringSettings,
  cylindricalAngularStops as cylindricalAngularLimits,
  cylindricalAngularMotor,
  cylindricalAngularServo,
  cylindricalAngularSpring,
  cylindricalRotaryControls,
  type JointSpring,
  type MotorDrive,
  type SphericalDrive,
  type SphericalLimits,
  type SteeringDrive,
} from './settings';
import { removeShaftGearbox } from './shaft-gearbox';
import { removeShaftEngine } from './shaft-engine';
import { removeTorqueConverter } from './torque-converter';
import { removeClutch } from './clutch';
import { removePlanetary } from './planetary';
import { transmissionGeometry } from './transmission';
import { sphereCoordinates, wheelCoordinates, hingeAngle } from './coordinates';
import {
  angularAxes,
  axisGeometry,
  checkedControls,
  checkedMask,
  checkAxis,
  secondary,
} from './axes';
import { wakeSlot } from '../dynamics/sleep';
import { requireSlot } from '../world/handles';
import { readWorldVector } from '../world/planar';
import { readValue, rejectUnknownKeys, requireRecord } from '../world/validate';

const SHARED_KEYS = [
  'type',
  'bodyA',
  'bodyB',
  'anchorA',
  'anchorB',
  'collideConnected',
  'breakForce',
  'breakTorque',
];
const BY_NAME = new Map<string, { row: JointTypeRecord; keys: ReadonlySet<string> }>(
  JOINT_TYPES.map((row: JointTypeRecord) => [
    row.name,
    {
      row,
      keys: new Set([
        ...SHARED_KEYS,
        ...Object.keys(row.params),
        ...(row.axisControls ? ['axisControls', 'continuousAxis'] : []),
        ...(row.drive === 'angular' || row.drive === 'cylindrical' ? ['continuousAngle'] : []),
      ]),
    },
  ])
);

const triple = (v: readonly number[]): [number, number, number] => [v[0]!, v[1]!, v[2]!];

function breaking(descriptor: JointDescriptor) {
  const thresholds: { breakForce?: number; breakTorque?: number } = {};
  for (const name of ['breakForce', 'breakTorque'] as const) {
    const value = descriptor[name];
    if (value === undefined) continue;
    readValue(name, value, { components: 1, scalar: true, rule: 'positive' });
    thresholds[name] = value;
  }
  return thresholds;
}

/**
 * Adds a joint between two bodies and returns its handle.
 *
 * ```ts
 * addJoint(world, { type: 'hinge', bodyA: frame, bodyB: door, anchorA: [1, 1, 0], axis: [0, 1, 0] });
 * addJoint(world, { type: 'spring', bodyA: a, bodyB: b, anchorA: [0, 0, 0], anchorB: [0, 2, 0], stiffness: 100 });
 * ```
 *
 * The joint holds what its `JOINT_TYPES` row locks, from the poses at this
 * call. Unless `collideConnected` is true the two bodies stop colliding.
 * Box3D ordered steps preserve existing broadphase pairs on creation.
 */
export function addJoint(world: World, descriptor: JointDescriptor): JointHandle {
  const record = buildJointRecord(world, descriptor);
  const handle = world.joints.next++ as JointHandle;
  replaceJoint(world, handle, record);
  return handle;
}

/** Validate the descriptor without creating a new handle or waking either body. */
export function buildJointRecord(world: World, descriptor: JointDescriptor): JointRecord {
  requireRecord('joint descriptor', descriptor);
  const entry = BY_NAME.get(descriptor.type);
  if (entry === undefined) {
    const known = JOINT_TYPES.map((row) => row.name).join(', ');
    throw new RangeError(`joint type must be one of ${known}; got ${String(descriptor.type)}`);
  }
  const { row, keys } = entry;
  if (!row.dims.includes(world.dims)) {
    throw new RangeError(`${row.name} joints need a ${row.dims.join(' or ')}-D world`);
  }
  rejectUnknownKeys(`${row.name} joint`, descriptor, keys);
  const { bodyA, bodyB } = descriptor;
  requireSlot(world.bodies, bodyA);
  requireSlot(world.bodies, bodyB);
  if (bodyA === bodyB) throw new RangeError('a joint needs two different bodies');
  const anchorA = readWorldVector(world, 'anchorA', descriptor.anchorA);
  const anchorB =
    descriptor.anchorB === undefined
      ? anchorA
      : readWorldVector(world, 'anchorB', descriptor.anchorB);
  const collideConnected = descriptor.collideConnected ?? false;
  if (typeof collideConnected !== 'boolean') {
    throw new TypeError('collideConnected must be a boolean');
  }
  if (descriptor.continuousAngle !== undefined && typeof descriptor.continuousAngle !== 'boolean')
    throw new TypeError('continuousAngle must be a boolean');
  const { continuousAxis } = descriptor;
  if (continuousAxis !== undefined) {
    if (!angularAxes.includes(continuousAxis))
      throw new RangeError('continuousAxis needs an angular axis');
    checkAxis(world, row.name, continuousAxis);
  }
  if (
    row.linear === 'rope' &&
    descriptor.damping !== undefined &&
    descriptor.stiffness === undefined
  )
    throw new RangeError('rope damping requires positive stiffness');
  const controls = specialControls(row, world, descriptor);
  if (row.linear === 'transmission' && world.dims === 2 && descriptor.axis !== undefined)
    throw new RangeError('planar shafts use the fixed +Z axis');
  const axisInput = row.params.axis
    ? descriptor.axis === undefined && row.params.axis.optional
      ? row.linear === 'generic'
        ? [1, 0, 0]
        : row.linear === 'pogo'
          ? [0, 1, 0]
          : [0, 0, 1]
      : readWorldVector(world, row.name + '.axis', descriptor.axis!)
    : row.angular === 'hinge'
      ? [0, 0, 1]
      : undefined;
  const axis = axisInput && unit(axisInput);
  if (axisInput !== undefined && axis === undefined) {
    throw new RangeError(`${row.name}.axis must not be the zero vector`);
  }
  if (row.angular === 'universal' && descriptor.secondaryAxis === undefined)
    throw new RangeError('universal joint requires secondaryAxis');
  let rackAxis: number[] | undefined;
  if (row.name === 'rackPinion') {
    rackAxis = unit(readWorldVector(world, 'rackPinion.rackAxis', descriptor.rackAxis!));
    if (!rackAxis || Math.abs(dot(axis!, rackAxis)) > 1e-6)
      throw new RangeError('rackAxis must be nonzero and perpendicular to axis');
  }
  const pitch = row.name === 'screw' ? param(row, descriptor, 'pitch')![0]! : undefined;
  if (pitch !== undefined && pitch === 0) throw new RangeError('screw.pitch must be nonzero');
  const axisB =
    row.angular === 'universal'
      ? secondary(world, axis!, descriptor.secondaryAxis)
      : (rackAxis ?? axis);
  let axle: number[] | undefined;
  if (row.drive === 'wheel') {
    if (world.dims === 2) {
      if (
        descriptor.axle !== undefined ||
        descriptor.steeringAngle !== undefined ||
        descriptor.steeringLimits !== undefined ||
        descriptor.steeringHertz !== undefined ||
        descriptor.steeringDampingRatio !== undefined ||
        descriptor.maxSteeringTorque !== undefined
      )
        throw new TypeError('axle and steering controls require a 3D wheel');
    } else {
      axle = unit(readWorldVector(world, 'axle', descriptor.axle!));
      if (!axle || Math.abs(dot(axis!, axle)) > 1e-9)
        throw new RangeError('axle must be nonzero and perpendicular to axis');
    }
  }
  const poseA = bodyPose(world, bodyA);
  const poseB = bodyPose(world, bodyB);
  const reference = quaternionMultiply(quaternionConjugate(poseA.rotation), [...poseB.rotation]);
  const lockedAxes =
    row.linear === 'generic'
      ? checkedMask(world, descriptor.lockedAxes === undefined ? 0 : descriptor.lockedAxes)
      : 0;
  const record: JointRecord = {
    type: row.name as JointRecord['type'],
    bodyA,
    bodyB,
    localAnchorA: triple(pointToLocal(poseA, anchorA)),
    localAnchorB: triple(pointToLocal(poseB, anchorB)),
    localAxisA: axis ? triple(directionToLocal(poseA, axis)) : [0, 0, 0],
    localAxisB: axisB ? triple(directionToLocal(poseB, axisB)) : [0, 0, 0],
    reference: [reference[0]!, reference[1]!, reference[2]!, reference[3]!],
    collideConnected,
    stiffness: param(row, descriptor, 'stiffness')?.[0] ?? 0,
    damping: param(row, descriptor, 'damping')?.[0] ?? 0,
    restLength:
      param(row, descriptor, row.linear === 'rope' ? 'maxLength' : 'restLength')?.[0] ??
      (row.drive === 'wheel' || row.linear === 'pogo' || row.linear === 'screw'
        ? dot(axis!, sub(anchorB, anchorA))
        : row.name === 'rackPinion'
          ? dot(rackAxis!, sub(anchorB, anchorA))
          : length(sub(anchorB, anchorA))),
    ...(pitch !== undefined ? { pitch } : {}),
    ...(row.name === 'pulley'
      ? {
          transmission: {
            kind: 'pulley' as const,
            radiusA: param(row, descriptor, 'radiusA')![0]!,
            radiusB: param(row, descriptor, 'radiusB')![0]!,
          },
        }
      : row.name === 'gear'
        ? { transmission: { kind: 'gear' as const, ratio: param(row, descriptor, 'ratio')![0]! } }
        : row.name === 'rackPinion'
          ? {
              transmission: {
                kind: 'rackPinion' as const,
                pitchRadius: param(row, descriptor, 'pitchRadius')![0]!,
              },
            }
          : {}),
    ...controls,
    ...cylindricalRotaryControls(row, descriptor),
    ...(row.linear === 'generic'
      ? {
          lockedAxes,
          localSecondaryA: directionToLocal(
            poseA,
            secondary(world, axis!, descriptor.secondaryAxis)
          ),
        }
      : {}),
    ...(descriptor.axisControls === undefined
      ? {}
      : checkedControls(world, row.name, lockedAxes, descriptor.axisControls, continuousAxis)),
    ...breaking(descriptor),
    ...(continuousAxis && { continuousAxis }),
    ...(descriptor.continuousAngle ||
    continuousAxis ||
    row.name === 'screw' ||
    row.name === 'rackPinion'
      ? { unwrappedAngle: 0 }
      : {}),
    ...stops(row, descriptor.limits, descriptor.continuousAngle),
    ...drives(world, row, descriptor),
    ...(descriptor.maxTorque === undefined
      ? {}
      : { maxTorque: param(row, descriptor, 'maxTorque')![0]! }),
    ...(axle
      ? {
          axle: {
            a: directionToLocal(poseA, axle),
            b: directionToLocal(poseB, axle),
            steeringAngle: param(row, descriptor, 'steeringAngle')?.[0] ?? 0,
            ...steeringDrive(row, descriptor),
            ...(descriptor.steeringLimits !== undefined
              ? {
                  steeringLimits: angularLimits(row, 'steeringLimits', descriptor.steeringLimits)!,
                }
              : {}),
          },
        }
      : {}),
  };
  if (record.transmission && !transmissionGeometry(record, poseA, poseB))
    throw new RangeError('shaft centres must be distinct and coplanar with a valid tangent');
  return record;
}

function detachCouplings(world: World) {
  for (const [id, t] of world.joints.shaftGearboxes ?? [])
    if (t.ports.some((h) => h !== false && !world.joints.byHandle.has(h)))
      removeShaftGearbox(world, id);
  for (const [id, t] of world.joints.shaftEngines ?? [])
    if (t.ports.some((h) => h !== false && !world.joints.byHandle.has(h)))
      removeShaftEngine(world, id);
  for (const [id, t] of world.joints.torqueConverters ?? [])
    if (t.ports.some((h) => h !== false && !world.joints.byHandle.has(h)))
      removeTorqueConverter(world, id);
  for (const [id, c] of world.joints.clutches ?? [])
    if (c.ports.some((h) => h !== false && !world.joints.byHandle.has(h))) removeClutch(world, id);
  for (const [id, p] of world.joints.planetaries ?? [])
    if (p.ports.some((h) => h !== false && !world.joints.byHandle.has(h)))
      removePlanetary(world, id);
  for (const [id, joint] of world.joints.byHandle)
    if (joint.mimic && !world.joints.byHandle.has(joint.mimic.joint)) {
      const { mimic: _, ...free } = joint;
      world.joints.byHandle.set(id, free);
      for (const body of [joint.bodyA, joint.bodyB])
        wakeSlot(world, requireSlot(world.bodies, body));
    }
}

/** Internal detach for callers that handle wake-up as an island transfer. */
export function unlinkJoint(world: World, handle: JointHandle) {
  const record = world.joints.byHandle.get(handle);
  if (record === undefined)
    throw new RangeError(`joint handle ${handle} is not live in this world`);
  removeBoxConnection(world, handle, record);
  world.joints.byHandle.delete(handle);
  detachCouplings(world);
  return record;
}

/** Removes a joint and wakes its bodies. */
export function removeJoint(world: World, handle: JointHandle): void {
  const record = unlinkJoint(world, handle);
  for (const body of [record.bodyA, record.bodyB]) {
    const slot = requireSlot(world.bodies, body);
    wakeSlot(world, slot);
  }
}

/** The stored joint, or `undefined` for a handle that is not live. */
export function getJoint(world: World, handle: JointHandle): JointRecord | undefined {
  return world.joints.byHandle.get(handle);
}

/** Advance a plastic eye only once, from the accepted positions. Solver
 * retries, Jacobian evaluations and readbacks cannot accumulate set. */
function settledBushing(world: World, joint: JointRecord) {
  const b = joint.bushing!;
  const a = bodyPose(world, joint.bodyA),
    end = bodyPose(world, joint.bodyB);
  const d = directionToLocal(
    a,
    sub(pointToWorld(end, joint.localAnchorB), pointToWorld(a, joint.localAnchorA))
  );
  // The wishbone pivot uses the chassis axes for its generic joint frame.
  const offset = b.offset.slice();
  let work = b.plasticWork;
  for (let i = 0; i < 3; i++) {
    const limit = b.yieldForce[i]! / b.stiffness[i]!;
    const elastic = d[i]! - offset[i]!;
    if (Math.abs(elastic) <= limit) continue;
    const next = d[i]! - Math.sign(elastic) * limit;
    work += b.yieldForce[i]! * Math.abs(next - offset[i]!);
    offset[i] = next;
  }
  return { ...joint, bushing: { ...b, offset, plasticWork: work } };
}

/** Store winding and elastic history after positions and kinematic targets have been accepted.
 * Queries and trial constraint assembly leave the committed branch unchanged. */
export function updateHingeAngles(world: World): void {
  for (const [id, joint] of world.joints.byHandle) {
    if (
      (joint.unwrappedAngle === undefined && !joint.bushing) ||
      world.bodies.disabled?.has(joint.bodyA) ||
      world.bodies.disabled?.has(joint.bodyB)
    )
      continue;
    if (joint.bushing) {
      world.joints.byHandle.set(id, settledBushing(world, joint));
      continue;
    }
    const a = bodyPose(world, joint.bodyA),
      b = bodyPose(world, joint.bodyB);
    const angle = joint.continuousAxis
      ? axisGeometry(joint, a, b, joint.continuousAxis).position
      : hingeAngle(joint, a, b, directionToWorld(a, joint.localAxisA));
    if (angle !== joint.unwrappedAngle)
      world.joints.byHandle.set(id, { ...joint, unwrappedAngle: angle });
  }
}

function liveJoint(world: World, handle: JointHandle): JointRecord {
  const joint = getJoint(world, handle);
  if (!joint) throw new RangeError(`joint handle ${handle} is not live in this world`);
  return joint;
}

function driveRow(joint: JointRecord) {
  const { row } = BY_NAME.get(joint.type)!;
  if (!row.drive) throw new RangeError(`${row.name} has no driven axis`);
  return row;
}

/** Replace the joint record for an existing handle. */
export function replaceJoint(world: World, handle: JointHandle, joint: JointRecord, wake = true) {
  editBoxConnection(world, handle, joint, world.joints.byHandle.get(handle));
  world.joints.byHandle.set(handle, joint);
  if (!wake) return;
  wakeSlot(world, requireSlot(world.bodies, joint.bodyA));
  wakeSlot(world, requireSlot(world.bodies, joint.bodyB));
}

/** Allow or suppress contacts between the connected bodies. A different
 * excluding joint can still block the pair. Wakes both bodies on a change. */
export function setJointCollideConnected(
  world: World,
  handle: JointHandle,
  collideConnected: boolean
): void {
  const joint = liveJoint(world, handle);
  if (typeof collideConnected !== 'boolean')
    throw new TypeError('collideConnected must be a boolean');
  if (joint.collideConnected !== collideConnected)
    replaceJoint(world, handle, { ...joint, collideConnected });
}

/** Change a generic joint's locked axes without changing its reference pose. */
export function setJointLockedAxes(world: World, handle: JointHandle, mask: number): void {
  const joint = liveJoint(world, handle);
  if (joint.type !== 'generic') throw new RangeError('expected a generic joint');
  const lockedAxes = checkedMask(world, mask);
  if (joint.axisControls)
    checkedControls(world, joint.type, lockedAxes, joint.axisControls, joint.continuousAxis);
  replaceJoint(world, handle, { ...joint, lockedAxes });
}

function changeAxis(
  world: World,
  handle: JointHandle,
  axis: JointAxis,
  key: 'motor' | 'limits',
  value: JointAxisMotor | NumericInput | undefined
) {
  const { axisControls, ...joint } = liveJoint(world, handle);
  checkAxis(world, joint.type, axis);
  const controls = { ...axisControls };
  const control = { ...controls[axis] };
  if (value === undefined) delete control[key];
  else Object.assign(control, { [key]: value });
  if (Object.keys(control).length) controls[axis] = control;
  else delete controls[axis];
  replaceJoint(world, handle, {
    ...joint,
    ...checkedControls(world, joint.type, joint.lockedAxes ?? 0, controls, joint.continuousAxis),
  });
}

/** Replace a single generic or spherical motor. Omit the command to disengage it. */
export function setJointAxisMotor(
  world: World,
  handle: JointHandle,
  axis: JointAxis,
  motor?: JointAxisMotor
): void {
  changeAxis(world, handle, axis, 'motor', motor);
}

/** Replace a pair of axis stops. Omit the limits to release the stops. */
export function setJointAxisLimits(
  world: World,
  handle: JointHandle,
  axis: JointAxis,
  limits?: NumericInput
): void {
  changeAxis(world, handle, axis, 'limits', limits);
}

/** Read the two journal axes and anchor positions in world space. Positive
 * angular error means the angle between journals exceeds a right angle. */
export function getUniversalJointState(world: World, handle: JointHandle) {
  const joint = liveJoint(world, handle);
  if (joint.type !== 'universal') throw new RangeError('expected a universal joint');
  const a = bodyPose(world, joint.bodyA),
    b = bodyPose(world, joint.bodyB);
  const anchorA = pointToWorld(a, joint.localAnchorA),
    anchorB = pointToWorld(b, joint.localAnchorB);
  const axisA = directionToWorld(a, joint.localAxisA),
    axisB = directionToWorld(b, joint.localAxisB);
  return {
    anchorA,
    anchorB,
    axisA,
    axisB,
    drift: length(sub(anchorB, anchorA)),
    error: Math.atan2(-dot(axisA, axisB), length(cross(axisA, axisB))),
  };
}

/** Current generic or spherical axis position and its time derivative. */
export function getJointAxisCoordinate(
  world: World,
  handle: JointHandle,
  axis: JointAxis
): { position: number; speed: number } {
  const joint = liveJoint(world, handle);
  checkAxis(world, joint.type, axis);
  const a = bodyPose(world, joint.bodyA),
    b = bodyPose(world, joint.bodyB);
  const { position, direction, point } = axisGeometry(joint, a, b, axis);
  const velocity = (body: BodyHandle, com: readonly number[]) => {
    const slot = requireSlot(world.bodies, body);
    const w = readColumn(world.bodies, 'angularVelocity', slot, [0, 0, 0]);
    if (!point) return w;
    return add(
      readColumn(world.bodies, 'linearVelocity', slot, [0, 0, 0]),
      cross(w, sub(point, com))
    );
  };
  return {
    position,
    speed: dot(
      direction,
      sub(velocity(joint.bodyB, b.position), velocity(joint.bodyA, a.position))
    ),
  };
}

/** Change a velocity motor, or omit both speed and maximum effort to turn it off. */
export function setJointMotor(
  world: World,
  handle: JointHandle,
  speed?: number,
  maxEffort?: number
): void {
  const joint = liveJoint(world, handle);
  const { motor: _old, servo: _servo, ...rest } = joint;
  replaceJoint(world, handle, { ...rest, ...motor(driveRow(joint), speed, maxEffort) });
}

/** Replace an axis velocity drive with a force-limited position servo. */
export function setJointServo(
  world: World,
  handle: JointHandle,
  target: number,
  stiffness: number,
  damping: number,
  maxEffort: number
): void {
  const joint = liveJoint(world, handle);
  const { motor: _motor, ...rest } = joint;
  replaceJoint(world, handle, {
    ...rest,
    ...servo(
      driveRow(joint),
      target,
      stiffness,
      damping,
      maxEffort,
      joint.unwrappedAngle !== undefined
    ),
  });
}

/** Replace the axial or frame springs, preserving any independent velocity drive. */
export function setJointSpring(
  world: World,
  handle: JointHandle,
  settings: JointSpring = {}
): void {
  const {
    axisSpring: _axis,
    angularSpring: _angular,
    linearSpring: _linear,
    ...joint
  } = liveJoint(world, handle);
  const options = checkedSpringSettings(
    BY_NAME.get(joint.type)!.row,
    settings,
    joint.unwrappedAngle !== undefined
  );
  replaceJoint(world, handle, {
    ...joint,
    ...options,
    ...(joint.type === 'parallel' ? { stiffness: 0, damping: 0 } : {}),
  });
}

/** Replace a motor joint's velocity commands independently of its springs. */
export function setMotorDrive(world: World, handle: JointHandle, drive: MotorDrive = {}): void {
  const { linearDrive: _linear, angularDrive: _angular, ...joint } = liveJoint(world, handle);
  if (joint.type !== 'motor') throw new RangeError('expected a motor joint');
  requireRecord('motor drive', drive);
  rejectUnknownKeys(
    'motor drive',
    drive,
    new Set(['linearVelocity', 'angularVelocity', 'maxMotorForce', 'maxMotorTorque'])
  );
  const options = vectorDrive(world, BY_NAME.get(joint.type)!.row, drive);
  replaceJoint(world, handle, { ...joint, ...options });
}

/** Pitch geometry and signed surface speeds (m/s) along the common tangent.
 * Returns undefined while there is no valid line of contact. */
export function getTransmissionState(world: World, handle: JointHandle) {
  const joint = liveJoint(world, handle);
  if (!joint.transmission) throw new RangeError('expected a gear or pulley joint');
  const a = bodyPose(world, joint.bodyA),
    b = bodyPose(world, joint.bodyB);
  const geometry = transmissionGeometry(joint, a, b);
  if (!geometry) return;
  const { pointA, pointB, direction } = geometry;
  function speed(body: BodyHandle, arm: number[]) {
    const slot = requireSlot(world.bodies, body);
    const read = (field: 'linearVelocity' | 'angularVelocity') =>
      readColumn(world.bodies, field, slot, [0, 0, 0]);
    return dot(direction, add(read('linearVelocity'), cross(read('angularVelocity'), arm)));
  }
  const speedA = speed(joint.bodyA, sub(pointA, a.position)),
    speedB = speed(joint.bodyB, sub(pointB, b.position));
  return {
    pointA: pointA.slice(0, world.dims),
    pointB: pointB.slice(0, world.dims),
    direction: direction.slice(0, world.dims),
    speedA,
    speedB,
    slip: speedB - speedA,
  };
}

/** Instantaneous scalar position and speed. Hinges report radians, linear joints metres. */
export function getJointCoordinate(
  world: World,
  handle: JointHandle
): { position: number; speed: number } {
  const joint = liveJoint(world, handle);
  const { row } = BY_NAME.get(joint.type)!;
  if (!row.drive && row.linear !== 'rope' && row.linear !== 'spring')
    throw new RangeError('joint has no scalar coordinate');
  const a = bodyPose(world, joint.bodyA),
    b = bodyPose(world, joint.bodyB);
  const read = (body: BodyHandle, field: 'linearVelocity' | 'angularVelocity') =>
    readColumn(world.bodies, field, requireSlot(world.bodies, body), [0, 0, 0]);
  const wa = read(joint.bodyA, 'angularVelocity'),
    wb = read(joint.bodyB, 'angularVelocity');
  const axis = directionToWorld(a, joint.localAxisA);
  if (row.drive === 'angular')
    return {
      position: hingeAngle(joint, a, b, axis),
      speed: dot(sub(wb, wa), axis),
    };
  const ra = directionToWorld(a, joint.localAnchorA),
    rb = directionToWorld(b, joint.localAnchorB);
  const offset = sub(add(b.position, rb), add(a.position, ra));
  const va = add(read(joint.bodyA, 'linearVelocity'), cross(wa, ra));
  const vb = add(read(joint.bodyB, 'linearVelocity'), cross(wb, rb));
  const relative = sub(vb, va);
  if (row.linear === 'slider')
    return {
      position: dot(offset, axis),
      speed: dot(relative, axis) + dot(offset, cross(wa, axis)),
    };
  const direction = unit(offset);
  return {
    position: length(offset),
    speed: direction ? dot(relative, direction) : length(relative),
  };
}

/** Update the rotary velocity motor on a `cylindrical` joint, or omit both arguments to disengage. */
export function setCylindricalAngularMotor(
  world: World,
  handle: JointHandle,
  speed?: number,
  maxTorque?: number
): void {
  const joint = liveJoint(world, handle);
  if (joint.type !== 'cylindrical') throw new RangeError('expected a cylindrical joint');
  const { row } = BY_NAME.get(joint.type)!;
  const { motor: _oldM, servo: _oldS, ...restRotary } = joint.rotary ?? {};
  const nextRotary = { ...restRotary, ...cylindricalAngularMotor(row, speed, maxTorque) };
  const { rotary: _prev, ...rest } = joint;
  replaceJoint(
    world,
    handle,
    Object.keys(nextRotary).length ? { ...rest, rotary: nextRotary } : rest
  );
}

/** Update or clear the rotary angle limits on a `cylindrical` joint. */
export function setCylindricalAngularLimits(
  world: World,
  handle: JointHandle,
  limits?: NumericInput
): void {
  const joint = liveJoint(world, handle);
  if (joint.type !== 'cylindrical') throw new RangeError('expected a cylindrical joint');
  const { row } = BY_NAME.get(joint.type)!;
  const { limits: _oldL, ...restRotary } = joint.rotary ?? {};
  const nextRotary = {
    ...restRotary,
    ...cylindricalAngularLimits(row, limits, joint.unwrappedAngle !== undefined),
  };
  const { rotary: _prev, ...rest } = joint;
  replaceJoint(
    world,
    handle,
    Object.keys(nextRotary).length ? { ...rest, rotary: nextRotary } : rest
  );
}

/** Set a torque-limited rotary position servo on a `cylindrical` joint. */
export function setCylindricalAngularServo(
  world: World,
  handle: JointHandle,
  target: number,
  stiffness: number,
  damping: number,
  maxTorque: number
): void {
  const joint = liveJoint(world, handle);
  if (joint.type !== 'cylindrical') throw new RangeError('expected a cylindrical joint');
  const { row } = BY_NAME.get(joint.type)!;
  const { motor: _oldM, servo: _oldS, ...restRotary } = joint.rotary ?? {};
  const nextRotary = {
    ...restRotary,
    ...cylindricalAngularServo(
      row,
      target,
      stiffness,
      damping,
      maxTorque,
      joint.unwrappedAngle !== undefined
    ),
  };
  replaceJoint(world, handle, { ...joint, rotary: nextRotary });
}

/** Set or clear the rotary frequency spring on a `cylindrical` joint. */
export function setCylindricalAngularSpring(
  world: World,
  handle: JointHandle,
  settings: Pick<JointDescriptor, 'angularHertz' | 'angularDampingRatio' | 'targetAngle'> = {}
): void {
  const joint = liveJoint(world, handle);
  if (joint.type !== 'cylindrical') throw new RangeError('expected a cylindrical joint');
  const { row } = BY_NAME.get(joint.type)!;
  const { spring: _oldSp, ...restRotary } = joint.rotary ?? {};
  const nextRotary = {
    ...restRotary,
    ...cylindricalAngularSpring(row, settings, joint.unwrappedAngle !== undefined),
  };
  const { rotary: _prev, ...rest } = joint;
  replaceJoint(
    world,
    handle,
    Object.keys(nextRotary).length ? { ...rest, rotary: nextRotary } : rest
  );
}

/** Current axial translation/speed (m, m/s) and rotation angle/speed (rad, rad/s) of a `cylindrical` joint. */
export function getCylindricalState(
  world: World,
  handle: JointHandle
): { translation: number; linearSpeed: number; angle: number; angularSpeed: number } {
  const joint = liveJoint(world, handle);
  if (joint.type !== 'cylindrical') throw new RangeError('expected a cylindrical joint');
  const a = bodyPose(world, joint.bodyA);
  const b = bodyPose(world, joint.bodyB);
  const read = (body: BodyHandle, field: 'linearVelocity' | 'angularVelocity') =>
    readColumn(world.bodies, field, requireSlot(world.bodies, body), [0, 0, 0]);
  const wa = read(joint.bodyA, 'angularVelocity');
  const wb = read(joint.bodyB, 'angularVelocity');
  const axis = directionToWorld(a, joint.localAxisA);
  const ra = directionToWorld(a, joint.localAnchorA);
  const rb = directionToWorld(b, joint.localAnchorB);
  const offset = sub(add(b.position, rb), add(a.position, ra));
  const va = add(read(joint.bodyA, 'linearVelocity'), cross(wa, ra));
  const vb = add(read(joint.bodyB, 'linearVelocity'), cross(wb, rb));
  const relative = sub(vb, va);
  return {
    translation: dot(offset, axis),
    linearSpeed: dot(relative, axis) + dot(offset, cross(wa, axis)),
    angle: hingeAngle(joint, a, b, axis),
    angularSpeed: dot(sub(wb, wa), axis),
  };
}

/** Current helical translation/speed (m, m/s), unwrapped angle/speed (rad, rad/s) and pitch (m/rev) of a `screw` joint. */
export function getScrewState(
  world: World,
  handle: JointHandle
): {
  translation: number;
  linearSpeed: number;
  angle: number;
  angularSpeed: number;
  pitch: number;
} {
  const joint = liveJoint(world, handle);
  if (joint.type !== 'screw') throw new RangeError('expected a screw joint');
  const a = bodyPose(world, joint.bodyA);
  const b = bodyPose(world, joint.bodyB);
  const read = (body: BodyHandle, field: 'linearVelocity' | 'angularVelocity') =>
    readColumn(world.bodies, field, requireSlot(world.bodies, body), [0, 0, 0]);
  const wa = read(joint.bodyA, 'angularVelocity');
  const wb = read(joint.bodyB, 'angularVelocity');
  const axis = directionToWorld(a, joint.localAxisA);
  const ra = directionToWorld(a, joint.localAnchorA);
  const rb = directionToWorld(b, joint.localAnchorB);
  const offset = sub(add(b.position, rb), add(a.position, ra));
  const va = add(read(joint.bodyA, 'linearVelocity'), cross(wa, ra));
  const vb = add(read(joint.bodyB, 'linearVelocity'), cross(wb, rb));
  const relative = sub(vb, va);
  return {
    translation: dot(offset, axis) - joint.restLength,
    linearSpeed: dot(relative, axis) + dot(offset, cross(wa, axis)),
    angle: hingeAngle(joint, a, b, axis),
    angularSpeed: dot(sub(wb, wa), axis),
    pitch: joint.pitch!,
  };
}

/** Replace the mover's centre velocity and independent per-axis force caps. */
export function setMoverDrive(
  world: World,
  handle: JointHandle,
  linearVelocity: NumericInput,
  maxVelocityForce: NumericInput
): void {
  const joint = liveJoint(world, handle);
  if (!joint.mover) throw new RangeError('mover drive requires a mover');
  const mover = moverDrive(BY_NAME.get(joint.type)!.row, { linearVelocity, maxVelocityForce });
  replaceJoint(world, handle, { ...joint, mover });
}

/** Retune a pogo without discarding its internal velocity or impulse. */
export function setPogoSpring(
  world: World,
  handle: JointHandle,
  restLength: number,
  hertz: number,
  dampingRatio: number
): void {
  const joint = liveJoint(world, handle);
  if (!joint.pogo) throw new RangeError('expected a pogo');
  const { row } = BY_NAME.get(joint.type)!;
  readValue('restLength', restLength, row.params.restLength!);
  const spring = frequency(row, { hertz, dampingRatio }, 'spring')!;
  const pogo = { ...joint.pogo, ...spring };
  replaceJoint(world, handle, { ...joint, restLength, pogo });
}

/** Current projected length (m), spring speed (m/s) and normal impulse (N s). */
export function getPogoState(world: World, handle: JointHandle) {
  const joint = liveJoint(world, handle);
  if (!joint.pogo) throw new RangeError('expected a pogo');
  const a = bodyPose(world, joint.bodyA);
  const b = bodyPose(world, joint.bodyB);
  const d = sub(pointToWorld(b, joint.localAnchorB), pointToWorld(a, joint.localAnchorA));
  const { velocity, impulse } = joint.pogo;
  return { length: dot(directionToWorld(b, joint.localAxisB), d), velocity, impulse };
}

function sphericalJoint(world: World, handle: JointHandle) {
  const joint = liveJoint(world, handle);
  if (world.dims !== 3 || joint.type !== 'spherical')
    throw new RangeError('expected a 3D spherical joint');
  return joint;
}

/** Replace both spherical drive commands. Omitted drives disengage. */
export function setSphericalDrive(
  world: World,
  handle: JointHandle,
  drive: SphericalDrive = {}
): void {
  const { angularDrive: _old, rotationSpring: _spring, ...joint } = sphericalJoint(world, handle);
  requireRecord('spherical drive', drive);
  rejectUnknownKeys(
    'spherical drive',
    drive,
    new Set(['hertz', 'dampingRatio', 'targetRotation', 'motorVelocity', 'maxMotorTorque'])
  );
  replaceJoint(world, handle, { ...joint, ...sphericalDrive(BY_NAME.get(joint.type)!.row, drive) });
}

/** Replace the spherical swing and twist stops. Omitted limits disengage. */
export function setSphericalLimits(
  world: World,
  handle: JointHandle,
  limits: SphericalLimits = {}
): void {
  const { coneAngle: _old, twistLimits: _limits, ...joint } = sphericalJoint(world, handle);
  requireRecord('spherical limits', limits);
  rejectUnknownKeys('spherical limits', limits, new Set(['coneAngle', 'twistLimits']));
  replaceJoint(world, handle, {
    ...joint,
    ...sphericalLimits(BY_NAME.get(joint.type)!.row, limits),
  });
}

/** Current swing angle and signed twist from the reference orientation, in radians. */
export function getSphericalAngles(world: World, handle: JointHandle) {
  const joint = sphericalJoint(world, handle);
  const { coneAngle, twistAngle } = sphereCoordinates(
    joint,
    bodyPose(world, joint.bodyA),
    bodyPose(world, joint.bodyB)
  );
  return { coneAngle, twistAngle };
}

/** Set suspension frequency and damping ratio in place of absolute stiffness and damping. */
export function setWheelSuspension(
  world: World,
  handle: JointHandle,
  suspensionHertz: number,
  suspensionDampingRatio: number
): void {
  const joint = liveJoint(world, handle);
  if (joint.type !== 'wheel') throw new RangeError('expected a wheel');
  const suspension = frequency(
    driveRow(joint),
    { suspensionHertz, suspensionDampingRatio },
    'suspension'
  )!;
  replaceJoint(world, handle, { ...joint, stiffness: 0, damping: 0, suspension });
}

/** Steer a 3D wheel around its suspension axis, optionally replacing the drive settings. */
export function setWheelSteering(
  world: World,
  handle: JointHandle,
  steeringAngle: number,
  drive?: SteeringDrive
): void {
  const joint = liveJoint(world, handle);
  if (!joint.axle) throw new RangeError('steering requires a 3D wheel');
  const row = driveRow(joint);
  readValue('steeringAngle', steeringAngle, row.params.steeringAngle!);
  let axle = joint.axle;
  if (drive !== undefined) {
    requireRecord('steering drive', drive);
    rejectUnknownKeys(
      'steering drive',
      drive,
      new Set(['steeringHertz', 'steeringDampingRatio', 'maxSteeringTorque'])
    );
    const { steeringSpring: _spring, maxSteeringTorque: _cap, ...rest } = axle;
    axle = { ...rest, ...steeringDrive(row, drive) };
  }
  replaceJoint(world, handle, { ...joint, axle: { ...axle, steeringAngle } });
}

/** Change 3D steering limits independently of suspension travel and axle speed. */
export function setWheelSteeringLimits(
  world: World,
  handle: JointHandle,
  limits?: NumericInput
): void {
  const joint = liveJoint(world, handle);
  if (!joint.axle) throw new RangeError('steering requires a 3D wheel');
  const { steeringLimits: _old, ...axle } = joint.axle;
  const steeringLimits = angularLimits(driveRow(joint), 'steeringLimits', limits);
  replaceJoint(world, handle, {
    ...joint,
    axle: { ...axle, ...(steeringLimits ? { steeringLimits } : {}) },
  });
}

/** Signed suspension travel (m), steering angle (rad) and relative axle speed (rad/s). */
export function getWheelState(world: World, handle: JointHandle) {
  const joint = liveJoint(world, handle);
  if (joint.type !== 'wheel') throw new RangeError('expected a wheel');
  const a = bodyPose(world, joint.bodyA);
  const b = bodyPose(world, joint.bodyB);
  const d = sub(pointToWorld(b, joint.localAnchorB), pointToWorld(a, joint.localAnchorA));
  const travel = dot(directionToWorld(a, joint.localAxisA), d);
  const spin = (body: BodyHandle) =>
    readColumn(world.bodies, 'angularVelocity', requireSlot(world.bodies, body), [0, 0, 0]);
  const relative = sub(spin(joint.bodyB), spin(joint.bodyA));
  if (!joint.axle) return { travel, steeringAngle: 0, spinSpeed: relative[2]! };
  const { axle, steeringAngle } = wheelCoordinates(joint, a, b);
  return { travel, steeringAngle, spinSpeed: dot(relative, axle) };
}

/** Change travel or angular bounds, or omit the limits to remove both stops. */
export function setJointLimits(world: World, handle: JointHandle, limits?: NumericInput): void {
  const joint = liveJoint(world, handle);
  const { limits: _old, ...rest } = joint;
  replaceJoint(world, handle, {
    ...rest,
    ...stops(driveRow(joint), limits, joint.unwrappedAngle !== undefined),
  });
}

/** Last step's mean force (N) and pure couple (N m) on B at its anchor, world frame. */
export function getJointReaction(
  world: World,
  handle: JointHandle,
  source?:
    | 'motor'
    | 'spring'
    | 'steering'
    | 'mimic'
    | 'planetary'
    | 'clutch'
    | 'torqueConverter'
    | 'shaftEngine'
    | 'shaftGearbox'
): { force: number[]; torque: number[] } {
  if (
    source !== undefined &&
    source !== 'motor' &&
    source !== 'spring' &&
    source !== 'steering' &&
    source !== 'mimic' &&
    source !== 'clutch' &&
    source !== 'torqueConverter' &&
    source !== 'shaftEngine' &&
    source !== 'shaftGearbox' &&
    source !== 'planetary'
  )
    throw new RangeError('unknown joint reaction source');
  const total = liveJoint(world, handle).reaction;
  const reaction = source === undefined ? total : total?.[source];
  const force = reaction?.force ?? [0, 0, 0];
  const torque = reaction?.torque ?? [0, 0, 0];
  return world.dims === 2
    ? { force: force.slice(0, 2), torque: [torque[2]!] }
    : { force: [...force], torque: [...torque] };
}

/** Removes every joint attached to `body` (used by `removeBody`). */
export function removeBodyJoints(world: World, body: BodyHandle): void {
  for (const [handle, joint] of world.joints.byHandle) {
    if (joint.bodyA === body || joint.bodyB === body) {
      removeBoxConnection(world, handle, joint, true);
      world.joints.byHandle.delete(handle);
    }
  }
  detachCouplings(world);
}

/** Whether a joint without `collideConnected` links the two bodies. */
export function jointExcludes(world: World, a: BodyHandle, b: BodyHandle): boolean {
  for (const joint of world.joints.byHandle.values()) {
    if (joint.collideConnected) continue;
    if ((joint.bodyA === a && joint.bodyB === b) || (joint.bodyA === b && joint.bodyB === a)) {
      return true;
    }
  }
  return false;
}
