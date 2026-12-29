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
  type JointDescriptor,
  type JointHandle,
  type JointRecord,
  type JointTypeRecord,
  type NumericInput,
  type World,
} from '@danielsimonjr/physjs-core';
import { bodyPose, directionToLocal, pointToLocal } from '../collision/pose';
import { dot, length, sub, unit } from '../collision/vector';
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
  JOINT_TYPES.map((row) => [
    row.name,
    { row, keys: new Set([...SHARED_KEYS, ...Object.keys(row.params)]) },
  ])
);

const triple = (v: readonly number[]): [number, number, number] => [v[0]!, v[1]!, v[2]!];

/** Reads parameter `name` of `row`, or `undefined` when it is optional and omitted. */
function param(
  row: JointTypeRecord,
  descriptor: JointDescriptor,
  name: string
): number[] | undefined {
  const schema = row.params[name];
  if (schema === undefined) return undefined;
  const value = (descriptor as unknown as Record<string, unknown>)[name];
  if (value === undefined && schema.optional === true) return undefined;
  return readValue(`${row.name}.${name}`, value, schema);
}

function stops(row: JointTypeRecord, values: NumericInput | undefined) {
  if (values === undefined) return {};
  const [lower, upper] = readValue('limits', values, row.params.limits!) as [number, number];
  if (lower > upper) throw new RangeError('lower joint limit must not exceed upper limit');
  if (row.drive === 'angular' && (lower <= -Math.PI || upper >= Math.PI)) {
    throw new RangeError('angular limits must be strictly between -pi and pi');
  }
  return { limits: [lower, upper] as const };
}

function motor(row: JointTypeRecord, speed: number | undefined, maxEffort: number | undefined) {
  if (speed === undefined && maxEffort === undefined) return {};
  const name = row.drive === 'linear' ? 'maxMotorForce' : 'maxMotorTorque';
  readValue('motorSpeed', speed, row.params.motorSpeed!);
  readValue(name, maxEffort, row.params[name]!);
  return { motor: { speed: speed!, maxEffort: maxEffort! } };
}

function servo(
  row: JointTypeRecord,
  target: number,
  stiffness: number,
  damping: number,
  maxEffort: number
) {
  if (!row.params.motorTarget) throw new RangeError('joint has no position drive');
  readValue('motorTarget', target, row.params.motorTarget);
  readValue('motorStiffness', stiffness, row.params.motorStiffness!);
  readValue('motorDamping', damping, row.params.motorDamping!);
  readValue('maxEffort', maxEffort, { components: 1, scalar: true, rule: 'nonNegative' });
  if (row.drive === 'angular' && Math.abs(target) >= Math.PI)
    throw new RangeError('angular target must lie between -pi and pi');
  return { servo: { target, stiffness, damping, maxEffort } };
}

function drives(world: World, row: JointTypeRecord, d: JointDescriptor) {
  if (row.linear === 'motor') {
    const command = (angular: boolean) => {
      const value = angular ? d.angularVelocity : d.linearVelocity;
      const label = angular ? 'angularVelocity' : 'linearVelocity';
      const cap = param(row, d, angular ? 'maxMotorTorque' : 'maxMotorForce')?.[0];
      if (value === undefined && cap === undefined) return;
      if (value === undefined || cap === undefined)
        throw new TypeError(label + ' and its effort cap are both required');
      const velocity =
        angular && world.dims === 2
          ? [0, 0, readValue(label, value, { components: 1, rule: 'finite' })[0]!]
          : readWorldVector(world, label, value);
      return { velocity, cap };
    };
    const linearDrive = command(false),
      angularDrive = command(true);
    if (!linearDrive && !angularDrive)
      throw new TypeError('motor requires linearVelocity or angularVelocity');
    return { ...(linearDrive ? { linearDrive } : {}), ...(angularDrive ? { angularDrive } : {}) };
  }
  const cap = row.drive === 'linear' ? d.maxMotorForce : d.maxMotorTorque;
  if (
    d.motorTarget !== undefined ||
    d.motorStiffness !== undefined ||
    d.motorDamping !== undefined
  ) {
    if (d.motorSpeed !== undefined) throw new TypeError('choose one motor mode');
    return servo(
      row,
      d.motorTarget!,
      d.motorStiffness!,
      d.motorDamping === undefined ? 0 : d.motorDamping,
      cap!
    );
  }
  return motor(row, d.motorSpeed, cap);
}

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
 */
