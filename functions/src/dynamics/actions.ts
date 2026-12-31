import {
  BODY_FIELDS,
  type BodyHandle,
  type NumericInput,
  type World,
} from '@danielsimonjr/physjs-core';
import {
  bodyPose,
  directionToLocal,
  directionToWorld,
  pointToWorld,
  pointToLocal,
} from '../collision/pose';
import { add, sub, scale, cross, length } from '../collision/vector';
import { readWorldValue, readWorldVector } from '../world/planar';
import { constrainVelocity } from '../world/mobility';
import { getBodyType } from '../world/bodies';
import { packHandle, requireSlot } from '../world/handles';
import { worldInverseInertia } from './sample';
import { applyForce, applyTorque } from './loads';
import { wakeSlot } from './sleep';
import { raycast } from '../collision/queries';

/** Transform a point from body coordinates to world coordinates. */
export function worldPoint(world: World, body: BodyHandle, local: NumericInput): number[] {
  return pointToWorld(bodyPose(world, body), readWorldVector(world, 'local', local)).slice(
    0,
    world.dims
  );
}
/** Transform a world point into the frame of a body. */
export function localPoint(world: World, body: BodyHandle, point: NumericInput): number[] {
  return pointToLocal(bodyPose(world, body), readWorldVector(world, 'point', point)).slice(
    0,
    world.dims
  );
}
/** Transform a direction vector from body coordinates to world coordinates (rotation only). */
export function worldVector(world: World, body: BodyHandle, local: NumericInput): number[] {
  return directionToWorld(bodyPose(world, body), readWorldVector(world, 'local', local)).slice(
    0,
    world.dims
  );
}
/** Transform a world direction vector into the frame of a body (inverse rotation only). */
export function localVector(world: World, body: BodyHandle, vector: NumericInput): number[] {
  return directionToLocal(bodyPose(world, body), readWorldVector(world, 'vector', vector)).slice(
    0,
    world.dims
  );
}

/** Linear velocity of a material point in world space, v + ω × r. */
export function velocityAtPoint(world: World, body: BodyHandle, point: NumericInput): number[] {
  const slot = requireSlot(world.bodies, body);
  const { linearVelocity: v, angularVelocity: w } = world.bodies.fields;
  const r = sub(readWorldVector(world, 'point', point), bodyPose(world, body).position);
  const vec = (a: Float64Array) => Array.from(a.subarray(3 * slot, 3 * slot + 3));
  return add(vec(v), cross(vec(w), r)).slice(0, world.dims);
}

/** Linear velocity in world space of a material point given in body-local coordinates, v + ω × (R · local). */
export function velocityAtLocalPoint(
  world: World,
  body: BodyHandle,
  local: NumericInput
): number[] {
  const slot = requireSlot(world.bodies, body);
  const { linearVelocity: v, angularVelocity: w } = world.bodies.fields;
  const r = directionToWorld(bodyPose(world, body), readWorldVector(world, 'local', local));
  const vec = (a: Float64Array) => Array.from(a.subarray(3 * slot, 3 * slot + 3));
  return add(vec(v), cross(vec(w), r)).slice(0, world.dims);
}

/** Apply force at a point and include its moment about the body. */
export function applyForceAtPoint(
  world: World,
  body: BodyHandle,
  force: NumericInput,
  point: NumericInput
): void {
  const f = readWorldVector(world, 'force', force);
  const r = sub(readWorldVector(world, 'point', point), bodyPose(world, body).position);
  const torque = cross(r, f);
  if (!torque.every(Number.isFinite)) throw new RangeError('torque overflow');
  applyForce(world, body, force);
  applyTorque(world, body, world.dims === 2 ? torque.slice(2) : torque);
}

