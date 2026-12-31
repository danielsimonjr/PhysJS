import { COLLISION_DEFAULTS } from '@danielsimonjr/physjs-core';
import type {
  World,
  ShapeDescriptor,
  NumericInput,
  BodyHandle,
  RayHit,
} from '@danielsimonjr/physjs-core';
import { readWorldVector } from '../world/planar';
import {
  shapeCast,
  characterContacts,
  characterContactPatches,
  raycast,
  type CastOptions,
  type ShapeHit,
  type ShapeCastHit,
} from '../collision/queries';
import { add, dot, sub, scale, unit, length, cross } from '../collision/vector';
import { applyImpulse, velocityAtPoint } from './actions';
import { PendingLoads, requireEnabledChassis } from './pending-loads';
import { bodyPose, directionToWorld, pointToWorld } from '../collision/pose';
import { getKinematicMotion } from '../world/targets';
import { getBodyType, getMass } from '../world/bodies';
import { requireSlot, activeCollider } from '../world/handles';
import { worldInverseInertia } from './sample';

/** Step climbing controls for a character. */
export interface CharacterAutostep {
  /** Maximum rise and minimum unobstructed tread depth, in metres. */
  readonly maxHeight: number;
  readonly minWidth: number;
  /** Permit a movable obstacle to serve as a stair. Defaults to false. */
  readonly includeDynamicBodies?: boolean;
}

/** Settings for character motion and obstacle handling. */
export interface CharacterOptions extends Omit<CastOptions, 'pivot' | 'angularDisplacement'> {
  readonly autostep?: CharacterAutostep;
  /** Seconds of kinematic point velocity to transfer after a blocking hit. Default zero. */
  readonly platformDt?: number;
  /** Carry a standing or horizontally moving character on a supporting kinematic platform when `platformDt > 0`. Default false (preserves Rapier 0.21 blocking-hit-only behavior). */
  readonly carryStanding?: boolean;
  /** Extra distance beyond skin used for support, without snapping the character. Default zero. */
  readonly groundPrediction?: number;
  /** Total correction budget in metres for a stationary overlapping character. Default zero. */
  readonly maxRecovery?: number;
  readonly maxSlides?: number;
  /** Steepest walkable slope from horizontal, radians. */
  readonly maxSlope?: number;
  /** Minimum slope in radians where a downward input induces sliding. Default zero. */
  readonly minSlideSlope?: number;
  /** Separate the next slide from the surface by this many metres. Defaults to zero. */
  readonly normalNudge?: number;
  /** Continue sliding after contact. False stops at the first blocking hit. */
  readonly slide?: boolean;
  /** Maximum downward search distance after moving. */
  readonly snapToGround?: number;
  readonly up?: NumericInput;
}

/** Result of a character movement query. */
export interface CharacterMove {
  readonly position: number[];
  readonly translation: number[];
  readonly grounded: boolean;
  readonly hits: ShapeHit[];
}

/** Contact detected during character motion. */
export interface CharacterHit extends ShapeCastHit {
  /** Displacement of this segment up to impact. */
  readonly applied: number[];
  /** Displacement left on this segment, before projection. */
  readonly remaining: number[];
}

/** Proposed character displacement before the move commits. */
export interface CharacterProposal extends CharacterMove {
  /** An upward-facing surface supports the character, even if too steep to climb. */
  readonly supported: boolean;
  readonly hits: CharacterHit[];
}

/** Sweep and slide a convex character. Returns a proposal without mutating the world. */
export function moveCharacter(
  world: World,
  shape: ShapeDescriptor,
  position: NumericInput,
  displacement: NumericInput,
  options: CharacterOptions = {}
): CharacterProposal {
  return proposeCharacter(world, shape, position, displacement, options);
}

