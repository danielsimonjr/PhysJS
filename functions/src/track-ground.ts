/** Driven track motion and terrain reactions measured from solved contacts. */
import type { BodyHandle, NumericInput, World } from '@danielsimonjr/physjs-core';
import { bodyPose, directionToWorld, pointToWorld } from './collision/pose';
import { add, cross, dot, length, scale, sub } from './collision/vector';
import { fields, scalar, vector } from './continuum/common';
import { velocityAtPoint } from './dynamics/actions';
import { PendingLoads } from './dynamics/pending-loads';
import type { SolvedContact } from './dynamics/solver';
import { getAngularVelocity, getLinearVelocity, getBodyType, isBodyEnabled } from './world/bodies';
import { step } from './world/step';
import { pruneUserData } from './world/user-data';
import {
  applyTrackDrive,
  getTrackDriveState,
  type TrackDrive,
  type TrackDriveInput,
  type TrackDriveState,
} from './track-drive';
import type { ArticulatedTrack } from './articulated-track';

export interface TrackGroundState {
  /** Number of positively loaded points, counting substeps. */
  readonly points: number;
  /** Integrated terrain impulse on this belt in world N s. */
  readonly impulse: readonly number[];
  /** Mean world force and moment about the chassis centre in N and N m. */
  readonly force: readonly number[];
  readonly torque: readonly number[];
  /** Sum of the positive normal impulses divided by dt, in N. */
  readonly load: number;
  /** Mean force components along chassis +Z and +X in N. */
  readonly thrust: number;
  readonly lateral: number;
  /** Normal impulse weighted slip of the shoe relative to its support.
   * Signed chassis +Z and +X components and mean tangential speed, m/s. */
  readonly slip: {
    readonly longitudinal: number;
    readonly lateral: number;
    readonly speed: number;
  };
  /** Normal impulse weighted contact location in world m. Absent in air. */
  readonly center?: readonly number[];
}

export interface TrackDriveMotion {
  readonly drive: TrackDriveState;
  readonly left: TrackGroundState;
  readonly right: TrackGroundState;
  /** Chassis velocity along its +Z and +X axes (m/s), yaw rate about +Y (rad/s). */
  readonly speed: number;
  readonly lateralSpeed: number;
  readonly yawRate: number;
}

export interface TrackDriveStep {
  /** Count terrain contacts on these fixed, moving or dynamic bodies. */
  readonly terrain: readonly BodyHandle[];
  /** Optional force at a chassis-local drawbar point. The force is supplied
   * in world axes in N. A dynamic attachment receives the opposite reaction. */
  readonly drawbar?: {
    readonly point: NumericInput;
    readonly force: NumericInput;
    readonly attachment?: BodyHandle;
  };
  /** Defaults to step. A Wasm stepper accepts the same world and contact hooks. */
  readonly advance?: typeof step;
}

function belt(t: ArticulatedTrack) {
  return new Set([...t.shoes, ...(t.doublePin?.connectors ?? []), ...(t.band?.segments ?? [])]);
}

function terrainSet(w: World, d: TrackDrive, bodies: readonly BodyHandle[]) {
  if (!Array.isArray(bodies)) throw new TypeError('expected a list of terrain bodies');
  const own = new Set([d.chassis, d.carrier, d.conical?.body]);
  const left = belt(d.left),
    right = belt(d.right);
  for (const t of [d.left, d.right]) {
    own.add(t.sprocket.body);
    own.add(t.idler.body);
    own.add(t.idlerCarrier?.body);
    own.add(t.distanceIdler?.body);
    for (const h of [...t.roadWheels, ...(t.bogies ?? []), ...(t.arms ?? [])]) own.add(h.body);
  }
  const terrain = new Set<BodyHandle>();
  for (const h of bodies) {
    if (!isBodyEnabled(w, h) || own.has(h) || left.has(h) || right.has(h) || terrain.has(h))
      throw new RangeError('expected distinct enabled terrain outside the drive');
    terrain.add(h);
  }
  return { left, right, terrain };
}

/** Measure one drive from the postSolve records of an ordinary world step.
 * Call once per drive after advancing a world which contains multiple vehicles. */
