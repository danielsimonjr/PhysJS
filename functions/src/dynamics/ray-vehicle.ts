/** Impulse-based suspension rays for arbitrary wheel layouts. */
import type { BodyHandle, NumericInput, RayHit, World } from '@danielsimonjr/physjs-core';
import { quaternionFromAxisAngle, quaternionRotate } from '@danielsimonjr/mathts-functions';
import { writeColumn } from '../world/storage';
import { requireSlot } from '../world/handles';
import { constrainVelocity } from '../world/mobility';
import { wakeBody } from './sleep';
import { rayOnPose } from '../collision/local-ray';
import { colliderPose, pointToWorld, directionToWorld } from '../collision/pose';
import { raycast, type QueryFilter } from '../collision/queries';
import {
  add,
  AXES,
  cross,
  dot,
  length,
  neg,
  scale,
  sub,
  unit,
  type Vec,
} from '../collision/vector';
import { fields, scalar, vector } from '../continuum/common';
import {
  getBodyType,
  getLinearVelocity,
  getAngularVelocity,
  getPosition,
  setLinearVelocity,
  setAngularVelocity,
} from '../world/bodies';
import { originPose } from '../world/mass-frame';
import { velocityAtPoint } from './actions';
import { getBodyMassProperties, type BodyMassProperties } from './mass-properties';
import { requireEnabledChassis } from './pending-loads';

export interface RayVehicleWheelOptions {
  /** Suspension top in the authored chassis frame, in metres. */
  readonly anchor: NumericInput;
  readonly direction: NumericInput;
  readonly axle: NumericInput;
  readonly restLength: number;
  readonly radius: number;
  readonly maxTravel?: number;
  /** Spring and damper coefficients per unit chassis mass. */
  readonly stiffness?: number;
  readonly compression?: number;
  readonly relaxation?: number;
  readonly maxForce?: number;
  readonly frictionSlip?: number;
  readonly sideStiffness?: number;
  /** Steering angle in radians about the negative suspension direction. */
  readonly steering?: number;
  readonly engineForce?: number;
  /** Brake impulse limit per update, in N s. */
  readonly brake?: number;
}

type Axis = 0 | 1 | 2;
export interface RayVehicleOptions {
  /** Rapier 3D interior ray normals and chassis waking. Defaults to PhysJS. */
  readonly controllerConvention?: 'physjs' | 'rapier';
  readonly upAxis?: Axis;
  readonly forwardAxis?: Axis;
  readonly wheels?: readonly RayVehicleWheelOptions[];
}

const defaults = {
  maxTravel: 5,
  stiffness: 5.88,
  compression: 0.83,
  relaxation: 0.88,
  maxForce: 6000,
  frictionSlip: 10.5,
  sideStiffness: 1,
  steering: 0,
  engineForce: 0,
  brake: 0,
};
// Preserve the last bit of already normalized axes on edits and checkpoint replay.
function axis(name: string, values: NumericInput) {
  const v = vector(name, values);
  const norm = Math.hypot(...v);
  if (!Number.isFinite(norm) || norm < 1e-12) throw new RangeError('invalid wheel axes');
  return Math.abs(1 - norm) <= 4 * Number.EPSILON ? v : scale(v, 1 / norm);
}
function wheelOptions(raw: RayVehicleWheelOptions) {
  fields('ray wheel', raw, [
    'anchor',
    'direction',
    'axle',
    'restLength',
    'radius',
    ...Object.keys(defaults),
  ]);
  const anchor = vector('wheel anchor', raw.anchor);
  const direction = axis('suspension direction', raw.direction);
  const axle = axis('wheel axle', raw.axle);
  if (length(cross(direction, axle)) <= 1e-9) throw new RangeError('invalid wheel axes');
  const restLength = scalar('rest length', raw.restLength, 'nonNegative');
  const radius = scalar('radius', raw.radius);
  const coefficients = { ...defaults };
  for (const key of Object.keys(defaults) as (keyof typeof defaults)[]) {
    if (raw[key] !== undefined)
      coefficients[key] = scalar(
        'wheel ' + key,
        raw[key],
        key === 'engineForce' || key === 'steering' ? 'finite' : 'nonNegative'
      );
  }
  return { anchor, direction, axle, restLength, radius, ...coefficients };
}
export interface RayVehicleWheel {
  options: ReturnType<typeof wheelOptions>;
  /** Accumulated rolling angle, radians. */
  rotation: number;
  /** Rotation to carry into the next airborne frame. */
  deltaRotation: number;
}
export interface RayVehicleState {
  controllerConvention?: 'physjs' | 'rapier';
  upAxis: Axis;
  forwardAxis: Axis;
  /** Signed magnitude of the pre-update chassis velocity. */
  speed: number;
  wheels: RayVehicleWheel[];
}
export interface RayVehicle extends RayVehicleState {
  readonly chassis: BodyHandle;
}
export interface RayVehicleContact {
  readonly hardPoint: number[];
  /** Ray end and opposite ray direction on a miss. */
  readonly point: readonly number[];
  readonly normal: readonly number[];
  readonly hit?: RayHit;
  readonly length: number;
  /** Uncapped spring and damper load, N. */
  readonly suspensionForce: number;
  readonly normalImpulse: number;
  readonly forwardImpulse: number;
  readonly sideImpulse: number;
  readonly rotation: number;
}