function proposeCharacter(
  world: World,
  shape: ShapeDescriptor,
  position: NumericInput,
  displacement: NumericInput,
  options: CharacterOptions,
  onHit?: (at: number[], normal: readonly number[], remaining: number[]) => void
): CharacterProposal {
  const start = readWorldVector(world, 'position', position);
  let delta = readWorldVector(world, 'displacement', displacement);
  const up = options.up ? unit(readWorldVector(world, 'up', options.up)) : [0, 1, 0];
  const stairs = options.autostep;
  if (
    stairs &&
    (![stairs.maxHeight, stairs.minWidth].every((x) => x > 0 && Number.isFinite(x)) ||
      (stairs.includeDynamicBodies !== undefined &&
        typeof stairs.includeDynamicBodies !== 'boolean'))
  )
    throw new RangeError('invalid autostep options');
  const limit = options.maxSlides ?? 5,
    slope = options.maxSlope ?? Math.PI / 4,
    slideSlope = options.minSlideSlope ?? 0,
    nudge = options.normalNudge ?? 0,
    snap = options.snapToGround ?? 0,
    platformDt = options.platformDt ?? 0,
    prediction = options.groundPrediction ?? 0,
    recovery = options.maxRecovery ?? 0;
  if (
    !up ||
    ![platformDt, prediction, recovery].every((x) => Number.isFinite(x) && x >= 0) ||
    !Number.isSafeInteger(limit) ||
    limit < 1 ||
    limit > 64 ||
    !(snap >= 0 && Number.isFinite(snap)) ||
    !(Number.isFinite(nudge) && nudge >= 0) ||
    !(Number.isFinite(slideSlope) && slideSlope >= 0 && slideSlope <= Math.PI / 2) ||
    (options.slide !== undefined && typeof options.slide !== 'boolean') ||
    (options.carryStanding !== undefined && typeof options.carryStanding !== 'boolean') ||
    !(Number.isFinite(slope) && slope >= 0 && slope <= Math.PI / 2)
  )
    throw new RangeError('invalid character options');
  const cast = { excludeSensors: true, ...options, skin: options.skin ?? 0.001, slide: true };
  const trim = (v: number[]) => v.slice(0, world.dims);
  const hits: CharacterHit[] = [];
  function record(hit: ShapeCastHit, travel: number[]) {
    const applied = scale(travel, hit.fraction);
    const remaining = scale(travel, 1 - hit.fraction);
    hits.push({ ...hit, applied: trim(applied), remaining: trim(remaining) });
    return { applied, remaining };
  }
  let p = start,
    grounded = false,
    supported = false;
  let supportProbe = 1e-7;
  const jumping = dot(delta, up) > 0;
  const walkable = Math.cos(slope);
  const probe = (origin: number[], direction: number[]) =>
    shapeCast(world, shape, trim(origin), trim(direction), cast);

  const supports = (gap: number) => characterContacts(world, shape, trim(p), cast, gap);
  if (recovery && length(delta) <= 1e-5) {
    // Re-query after each projection. Two close faces can oppose each other,
    // so cap the accumulated correction as well as the number of passes.
    let budget = recovery;
    for (let pass = 0; pass < 4 && budget > 0; pass++) {
      const hit = supports(0)
        .filter((s) => s.gap < -1e-5)
        .sort((a, b) => a.gap - b.gap)[0];
      if (!hit) break;
      const distance = Math.min(budget, cast.skin - hit.gap);
      p = add(p, scale(hit.normal, distance));
      budget -= distance;
    }
  }
  const carried = [0, 0, 0];
  function carry(standingOnly = false) {
    const margin = cast.skin + prediction + COLLISION_DEFAULTS.tolerance;
    const requested = delta;
    const patches = characterContactPatches(world, shape, trim(p), cast, margin);
    for (const { body, normal, contacts } of patches) {
      const type = getBodyType(world, body);
      if (type !== 'kinematic-position' && type !== 'kinematic-velocity') continue;
      if (
        standingOnly &&
        (dot(up!, normal) >= -COLLISION_DEFAULTS.tolerance ||
          dot(requested, normal) > COLLISION_DEFAULTS.tolerance)
      )
        continue;
      const active = contacts.filter((c) => c.gap <= margin);
      if (!active.length) continue;
      const travel = (point: number[]) => {
        const v =
          type === 'kinematic-position'
            ? getKinematicMotion(world, body, point).pointVelocity!
            : velocityAtPoint(world, body, point);
        return scale(world.dims === 2 ? [...v, 0] : v, platformDt);
      };
      // Projecting sequentially onto one common normal leaves the last
      // witness's normal motion. Tangential motion uses the patch centroid.
      const last = travel(active[active.length - 1]!.point);
      const normalDelta = dot(sub(last, delta), normal);
      if (!standingOnly || normalDelta < 0) delta = add(delta, scale(normal, normalDelta));
      const center =
        active.length === 1
          ? last
          : travel(
              scale(
                active.reduce((sum, c) => add(sum, c.point), Array<number>(world.dims).fill(0)),
                1 / active.length
              )
            );
      const tangent = sub(center, scale(normal, dot(center, normal)));
      for (let j = 0; j < 3; j++) {
        if (Math.abs(tangent[j]!) > Math.abs(carried[j]!)) {
          delta[j] = delta[j]! + tangent[j]! - carried[j]!;
          carried[j] = tangent[j]!;
        }
      }
    }
    if (!delta.every(Number.isFinite)) throw new RangeError('non-finite platform movement');
  }

  function climb(hit: ShapeHit, rest: number[], vertical: number[]) {
    if (
      !stairs ||
      jumping ||
      (!stairs.includeDynamicBodies && getBodyType(world, hit.body) === 'dynamic')
    )
      return;
    const across = sub(rest, scale(vertical, dot(rest, vertical)));
    const heading = unit(across, 1e-9);
    if (!heading || dot(heading, hit.normal) >= 0) return;
    const floor = probe(p, scale(vertical, -1e-6));
    if (!floor || dot(floor.normal, vertical) < walkable) return;
    // A sweep exactly tangent to the highest permitted tread must clear
    // the same numerical tolerance used to identify contact.
    const clearance = stairs.maxHeight + 4 * COLLISION_DEFAULTS.tolerance;
    const lift = scale(vertical, clearance);
    if (probe(p, lift)) return;
    // Check clearance and support at the requested tread depth, measured
    // from the obstacle's face rather than from the character's centre.
    const front = Math.max(0, dot(sub(hit.point, p), heading));
    const width = front + stairs.minWidth;
    const raised = add(p, lift);
    const test = scale(heading, width);
    if (probe(raised, test)) return;
    const landing = probe(add(raised, test), scale(lift, -1));
    if (
      !landing ||
      dot(landing.normal, vertical) < walkable ||
      (!stairs.includeDynamicBodies && getBodyType(world, landing.body) === 'dynamic')
    )
      return;
    const rise = clearance - landing.distance;
    if (rise <= 1e-8) return;
    // A broad character can bridge a narrow ledge during a downward sweep.
    // Require support under the far end of the tread as well.
    const foot = add(hit.point, scale(heading, stairs.minWidth));
    const surface = raycast(
      world,
      trim(add(foot, lift)),
      trim(scale(vertical, -1)),
      stairs.maxHeight * 2 + cast.skin,
      cast
    );
    if (
      !surface ||
      dot(surface.normal, vertical) < walkable ||
      Math.abs(dot(sub(surface.point, landing.point), vertical)) > cast.skin + 1e-6
    )
      return;
    const forward = scale(heading, Math.min(length(across), width));
    const lifted = add(p, scale(vertical, rise));
    const obstruction = probe(add(raised, forward), scale(vertical, -landing.distance));
    if (obstruction && obstruction.distance < landing.distance - 1e-8) return;
    return { position: add(lifted, forward), remaining: sub(rest, forward) };
  }
  if (platformDt && options.carryStanding && !jumping) carry(true);
  for (let i = 0; i < limit; i++) {
    const hit = probe(p, delta);
    if (!hit) {
      p = add(p, delta);
      break;
    }
    const { applied, remaining: rest } = record(hit, delta);
    p = add(p, applied);
    onHit?.(trim(p), hit.normal, rest);
    const alignment = dot(up, hit.normal);
    if (alignment >= walkable) grounded = true;
    if (alignment > COLLISION_DEFAULTS.tolerance) supported = true;
    if (options.slide === false) break;
    if (stairs && alignment >= -1e-6 && alignment < 1 - COLLISION_DEFAULTS.tolerance) {
      const stepUp = climb(hit, rest, up);
      if (stepUp) {
        p = stepUp.position;
        delta = stepUp.remaining;
        continue;
      }
    }
    delta = sub(rest, scale(hit.normal, Math.min(0, dot(rest, hit.normal))));
    // Steep faces must not turn a horizontal push into uphill motion.
    if (alignment > 0 && alignment < walkable && !jumping && dot(delta, up) > 0) {
      const horizontal = unit(sub(hit.normal, scale(up, alignment)));
      if (horizontal) delta = sub(rest, scale(horizontal, Math.min(0, dot(rest, horizontal))));
    }
    // Suppress only downhill drift caused by pushing into a gentle slope.
    // A requested downhill step and the independent cross-slope component survive.
    if (slideSlope > 0 && alignment > Math.cos(slideSlope) && dot(delta, up) < 0) {
      const downhill = unit(sub(scale(hit.normal, alignment), up), 1e-9);
      const horizontal = sub(hit.normal, scale(up, alignment));
      if (downhill && dot(rest, horizontal) <= 0)
        delta = sub(delta, scale(downhill, dot(delta, downhill)));
    }
    // Sweep the nudge with the next segment to respect nearby obstacles.
    if (nudge) {
      delta = add(delta, scale(hit.normal, nudge));
      if (alignment > COLLISION_DEFAULTS.tolerance)
        supportProbe = Math.max(supportProbe, nudge / alignment + COLLISION_DEFAULTS.tolerance);
    }
    if (platformDt) carry();
    if (length(delta) < 1e-9) break;
  }
  if (!jumping) {
    // Account for an outward nudge without increasing the requested snap.
    const down = scale(up, -Math.max(snap, supportProbe));
    const support = probe(p, down);
    // Only the face that supplied the nudge can use its extra separation.
    const hit =
      support &&
      (support.distance <= Math.max(1e-7, snap) ||
        (hits.some((h) => h.collider === support.collider) &&
          support.distance * dot(up, support.normal) <= nudge + COLLISION_DEFAULTS.tolerance))
        ? support
        : undefined;
    supported = !!hit && dot(up, hit.normal) > COLLISION_DEFAULTS.tolerance;
    grounded = !!hit && dot(up, hit.normal) >= walkable;
    if (hit && grounded && snap > 0 && hit.distance <= snap) {
      p = add(p, scale(down, hit.fraction));
      record(hit, down);
    }
  }
  if (prediction) {
    const faces = supports(cast.skin + prediction);
    supported = faces.some((s) => dot(s.normal, up) >= 1e-3);
    grounded = faces.some((s) => dot(s.normal, up) >= Math.max(walkable, 1e-3));
  }
  return { position: trim(p), translation: trim(sub(p, start)), grounded, supported, hits };
}