export function measureTrackDrive(
  w: World,
  d: TrackDrive,
  terrain: readonly BodyHandle[],
  contacts: readonly SolvedContact[],
  dt: number
): TrackDriveMotion {
  scalar('track step duration', dt);
  const sets = terrainSet(w, d, terrain);
  const pose = bodyPose(w, d.chassis);
  const forward = directionToWorld(pose, [0, 0, 1]),
    right = directionToWorld(pose, [1, 0, 0]),
    up = directionToWorld(pose, [0, 1, 0]);
  const v = getLinearVelocity(w, d.chassis);
  function sample(shoes: Set<BodyHandle>): TrackGroundState {
    let impulse = [0, 0, 0],
      moment = [0, 0, 0],
      location = [0, 0, 0],
      slip = [0, 0, 0];
    let weight = 0,
      points = 0,
      speed = 0;
    for (const r of contacts) {
      const { bodyA, bodyB, normal } = r.contact;
      const sign =
        sets.terrain.has(bodyA) && shoes.has(bodyB)
          ? 1
          : sets.terrain.has(bodyB) && shoes.has(bodyA)
            ? -1
            : 0;
      if (!sign) continue;
      const j = scale(r.impulse, sign);
      impulse = add(impulse, j);
      const a = r.pointA ?? r.position,
        b = r.pointB ?? r.position;
      const shoe = sign === 1 ? b : a;
      moment = add(moment, cross(sub(shoe, pose.position), j));
      if (r.angularImpulse) moment = add(moment, scale(r.angularImpulse, sign));
      const n = r.normalImpulse;
      if (!(n > 0)) continue;
      const relative = scale(sub(velocityAtPoint(w, bodyB, b), velocityAtPoint(w, bodyA, a)), sign);
      const tangent = sub(relative, scale(normal, dot(relative, normal)));
      slip = add(slip, scale(tangent, n));
      speed += n * length(tangent);
      weight += n;
      location = add(location, scale(shoe, n));
      points++;
    }
    const force = scale(impulse, 1 / dt),
      mean = weight > 0 ? 1 / weight : 0;
    return {
      points,
      impulse,
      force,
      torque: scale(moment, 1 / dt),
      load: weight / dt,
      thrust: dot(force, forward),
      lateral: dot(force, right),
      slip: {
        longitudinal: dot(slip, forward) * mean,
        lateral: dot(slip, right) * mean,
        speed: speed * mean,
      },
      ...(weight > 0 && { center: scale(location, mean) }),
    };
  }
  return {
    drive: getTrackDriveState(w, d),
    left: sample(sets.left),
    right: sample(sets.right),
    speed: dot(v, forward),
    lateralSpeed: dot(v, right),
    yawRate: dot(getAngularVelocity(w, d.chassis), up),
  };
}

/** Queue torque, modulate brakes, load the drawbar and advance the whole world once.
 * Commit the trial only after all contact telemetry has been collected. */
export function stepTrackDrive(
  w: World,
  d: TrackDrive,
  input: TrackDriveInput,
  dt: number,
  options: TrackDriveStep
): TrackDriveMotion {
  scalar('track step duration', dt);
  fields('track drive step', options, ['terrain', 'drawbar', 'advance']);
  const { terrain, drawbar, advance = step } = options;
  if (typeof advance !== 'function') throw new TypeError('expected a track stepper');
  terrainSet(w, d, terrain);
  const trial = structuredClone(w);
  if (drawbar !== undefined) {
    fields('drawbar', drawbar, ['force', 'point', 'attachment']);
    const point = pointToWorld(bodyPose(trial, d.chassis), vector('drawbar point', drawbar.point));
    const force = vector('drawbar force', drawbar.force);
    const loads = new PendingLoads(trial);
    if (getBodyType(trial, d.chassis) !== 'dynamic')
      throw new RangeError('drawbar requires a dynamic chassis');
    if (drawbar.attachment === undefined) loads.atPoint(d.chassis, force, point);
    else {
      if (drawbar.attachment === d.chassis || !isBodyEnabled(trial, drawbar.attachment))
        throw new RangeError('invalid drawbar attachment');
      loads.contact(d.chassis, drawbar.attachment, force, point);
    }
    loads.commit();
  }
  applyTrackDrive(trial, d, input);
  const contacts: SolvedContact[] = [];
  advance(trial, dt, { postSolve: (r) => contacts.push(r) });
  const state = measureTrackDrive(trial, d, terrain, contacts, dt);
  delete w.targets;
  Object.assign(w, trial);
  pruneUserData(w);
  return state;
}
