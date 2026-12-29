import { quaternionSlerp } from '@danielsimonjr/mathts-functions';
import { BODY_TYPES, COLLISION_DEFAULTS, type World } from '@danielsimonjr/physjs-core';
import { groupsMatch, colliderAabb } from '../collision/broadphase';
import { bodyPose, colliderPose } from '../collision/pose';
import { colliderProxy } from '../collision/contacts';
import { add, length, scale, sub } from '../collision/vector';
import { sweep } from '../collision/sweep';
import { jointExcludes } from '../joints/joints';
import { requireSlot } from './handles';
import { step } from './step';
import { restore, snapshot } from './snapshot';

export interface ContinuousOptions {
  /** Hard limit on collision splits. The step rolls back if exceeded. */
  readonly maxSubsteps?: number;
  /** Optional minimum number of regular substeps for angular and accelerated motion. */
  readonly substeps?: number;
  /** Reference or WASM stepper. */
  readonly advance?: typeof step;
}

/** Sweep actual solved displacements, including any rebound or joint impulse. */
function firstImpact(world: World, trial: World) {
  const { typeIndex } = world.bodies;
  const proxies = [...world.colliders.byHandle.values()]
    .filter((c) => c.enabled !== false && !c.sensor)
    .map((c) => ({
      c,
      move: sub(colliderPose(trial, c).position, colliderPose(world, c).position),
      box: colliderAabb(world, c),
      pose: colliderPose(world, c),
      dynamic: BODY_TYPES[typeIndex[requireSlot(world.bodies, c.body)]!]!.dynamic,
    }));
  let fraction = 1;
  for (let i = 0; i < proxies.length; i++) {
    const a = proxies[i]!;
    for (let j = i + 1; j < proxies.length; j++) {
      const b = proxies[j]!;
      if (
        a.c.body === b.c.body ||
        (!a.dynamic && !b.dynamic) ||
        !groupsMatch(a.c.collisionGroups, b.c.collisionGroups) ||
        !groupsMatch(a.c.solverGroups, b.c.solverGroups)
      )
        continue;
      const delta = sub(a.move, b.move);
      if (
        a.box.min.some(
          (x, k) =>
            x + Math.min(0, delta[k]!) > b.box.max[k]! ||
            a.box.max[k]! + Math.max(0, delta[k]!) < b.box.min[k]!
        )
      )
        continue;
      if (jointExcludes(world, a.c.body, b.c.body)) continue;
      const distance = length(delta);
      if (distance === 0) continue;
      const hit = sweep(a.c.shape, a.pose, delta, colliderProxy(world, b.c), 0, fraction);
      if (hit && hit.fraction > 0) {
        // Cross the numerical tolerance so restitution sees a touching pair.
        fraction = Math.min(fraction, hit.fraction + (2 * COLLISION_DEFAULTS.tolerance) / distance);
      }
    }
  }
  return fraction;
}

/** Adaptive linear CCD with deterministic substeps. Each accepted substep counts in world.steps. */
export function stepContinuous(world: World, dt: number, options: ContinuousOptions = {}): number {
  const { advance = step, substeps = 1, maxSubsteps = substeps + 32 } = options;
  if (
    !(dt > 0 && Number.isFinite(dt)) ||
    !Number.isSafeInteger(substeps) ||
    substeps < 1 ||
    !Number.isSafeInteger(maxSubsteps) ||
    maxSubsteps < substeps
  )
    throw new RangeError('invalid continuous step parameters');
  const initial = snapshot(world);
  const { force, torque } = world.bodies.fields;
  const forces = force.slice(),
    torques = torque.slice();
  const targets = world.targets;
  const startTime = world.time;
  let count = 0,
    remaining = dt;
  function interpolate(destination: World, seconds: number) {
    if (!targets) return;
    destination.targets = new Map();
    for (const [h, target] of targets) {
      const pose = bodyPose(world, h);
      const t = Math.min(1, seconds / remaining);
      destination.targets.set(
        h,
        t === 1
          ? target
          : {
              position: add(pose.position, scale(sub(target.position, pose.position), t)),
              rotation: quaternionSlerp([...pose.rotation], target.rotation, t),
            }
      );
    }
  }
  try {
    for (let index = 1; index <= substeps; index++) {
      const boundary = dt * ((substeps - index) / substeps);
      while (remaining > boundary) {
        if (++count > maxSubsteps) throw new RangeError('CCD substep budget exhausted');
        force.set(forces);
        torque.set(torques);
        const window = remaining - boundary;
        let slice = window;
        // A contact at the beginning of the interval can reverse direction.
        // Probe the actual solver on a copy, then retry shorter candidate intervals.
        if (world.colliders.byHandle.size > 1) {
          for (let attempt = 0; ; attempt++) {
            if (attempt >= COLLISION_DEFAULTS.maxIterations)
              throw new RangeError('CCD impact refinement failed');
            const trial = structuredClone(world);
            interpolate(trial, slice);
            advance(trial, slice);
            const fraction = firstImpact(world, trial);
            if (fraction >= 1 - 8 * Number.EPSILON) break;
            slice *= fraction;
          }
        }
        if (slice <= 0 || remaining - slice === remaining)
          throw new RangeError('CCD step too small');
        interpolate(world, slice);
        advance(world, slice);
        remaining = slice === window ? boundary : remaining - slice;
      }
    }
    world.time = startTime + dt;
    return count;
  } catch (error) {
    restore(world, initial);
    throw error;
  }
}