/** Parameters for a kinematic character that can push nearby dynamic obstacles. */
export interface CharacterPushOptions extends CharacterOptions {
  /** Mass used in the pairwise impulse, kg. */
  readonly mass: number;
  /** Duration of the attempted movement, seconds. */
  readonly dt: number;
  /** Extend the push search this many metres beyond the skin. Default 0.05. */
  readonly pushPrediction?: number;
}

/** A single impulse applied to a dynamic obstacle, in world coordinates. */
export interface CharacterPush {
  readonly body: BodyHandle;
  readonly collider: ShapeHit['collider'];
  readonly point: readonly number[];
  readonly impulse: readonly number[];
}

/**
 * Propose a kinematic move and push dynamic neighbours with the untravelled normal motion.
 * The character stays at its original pose. Obstacle velocities and wake events are committed
 * only after all casts and all sequential impulse updates have succeeded.
 */
export function moveCharacterAndPush(
  world: World,
  shape: ShapeDescriptor,
  position: NumericInput,
  displacement: NumericInput,
  options: CharacterPushOptions
) {
  const { mass, dt, pushPrediction = 0.05 } = options;
  const margin = (options.skin ?? 0.001) + pushPrediction;
  if (
    !(mass > 0 && dt > 0 && pushPrediction >= 0) ||
    ![mass, dt, margin, 1 / dt].every(Number.isFinite)
  )
    throw new RangeError('invalid character push parameters');
  if (
    options.trajectory !== undefined ||
    options.endRotation !== undefined ||
    options.tangents !== undefined
  )
    throw new TypeError('character pushes require a translation');
  const filter = { ...options, excludeSensors: true };
  const batches: { transfer: number[]; patches: ReturnType<typeof characterContactPatches> }[] = [];
  const proposal = proposeCharacter(
    world,
    shape,
    position,
    displacement,
    filter,
    (at, normal, remaining) => {
      const transfer = scale(normal, dot(normal, remaining) / dt);
      if (!transfer.every(Number.isFinite)) throw new RangeError('non-finite character push');
      const patches = characterContactPatches(world, shape, at, filter, margin).filter(
        (p) => getBodyType(world, p.body) === 'dynamic'
      );
      if (patches.length) batches.push({ transfer, patches });
    }
  );
  const pushes: CharacterPush[] = [];
  if (batches.length) {
    // Stage only the columns affected by impulses. The next witness sees the spin
    // and translation produced by all earlier witnesses in the same proposal.
    const fields = world.bodies.fields;
    const staged = {
      ...fields,
      linearVelocity: fields.linearVelocity.slice(),
      angularVelocity: fields.angularVelocity.slice(),
      sleepTimer: fields.sleepTimer.slice(),
      asleep: fields.asleep.slice(),
    };
    const trial: World = { ...world, events: [], bodies: { ...world.bodies, fields: staged } };
    for (const { transfer, patches } of batches)
      for (const { body, collider, normal, contacts } of patches) {
        const bodyMass = getMass(trial, body);
        if (!(bodyMass > 0)) continue;
        const reduced = 1 / (1 / mass + 1 / bodyMass);
        for (const { point } of contacts) {
          const v = readWorldVector(trial, 'point velocity', velocityAtPoint(trial, body, point));
          const speed = dot(sub(transfer, v), normal);
          if (speed <= 0) continue;
          const impulse = scale(normal, speed * reduced).slice(0, world.dims);
          applyImpulse(trial, body, impulse, point);
          pushes.push({ body, collider, point, impulse });
        }
      }
    for (const key of ['linearVelocity', 'angularVelocity', 'asleep', 'sleepTimer'] as const)
      fields[key].set(staged[key]);
    for (const event of trial.events) world.events.push(event);
  }
  return { ...proposal, pushes };
}