function axes(
  upAxis: Axis,
  forwardAxis: Axis,
  controllerConvention?: RayVehicleOptions['controllerConvention']
) {
  if (
    controllerConvention !== undefined &&
    controllerConvention !== 'physjs' &&
    controllerConvention !== 'rapier'
  )
    throw new RangeError('invalid ray vehicle convention');
  if (![0, 1, 2].includes(upAxis) || ![0, 1, 2].includes(forwardAxis) || upAxis === forwardAxis)
    throw new RangeError('expected distinct vehicle axes');
  return { upAxis, forwardAxis, ...(controllerConvention && { controllerConvention }) };
}
function requireChassis(world: World, chassis: BodyHandle) {
  if (world.dims !== 3 || getBodyType(world, chassis) !== 'dynamic')
    throw new RangeError('expected a dynamic 3D chassis');
}
/** Create an impulse controller on an existing dynamic 3D body. */
export function createRayVehicle(
  world: World,
  chassis: BodyHandle,
  options: RayVehicleOptions = {}
): RayVehicle {
  requireChassis(world, chassis);
  fields('ray vehicle', options, ['upAxis', 'forwardAxis', 'wheels', 'controllerConvention']);
  const { upAxis = 1, forwardAxis = 0, wheels = [] } = options;
  if (!Array.isArray(wheels)) throw new TypeError('expected ray wheels');
  const car: RayVehicle = {
    chassis,
    ...axes(upAxis, forwardAxis, options.controllerConvention),
    speed: 0,
    wheels: [],
  };
  for (const wheel of wheels) addRayVehicleWheel(car, wheel);
  return car;
}
/** Append a wheel at zero rotation and return its index. */
export function addRayVehicleWheel(car: RayVehicle, options: RayVehicleWheelOptions) {
  const wheel = { options: wheelOptions(options), rotation: 0, deltaRotation: 0 };
  return car.wheels.push(wheel) - 1;
}
/** Replace the supplied settings and preserve the rolling angle. */
export function setRayVehicleWheel(
  car: RayVehicle,
  index: number,
  changes: Partial<RayVehicleWheelOptions>
) {
  const wheel = car.wheels[index];
  if (!Number.isInteger(index) || !wheel) throw new RangeError('unknown vehicle wheel');
  wheel.options = wheelOptions({ ...wheel.options, ...changes });
}
/** Copy settings and rolling history without the chassis handle. */
export function getRayVehicleState(car: RayVehicleState): RayVehicleState {
  const { speed, upAxis, forwardAxis, wheels } = car;
  if (!Array.isArray(wheels)) throw new TypeError('expected ray wheels');
  return {
    ...axes(upAxis, forwardAxis, car.controllerConvention),
    speed: scalar('vehicle speed', speed, 'finite'),
    wheels: Array.from(wheels, (w) => ({
      options: wheelOptions(w.options),
      rotation: scalar('wheel rotation', w.rotation, 'finite'),
      deltaRotation: scalar('rolling increment', w.deltaRotation, 'finite'),
    })),
  };
}
/** Restore a controller state on the existing chassis. */
export function setRayVehicleState(car: RayVehicle, state: RayVehicleState) {
  const next = getRayVehicleState(state);
  if (next.controllerConvention === undefined) delete car.controllerConvention;
  Object.assign(car, next);
}