function impulse(world: World, body: BodyHandle, linear: number[], angular: number[]) {
  if (getBodyType(world, body) !== 'dynamic') return;
  const slot = requireSlot(world.bodies, body);
  const {
    inverseMass,
    linearVelocity: v,
    angularVelocity: w,
    inverseInertia,
  } = world.bodies.fields;
  const i = 3 * slot;
  const vec = (a: Float64Array) => Array.from(a.subarray(i, i + 3));
  const dv = scale(linear, inverseMass[slot]!);
  const dw = worldInverseInertia(
    bodyPose(world, body).rotation,
    vec(inverseInertia),
    angular,
    world.locks?.get(body)?.rotation
  );
  const velocity = add(vec(v), dv),
    spin = add(vec(w), dw);
  if (![...velocity, ...spin].every(Number.isFinite)) throw new RangeError('impulse overflow');
  v.set(velocity, i);
  w.set(spin, i);
  constrainVelocity(world, body);
  wakeSlot(world, slot);
}

/** Apply an instantaneous impulse in N s at the centre of mass or a world point. */
export function applyImpulse(
  world: World,
  body: BodyHandle,
  value: NumericInput,
  point?: NumericInput
): void {
  const j = readWorldVector(world, 'impulse', value);
  const moment =
    point === undefined
      ? [0, 0, 0]
      : cross(sub(readWorldVector(world, 'point', point), bodyPose(world, body).position), j);
  impulse(world, body, j, moment);
}

/** Change angular momentum with an impulse. */
export function applyAngularImpulse(world: World, body: BodyHandle, value: NumericInput): void {
  impulse(
    world,
    body,
    [0, 0, 0],
    readWorldValue(world, 'angularImpulse', value, BODY_FIELDS.torque, 'axial')
  );
}

/** Outward centre impulses with linear attenuation, optionally occluded by solid static bodies. */
export function explode(
  world: World,
  center: NumericInput,
  radius: number,
  peakImpulse: number,
  occlusion = true
): BodyHandle[] {
  const p = readWorldVector(world, 'center', center);
  if (!(radius > 0 && Number.isFinite(radius) && Number.isFinite(peakImpulse)))
    throw new RangeError('invalid explosion parameters');
  const affected: BodyHandle[] = [];
  for (const body of bodyHandles(world)) {
    if (world.bodies.disabled?.has(body) || getBodyType(world, body) !== 'dynamic') continue;
    const r = sub(bodyPose(world, body).position, p);
    const d = length(r);
    if (d >= radius || d === 0) continue;
    if (
      occlusion &&
      raycast(world, center, r.slice(0, world.dims), d, { types: ['static'], excludeSensors: true })
    )
      continue;
    applyImpulse(world, body, scale(r, (peakImpulse * (1 - d / radius)) / d).slice(0, world.dims));
    affected.push(body);
  }
  return affected;
}
/** List the current body handles in the world. */
export function bodyHandles(world: World): BodyHandle[] {
  const { size, alive, generation } = world.bodies;
  const result: BodyHandle[] = [];
  for (let i = 0; i < size; i++) if (alive[i]) result.push(packHandle(i, generation[i]!));
  return result;
}

/** Set nonnegative drag opposing relative motion at a point, force proportional to speed squared. */
export function applyDrag(
  world: World,
  body: BodyHandle,
  point: NumericInput,
  flow: NumericInput,
  density: number,
  area: number,
  coefficient: number
): void {
  if (![density, area, coefficient].every((x) => Number.isFinite(x) && x >= 0))
    throw new RangeError('invalid drag parameters');
  const v = sub(
    readWorldVector(world, 'flow', flow),
    readWorldVector(world, 'velocity', velocityAtPoint(world, body, point))
  );
  applyForceAtPoint(
    world,
    body,
    scale(v, 0.5 * density * area * coefficient * length(v)).slice(0, world.dims),
    point
  );
}

/** Hydrostatic force on a submerged volume at its centre of buoyancy. */
export function applyBuoyancy(
  world: World,
  body: BodyHandle,
  point: NumericInput,
  density: number,
  volume: number
): void {
  if (![density, volume].every((x) => Number.isFinite(x) && x >= 0))
    throw new RangeError('invalid displaced volume or density');
  applyForceAtPoint(
    world,
    body,
    scale([...world.gravity], -density * volume).slice(0, world.dims),
    point
  );
}