/**
 * Apply frictionless, inelastic impulses to the dynamic bodies hit by a
 * character proposal. Returns the character velocity after equal recoil.
 * Supply the attempted velocity (m/s), before sliding, and finite mass (kg).
 */
export function solveCharacterCollisionImpulses(
  world: World,
  move: CharacterMove,
  velocity: NumericInput,
  mass: number
): number[] {
  if (!(mass > 0 && Number.isFinite(mass))) throw new RangeError('invalid character mass');
  let v = readWorldVector(world, 'velocity', velocity);
  for (const hit of move.hits) {
    const c = world.colliders.byHandle.get(hit.collider);
    if (
      !c ||
      c.body !== hit.body ||
      c.sensor ||
      !activeCollider(world, c) ||
      getBodyType(world, c.body) !== 'dynamic'
    )
      continue;
    const n = hit.normal;
    const point = hit.point.slice(0, world.dims);
    const other = readWorldVector(world, 'velocity', velocityAtPoint(world, c.body, point));
    const closing = dot(sub(other, v), n);
    if (closing <= 0) continue;
    const slot = requireSlot(world.bodies, c.body);
    const { inverseMass, inverseInertia } = world.bodies.fields;
    const lock = world.locks?.get(c.body);
    const free = n.map((x, i) => (lock?.translation[i] ? 0 : x));
    const pose = bodyPose(world, c.body);
    const rCrossN = cross(sub(hit.point, pose.position), n);
    const principal = Array.from(inverseInertia.subarray(3 * slot, 3 * slot + 3));
    const spin = dot(
      rCrossN,
      worldInverseInertia(pose.rotation, principal, rCrossN, lock?.rotation)
    );
    const response = dot(free, free) * inverseMass[slot]! + spin;
    if (response <= 0) continue;
    const impulse = scale(n, closing / (1 / mass + response));
    applyImpulse(world, c.body, scale(impulse, -1).slice(0, world.dims), point);
    v = add(v, scale(impulse, 1 / mass));
  }
  return v.slice(0, world.dims);
}