function product(matrix: number[][], v: Vec) {
  return matrix.map((row) => dot(row, v));
}
/** Longitudinal braking uses directional effective mass. The bilateral side
 * row uses the squared angular response of the Rapier controller. */
function response(m: BodyMassProperties, arm: Vec, direction: Vec, lateral: boolean) {
  const moment = cross(arm, direction);
  const spin = product(m.effectiveWorldInverseInertia, moment);
  // Rapier computes a tire demand with the scalar inverse mass even on
  // partially constrained bodies. Apply the axis locks to the resulting
  // velocity change below, keeping the rotational term projected here.
  return m.inverseMass + dot(lateral ? spin : moment, spin);
}

/** Apply wheel impulses to the chassis before stepping the world. */
export function updateRayVehicle(
  world: World,
  car: RayVehicle,
  dt: number,
  filter: Omit<QueryFilter, 'excludeBody'> = {}
): RayVehicleContact[] {
  const { chassis } = car;
  scalar('vehicle step', dt);
  requireChassis(world, chassis);
  requireEnabledChassis(world, chassis);
  const state = getRayVehicleState(car);
  const rapier = state.controllerConvention === 'rapier';
  const pose = originPose(world, chassis);
  const center = getPosition(world, chassis);
  const up = directionToWorld(pose, AXES[state.upAxis]!);
  const heading = directionToWorld(pose, AXES[state.forwardAxis]!);
  const mass = getBodyMassProperties(world, chassis);
  const v = getLinearVelocity(world, chassis),
    w = getAngularVelocity(world, chassis);
  state.speed = length(v) * (dot(heading, v) < 0 ? -1 : 1);
  // Stage every change until all queries, impulses and wheel angles are finite.
  const velocity = (arm: Vec) => add(v, cross(w, arm));
  let active = false;
  function apply(impulse: Vec, arm: Vec) {
    if (!impulse.some(Boolean)) return;
    const dw = product(mass.effectiveWorldInverseInertia, cross(arm, impulse));
    for (let j = 0; j < 3; j++) {
      v[j] = v[j]! + mass.effectiveInverseMass[j]! * impulse[j]!;
      w[j] = w[j]! + dw[j]!;
    }
    active = true;
  }
  const rays = state.wheels.map(({ options: o }) => {
    const hardPoint = pointToWorld(pose, o.anchor);
    const down = directionToWorld(pose, o.direction);
    const travel = o.radius + o.restLength;
    let hit = raycast(world, hardPoint, down, travel, {
      ...filter,
      excludeBody: chassis,
      ...(rapier && { rayConvention: 'rapier' }),
    });
    // Recover the back of the struck shape without consulting other colliders
    // or invoking the user's predicate a second time. The hit stays at t = 0.
    if (rapier && hit?.distance === 0) {
      const collider = world.colliders.byHandle.get(hit.collider)!;
      const back = rayOnPose(
        collider.shape,
        colliderPose(world, collider),
        add(hardPoint, scale(down, travel)),
        neg(down),
        travel,
        { solid: false }
      );
      const n = back ? neg(back.hit.normal) : length(hit.normal) > 1e-8 ? hit.normal : neg(down);
      hit = { ...hit, normal: [n[0]!, n[1]!, n[2]!] };
    }
    const point = hit?.point ?? add(hardPoint, scale(down, travel));
    const normal = hit && length(hit.normal) > 1e-8 ? hit.normal : neg(down);
    const arm = sub(point, center);
    const axle = quaternionRotate(
      quaternionFromAxisAngle(neg(down), o.steering),
      directionToWorld(pose, o.axle)
    );
    const side = unit(sub(axle, scale(normal, dot(normal, axle))), 1e-9);
    const forward = side ? cross(normal, side) : [0, 0, 0];
    const depth = hit ? Math.min(o.maxTravel, Math.max(-o.maxTravel, travel - hit.distance)) : 0;
    const cosine = -dot(normal, down);
    const factor = cosine > 0.1 ? 1 / cosine : 10;
    const rate = cosine > 0.1 ? dot(normal, velocity(arm)) * factor : 0;
    const damping = rate < 0 ? o.compression : o.relaxation;
    const suspensionForce = hit
      ? Math.max(0, mass.mass * (o.stiffness * depth * factor - damping * rate))
      : 0;
    const normalImpulse = Math.min(o.maxForce, suspensionForce) * dt;
    return {
      o,
      arm,
      side,
      forward,
      hardPoint,
      hit,
      normal,
      point,
      length: o.restLength - depth,
      suspensionForce,
      normalImpulse,
      forwardImpulse: 0,
      sideImpulse: 0,
    };
  });
  for (const r of rays) apply(scale(r.normal, r.normalImpulse), r.arm);
  const count = rays.filter((r) => r.hit).length;
  for (const r of rays) {
    if (!r.hit || !r.side) continue;
    const { o, arm, side, forward, hit, point } = r;
    const ground = getBodyMassProperties(world, hit.body);
    const lever = sub(point, getPosition(world, hit.body));
    const relative = sub(velocity(arm), velocityAtPoint(world, hit.body, point));
    const inverse = (d: Vec, lateral: boolean) =>
      response(mass, arm, d, lateral) + response(ground, lever, d, lateral);
    const lateral = inverse(side, true);
    let jx = lateral > 0 ? (-0.2 * o.sideStiffness * dot(relative, side)) / lateral : 0;
    let jz = o.engineForce * dt;
    if (!o.engineForce && o.brake) {
      const longitudinal = inverse(forward, false);
      if (longitudinal > 0)
        jz = Math.max(
          -o.brake,
          Math.min(o.brake, -dot(relative, forward) / (longitudinal * count))
        );
    }
    const budget = r.suspensionForce * dt * o.frictionSlip;
    const demand = Math.hypot(0.5 * jz, jx);
    if (demand > budget) {
      jx *= budget / demand;
      jz *= budget / demand;
    }
    r.forwardImpulse = jz;
    r.sideImpulse = jx;
  }
  for (const r of rays) {
    apply(scale(r.forward, r.forwardImpulse), r.arm);
    if (r.side) apply(scale(r.side, r.sideImpulse), sub(r.arm, scale(up, 0.9 * dot(up, r.arm))));
  }
  const contacts = rays.map((r, i) => {
    const wheel = state.wheels[i]!;
    const {
      hit,
      point,
      normal,
      hardPoint,
      length,
      suspensionForce,
      normalImpulse,
      forwardImpulse,
      sideImpulse,
    } = r;
    const delta = hit
      ? (dot(velocity(sub(hardPoint, center)), r.forward) * dt) / r.o.radius
      : wheel.deltaRotation;
    wheel.rotation += delta;
    wheel.deltaRotation = 0.99 * delta;
    if (
      ![
        ...point,
        ...normal,
        ...hardPoint,
        length,
        suspensionForce,
        normalImpulse,
        forwardImpulse,
        sideImpulse,
        wheel.rotation,
      ].every(Number.isFinite)
    )
      throw new RangeError('wheel response overflow');
    return {
      hardPoint,
      point,
      normal,
      ...(hit && { hit }),
      length,
      suspensionForce,
      normalImpulse,
      forwardImpulse,
      sideImpulse,
      rotation: wheel.rotation,
    };
  });
  if (![state.speed, ...v, ...w].every(Number.isFinite))
    throw new RangeError('vehicle velocity overflow');
  if (rapier) {
    // Suspension and friction change stored velocity even on an inactive
    // chassis. Only positive drive requests an explicit wake in this mode.
    if (active) {
      const slot = requireSlot(world.bodies, chassis);
      writeColumn(world.bodies, 'linearVelocity', slot, v);
      writeColumn(world.bodies, 'angularVelocity', slot, w);
      constrainVelocity(world, chassis);
    }
    if (state.wheels.some((wheel) => wheel.options.engineForce > 0)) wakeBody(world, chassis);
  } else if (active) {
    setLinearVelocity(world, chassis, v);
    setAngularVelocity(world, chassis, w);
  }
  car.speed = state.speed;
  state.wheels.forEach((wheel, i) => {
    car.wheels[i]!.rotation = wheel.rotation;
    car.wheels[i]!.deltaRotation = wheel.deltaRotation;
  });
  return contacts;
}