export function addJoint(world: World, descriptor: JointDescriptor): JointHandle {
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
  const axisInput = row.params.axis
    ? readWorldVector(world, row.name + '.axis', descriptor.axis!)
    : row.angular === 'hinge'
      ? [0, 0, 1]
      : undefined;
  const axis = axisInput && unit(axisInput);
  if (axisInput !== undefined && axis === undefined) {
    throw new RangeError(`${row.name}.axis must not be the zero vector`);
  }
  let axle: number[] | undefined;
  if (row.drive === 'wheel') {
    if (world.dims === 2) {
      if (descriptor.axle !== undefined || descriptor.steeringAngle !== undefined)
        throw new TypeError('axle and steeringAngle require a 3D wheel');
    } else {
      axle = unit(readWorldVector(world, 'axle', descriptor.axle!));
      if (!axle || Math.abs(dot(axis!, axle)) > 1e-9)
        throw new RangeError('axle must be nonzero and perpendicular to axis');
    }
  }
  const poseA = bodyPose(world, bodyA);
  const poseB = bodyPose(world, bodyB);
  const reference = quaternionMultiply(quaternionConjugate(poseA.rotation), [...poseB.rotation]);
  const record: JointRecord = {
    type: row.name as JointRecord['type'],
    bodyA,
    bodyB,
    localAnchorA: triple(pointToLocal(poseA, anchorA)),
    localAnchorB: triple(pointToLocal(poseB, anchorB)),
    localAxisA: axis ? triple(directionToLocal(poseA, axis)) : [0, 0, 0],
    localAxisB: axis ? triple(directionToLocal(poseB, axis)) : [0, 0, 0],
    reference: [reference[0]!, reference[1]!, reference[2]!, reference[3]!],
    collideConnected,
    stiffness: param(row, descriptor, 'stiffness')?.[0] ?? 0,
    damping: param(row, descriptor, 'damping')?.[0] ?? 0,
    restLength:
      param(row, descriptor, row.linear === 'rope' ? 'maxLength' : 'restLength')?.[0] ??
      (row.drive === 'wheel' ? dot(axis!, sub(anchorB, anchorA)) : length(sub(anchorB, anchorA))),
    ...breaking(descriptor),
    ...stops(row, descriptor.limits),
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
          },
        }
      : {}),
  };
  const handle = world.joints.next++ as JointHandle;
  world.joints.byHandle.set(handle, record);
  wakeSlot(world, requireSlot(world.bodies, bodyA));
  wakeSlot(world, requireSlot(world.bodies, bodyB));
  return handle;
}

/** Removes a joint and wakes its bodies. */
export function removeJoint(world: World, handle: JointHandle): void {
  const record = world.joints.byHandle.get(handle);
  if (record === undefined)
    throw new RangeError(`joint handle ${handle} is not live in this world`);
  world.joints.byHandle.delete(handle);
  for (const body of [record.bodyA, record.bodyB]) {
    const slot = requireSlot(world.bodies, body);
    wakeSlot(world, slot);
  }
}

/** The stored joint, or `undefined` for a handle that is not live. */
export function getJoint(world: World, handle: JointHandle): JointRecord | undefined {
  return world.joints.byHandle.get(handle);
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

function replaceJoint(world: World, handle: JointHandle, joint: JointRecord) {
  world.joints.byHandle.set(handle, joint);
  wakeSlot(world, requireSlot(world.bodies, joint.bodyA));
  wakeSlot(world, requireSlot(world.bodies, joint.bodyB));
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
    ...servo(driveRow(joint), target, stiffness, damping, maxEffort),
  });
}

/** Steer a 3D wheel around its suspension axis, in radians. */
export function setWheelSteering(world: World, handle: JointHandle, steeringAngle: number): void {
  const joint = liveJoint(world, handle);
  if (!joint.axle) throw new RangeError('steering requires a 3D wheel');
  readValue('steeringAngle', steeringAngle, { components: 1, scalar: true, rule: 'finite' });
  replaceJoint(world, handle, { ...joint, axle: { ...joint.axle, steeringAngle } });
}

/** Change travel or angular bounds, or omit the limits to remove both stops. */
export function setJointLimits(world: World, handle: JointHandle, limits?: NumericInput): void {
  const joint = liveJoint(world, handle);
  const { limits: _old, ...rest } = joint;
  replaceJoint(world, handle, { ...rest, ...stops(driveRow(joint), limits) });
}

/** Last step's mean force (N) and pure couple (N m) on B at its anchor, world frame. */
export function getJointReaction(
  world: World,
  handle: JointHandle
): { force: number[]; torque: number[] } {
  const { reaction } = liveJoint(world, handle);
  const force = reaction?.force ?? [0, 0, 0];
  const torque = reaction?.torque ?? [0, 0, 0];
  return world.dims === 2
    ? { force: force.slice(0, 2), torque: [torque[2]!] }
    : { force: [...force], torque: [...torque] };
}

/** Removes every joint attached to `body` (used by `removeBody`). */
export function removeBodyJoints(world: World, body: BodyHandle): void {
  for (const [handle, joint] of world.joints.byHandle) {
    if (joint.bodyA === body || joint.bodyB === body) world.joints.byHandle.delete(handle);
  }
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