/** Wheel modeled with a suspension ray. */
export interface RayWheel {
  /** Suspension top and unit axes in chassis coordinates. */
  readonly anchor: NumericInput;
  readonly direction: NumericInput;
  readonly forward: NumericInput;
  readonly radius: number;
  readonly restLength: number;
  readonly stiffness: number;
  readonly damping: number;
  readonly friction: number;
  /** Lateral viscous resistance, N s/m. */
  readonly cornering: number;
  /** Positive along forward, N. */
  readonly drive?: number;
  /** Resistance to rolling, N s/m. */
  readonly brake?: number;
}
/** Contact detected along a wheel ray. */
export interface WheelContact {
  readonly hit: RayHit;
  readonly compression: number;
  readonly normalLoad: number;
  readonly force: number[];
}

/** Sample a wheel's suspension and traction without applying loads or waking either body. */
export function previewRayWheel(
  world: World,
  chassis: BodyHandle,
  wheel: RayWheel
): WheelContact | undefined {
  if (world.dims !== 3 || getBodyType(world, chassis) !== 'dynamic')
    throw new RangeError('expected a dynamic 3D chassis');
  const {
    radius,
    restLength,
    stiffness,
    damping,
    cornering,
    friction,
    drive = 0,
    brake = 0,
  } = wheel;
  if (
    ![radius, restLength, stiffness, damping, cornering, friction, brake].every(
      (x) => Number.isFinite(x) && x >= 0
    ) ||
    radius === 0 ||
    !Number.isFinite(drive)
  )
    throw new RangeError('invalid wheel parameters');
  const pose = bodyPose(world, chassis);
  const anchor = pointToWorld(pose, readWorldVector(world, 'anchor', wheel.anchor));
  const down = unit(directionToWorld(pose, readWorldVector(world, 'direction', wheel.direction)));
  const heading = unit(directionToWorld(pose, readWorldVector(world, 'forward', wheel.forward)));
  if (!down || !heading || length(cross(down, heading)) < 1e-9)
    throw new RangeError('invalid wheel axes');
  const hit = raycast(world, anchor, down, radius + restLength, {
    excludeBody: chassis,
    excludeSensors: true,
  });
  if (!hit) return;
  const n = hit.normal;
  const side = unit(cross(n, heading), 1e-9);
  if (!side || dot(n, down) >= -1e-6) return;
  const forward = cross(side, n);
  const v = sub(
    velocityAtPoint(world, chassis, hit.point),
    velocityAtPoint(world, hit.body, hit.point)
  );
  const compression = Math.min(restLength, radius + restLength - hit.distance);
  const normalLoad = Math.max(0, stiffness * compression - damping * dot(v, n));
  const traction = add(
    scale(forward, drive - brake * dot(v, forward)),
    scale(side, -cornering * dot(v, side))
  );
  const demand = length(traction);
  const force = add(
    scale(n, normalLoad),
    scale(traction, demand > 0 ? Math.min(1, (friction * normalLoad) / demand) : 0)
  );
  if (!Number.isFinite(normalLoad) || !force.every(Number.isFinite))
    throw new RangeError('wheel force overflow');
  return { hit, compression, normalLoad, force };
}

/** Apply a spring-damper suspension and friction-limited tyre forces before each chassis step. */
export function applyRayWheel(
  world: World,
  chassis: BodyHandle,
  wheel: RayWheel
): WheelContact | undefined {
  requireEnabledChassis(world, chassis);
  const contact = previewRayWheel(world, chassis, wheel);
  if (!contact) return;
  const loads = new PendingLoads(world);
  loads.contact(chassis, contact.hit.body, contact.force, contact.hit.point);
  loads.commit();
  return contact;
}
