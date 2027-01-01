/**
 * `step`: one time step. The integrator's velocity phase applies gravity,
 * loads and damping; the contact solver then corrects those velocities; the
 * integrator's position phase moves the bodies; resting bodies fall asleep.
 */

import { hasIslandSubsteps, integrateIslands } from './island-step';
import { disabledSlot, packHandle } from './handles';
import { pruneUserData } from './user-data';
import {
  BODY_FIELDS,
  BODY_TYPES,
  MATERIAL_FIELDS,
  type MaterialFieldName,
  type ContactManifold,
  SOLVER_DEFAULTS,
  VALUE_RULES,
  type BodyTypeRecord,
  type BodyHandle,
  type JointHandle,
  type World,
} from '@danielsimonjr/physjs-core';
import { groupsMatch } from '../collision/broadphase';
import { partition } from '../dynamics/islands';
import { BoxFrame } from './box-frame';
import { orderSpatial, spatialGyro } from '../dynamics/box-spatial';
import { OrderedGraph, validatePlanar } from '../dynamics/box-planar';
import {
  boxSubsteps,
  currentFrame,
  isOrdered,
  projectAfterSolve,
  validateSpatial,
} from '../dynamics/box-settings';
import { validateResponse } from '../dynamics/contact-response';
import { prepareNsc, validateNsc } from '../dynamics/nsc';
import { planContacts } from '../collision/contacts';
import { dampVelocities, INTEGRATORS, positionModel } from '../dynamics/integrators';
import { SAMPLE_LAYOUT, loadSample } from '../dynamics/sample';
import { updateSleep, wakeTouched } from '../dynamics/sleep';
import {
  prepareConstraints,
  pairKey,
  allocatedContacts,
  recordBoxImpulses,
  normalizedRotation,
  recoveryPeriod,
  cachedConstraintInertia,
  mixContactPatches,
  retainedContactPatch,
  solveRows,
  type StepHooks,
  type PairProjector,
  type ProxyInertia,
  type SolvedContact,
  type ContactMaterial,
} from '../dynamics/solver';
import { coolDetachedClutches } from '../joints/clutch-thermal';
import { updateHingeAngles } from '../joints/joints';
import { applySpringLoads, jointLinks, prepareJointRows } from '../joints/rows';
import {
  updateTouching,
  queueContactReports,
  queueJointThresholdEvents,
  type JointThresholdSample,
} from './events';
import { flattenBodies, readWorldVector } from './planar';
import { startTargets, finishTargets } from './targets';
import { constrainVelocity } from './mobility';
import { FIELD_NAMES } from './storage';

const ACCUMULATORS = FIELD_NAMES.filter((name) => BODY_FIELDS[name].role === 'accumulator');

/** Scratch sample, fully rewritten for each body before it is read. */
const sample = new Float64Array(SAMPLE_LAYOUT.length);

/** Each live, awake slot whose type integrates, with its type row. */
function* integrating(world: World): Generator<[number, BodyTypeRecord]> {
  const store = world.bodies;
  for (let slot = 0; slot < store.size; slot++) {
    if (store.alive[slot] !== 1 || store.fields.asleep[slot] === 1 || disabledSlot(store, slot))
      continue;
    const row: BodyTypeRecord = BODY_TYPES[store.typeIndex[slot]!]!;
    if (row.integrates) yield [slot, row];
  }
}

/**
 * Advances the world by `dt` seconds:
 *
 * 1. the velocity phase of the world's integrator, for every awake body that integrates;
 * 2. `findContacts` (margin `SOLVER_DEFAULTS.contactMargin`), waking sleepers
 *    touched by moving bodies and queueing `contactBegin` / `contactEnd`;
 * 3. the constraint solver: contacts (PGS with friction, restitution and warm
 *    start) and joint rows; spring joints act as loads before step 1;
 * 4. the position phase, then (2-D only) every body projected back onto the plane;
 * 5. sleep timers, then one-step force and torque accumulators are reset.
 *
 * The result depends only on the world state and `dt`.
 */
export function step(world: World, dt: number, hooks?: StepHooks): void {
  stepWithPhases(world, dt, advanceVelocity, advancePosition, hooks);
}

export function advanceVelocity(world: World, dt: number): void {
  const integrator = INTEGRATORS[world.integrator];
  for (const [slot, row] of integrating(world)) {
    loadSample(world, slot, row, dt, sample);
    integrator.velocity(world.bodies, slot, sample, dt);
  }
}

export function advancePosition(world: World, dt: number): void {
  for (const [slot] of integrating(world))
    INTEGRATORS[positionModel(world, slot)].position(world.bodies, slot, dt);
}

/** Shared pipeline. The solver can wake bodies between the two integration phases. */
export function stepWithPhases(
  world: World,
  dt: number,
  velocity: typeof step = advanceVelocity,
  position: typeof step = advancePosition,
  hooks?: StepHooks,
  initiators?: ReadonlySet<BodyHandle>,
  pair?: PairProjector
): void {
  const multistep = !initiators && boxSubsteps(hooks?.contactResponse) > 1;
  const localRates = !initiators && hasIslandSubsteps(world);
  // Updating one actuator can fail after solving another. Publish the
  // mechanics, clutch heat and driveline histories together before callbacks.
  const transactional =
    localRates ||
    multistep ||
    !!world.joints.shaftEngines?.size ||
    !!world.joints.shaftGearboxes?.size ||
    (world.joints.torqueConverters &&
      [...world.joints.torqueConverters.values()].some((c) => c.thermal)) ||
    (world.joints.clutches && [...world.joints.clutches.values()].some((c) => c.thermal));
  const trial = transactional ? structuredClone(world) : world;
  let report: () => void;
  if (multistep) {
    const plan = beginBoxFrame(trial, dt, velocity, position, hooks!);
    for (let i = 0; i < plan.count; i++) {
      const pending = plan.begin(i);
      solveRows(pending.batch, pair);
      pending.finish()();
    }
    report = plan.finish();
  } else if (localRates)
    report = beginIslandStep(trial, dt, velocity, position, hooks, undefined, pair);
  else {
    const pending = beginStep(trial, dt, velocity, position, hooks, initiators);
    solveRows(pending.batch, pair);
    report = pending.finish();
  }
  if (transactional) {
    delete world.targets;
    Object.assign(world, trial);
    pruneUserData(world);
  }
  report();
}

/** Detect and filter once. The controller holds the initial anchors,
 * forces, graph history and reports across all phases of this frame. */
export function beginBoxFrame(
  trial: World,
  dt: number,
  velocity: typeof step = advanceVelocity,
  position: typeof step = advancePosition,
  hooks: StepHooks,
  collision = localDetection(trial, dt, hooks)
) {
  const { detection } = collision;
  const selected = selectContacts(trial, detection, hooks);
  if (trial.dims === 3)
    selected.solving = orderSpatial(trial, selected.solving, selected.overrides);
  const frame = new BoxFrame(trial, dt, hooks, selected.solving, selected.overrides);
  if (trial.dims === 3) coolDetachedClutches(trial, dt);
  updateTouching(trial, selected.manifolds);
  return {
    count: frame.count,
    begin(i: number) {
      return beginStep(trial, frame.h, velocity, position, frame.begin(i), undefined, {
        ...collision,
        selected,
        start: i && hooks.profile ? performance.now() : collision.start,
      });
    },
    finish: () => frame.finish(),
  };
}

/** Solve on a private world and defer callbacks until the outer step commits. */
export function beginIslandStep(
  trial: World,
  dt: number,
  velocity: typeof step = advanceVelocity,
  position: typeof step = advancePosition,
  hooks?: StepHooks,
  collision = localDetection(trial, dt, hooks),
  pair?: PairProjector
) {
  const { detection } = collision;
  const selected = selectContacts(trial, detection, hooks);
  updateTouching(trial, selected.manifolds);
  coolDetachedClutches(trial, dt);
  if (detection.next) trial.solver.manifolds = detection.next;
  if (detection.simplices) trial.solver.contactSimplices = detection.simplices;
  return integrateIslands(
    trial,
    dt,
    selected,
    collision,
    hooks,
    (view, h, local, contacts, begin) => {
      const pending = beginStep(view, h, velocity, position, local, undefined, {
        start: begin,
        detection: {
          manifolds: contacts.manifolds,
          pairs: contacts.manifolds.length,
          next: undefined,
          recycled: 0,
        },
        collisionJobs: 0,
        selected: contacts,
      });
      solveRows(pending.batch, pair);
      pending.finish()();
    }
  );
}

/** Start collision timing and prepare the same candidate list for both execution paths. */
export function beginDetection(
  world: World,
  dt: number,
  hooks?: StepHooks,
  initiators?: ReadonlySet<BodyHandle>
) {
  if (!VALUE_RULES.positive.test(dt)) {
    throw new RangeError(`dt must be ${VALUE_RULES.positive.description}; got ${dt}`);
  }
  return collisionPlan(world, hooks, initiators);
}

function collisionPlan(world: World, hooks?: StepHooks, initiators?: ReadonlySet<BodyHandle>) {
  if (hooks?.maxLinearSpeed !== undefined && !VALUE_RULES.positive.test(hooks.maxLinearSpeed))
    throw new RangeError('invalid maximum linear speed');
  if (hooks?.nscContact !== undefined) validateNsc(world, hooks);
  if (hooks?.contactResponse !== undefined) {
    validateResponse(hooks.contactResponse);
    validatePlanar(world, hooks.contactResponse);
    validateSpatial(world, hooks.contactResponse);
  }
  if (hooks?.jointResponse)
    for (const [handle, response] of hooks.jointResponse) {
      if (
        !world.joints.byHandle.has(handle) ||
        ![response.hertz, response.dampingRatio].every((x) => Number.isFinite(x) && x >= 0)
      )
        throw new RangeError('invalid joint response');
    }
  const settings = world.solver.options;
  const start = hooks?.profile ? performance.now() : 0;
  const plan = planContacts(
    world,
    settings?.contactMargin ?? SOLVER_DEFAULTS.contactMargin,
    settings?.recycleContacts ?? (settings?.contactRecycleDistance ?? 0) > 0,
    initiators,
    true,
    undefined,
    {
      hooks,
      boxPlaneEnvelope: hooks?.nscContact?.boxPlaneEnvelope,
      held: hooks?.[allocatedContacts]?.(world),
      boxCylinderMargin: hooks?.nscContact?.boxCylinderMargin,
      boxCylinderSearch: hooks?.nscContact?.boxCylinderSearch,
      boxCylinderSeed: hooks?.nscContact?.boxCylinderSeed,
      boxCylinderPersistence: hooks?.nscContact?.boxCylinderPersistence,
    }
  );
  return { start, plan };
}

/** Recording-only collision refresh. A native zero-duration frame ends
 * after detection, without a velocity pass, solver rows or a new time step. */
export function refreshBoxContacts(world: World, dt: number, hooks?: StepHooks) {
  if (dt !== 0) throw new RangeError('expected zero-time Box refresh');
  const detection = collisionPlan(world, hooks).plan.finish();
  const { manifolds, solving, overrides } = selectContacts(world, detection, hooks);
  const ordered = isOrdered(hooks?.contactResponse);
  const active = ordered && world.dims === 3 ? orderSpatial(world, solving, overrides) : solving;
  wakeTouched(world, active);
  updateTouching(world, manifolds);
  if (detection.next) world.solver.manifolds = detection.next;
  if (detection.simplices) world.solver.contactSimplices = detection.simplices;

  // Keep the previous impulses only for contacts surviving this detection.
  // In particular, a contact lost and regained while paused must start cold.
  const keys = new Set(active.map(pairKey));
  for (const key of world.solver.cache.keys()) if (!keys.has(key)) world.solver.cache.delete(key);
  const footprints = world.solver.box3D?.footprints;
  if (footprints) for (const key of footprints.keys()) if (!keys.has(key)) footprints.delete(key);
  if (ordered) OrderedGraph.refresh(world, active, overrides, detection.allocated);
}

function localDetection(
  world: World,
  dt: number,
  hooks?: StepHooks,
  initiators?: ReadonlySet<BodyHandle>
) {
  const { start, plan } = beginDetection(world, dt, hooks, initiators);
  return { start, detection: plan.finish(), collisionJobs: 0 };
}

function selectContacts(
  world: World,
  { manifolds: contacts, passive }: ReturnType<typeof localDetection>['detection'],
  hooks?: StepHooks
) {
  const overrides = new Map<ContactManifold, ContactMaterial>();
  const manifolds = hooks?.filter ? contacts.filter(hooks.filter) : contacts;
  const solving = manifolds.filter((m) => {
    if (passive?.has(m)) return false;
    const a = world.colliders.byHandle.get(m.colliderA)!;
    const b = world.colliders.byHandle.get(m.colliderB)!;
    if (a.sensor || b.sensor || !groupsMatch(a.solverGroups, b.solverGroups)) return false;
    const mix = hooks?.preSolve?.(m);
    if (mix === false) return false;
    if (mix) {
      const { relativeSurfaceVelocity, ...coefficients } = mix;
      for (const [key, v] of Object.entries(coefficients)) {
        const field = MATERIAL_FIELDS[key as MaterialFieldName];
        if (!Object.hasOwn(MATERIAL_FIELDS, key) || !VALUE_RULES[field.rule].test(v))
          throw new RangeError('invalid contact coefficient ' + key);
      }
      overrides.set(m, {
        ...coefficients,
        ...(relativeSurfaceVelocity !== undefined && {
          relativeSurfaceVelocity: readWorldVector(
            world,
            'relativeSurfaceVelocity',
            relativeSurfaceVelocity
          ),
        }),
      });
    }
    return true;
  });
  hooks?.[mixContactPatches]?.(
    world,
    solving,
    overrides,
    !!hooks.contactResponse?.frictionAfterMotion && world.solver.options?.frictionModel !== 'cone'
  );
  return { manifolds, solving, overrides };
}

/** Assemble a step and defer integration of positions until the velocity solve completes. */
export function beginStep(
  world: World,
  dt: number,
  velocity: typeof step = advanceVelocity,
  position: typeof step = advancePosition,
  hooks?: StepHooks,
  initiators?: ReadonlySet<BodyHandle>,
  collision: ReturnType<typeof localDetection> & {
    selected?: ReturnType<typeof selectContacts>;
  } = localDetection(world, dt, hooks, initiators),
  coupledSlots?: ReadonlySet<number>,
  // Coupled models can inspect free velocities and wake participants before
  // rigid effective masses and cached impulses are computed.
  beforeConstraints?: () => void,
  // During a short impact solve, position errors must not create a speed
  // proportional to the reciprocal impulse duration.
  deferCorrection = false,
  proxies?: ReadonlyMap<BodyHandle, ProxyInertia>,
  activation?: {
    slots: ReadonlySet<number>;
    links: readonly Pick<ContactManifold, 'bodyA' | 'bodyB'>[];
  },
  skipJoints?: ReadonlySet<JointHandle>
) {
  const store = world.bodies;
  const { start, detection, collisionJobs } = collision;
  const detected = hooks?.profile ? performance.now() : 0;
  const { overrides, manifolds, solving } =
    collision.selected ?? selectContacts(world, detection, hooks);
  const results: SolvedContact[] | undefined = hooks?.postSolve ? [] : undefined;
  startTargets(world, dt);
  const jointRows = prepareJointRows(world, dt, hooks?.nscContact, skipJoints);
  if (!collision.selected) coolDetachedClutches(world, dt);
  // Capture threshold metadata before applySpringLoads() or solve.finish() can remove broken joints.
  const thresholdMeta = new Map<
    JointHandle,
    {
      readonly bodyA: BodyHandle;
      readonly bodyB: BodyHandle;
      readonly forceThreshold?: number;
      readonly torqueThreshold?: number;
    }
  >();
  for (const [handle, joint] of world.joints.byHandle) {
    if (joint.forceThreshold !== undefined || joint.torqueThreshold !== undefined) {
      thresholdMeta.set(handle, {
        bodyA: joint.bodyA,
        bodyB: joint.bodyB,
        ...(joint.forceThreshold !== undefined && { forceThreshold: joint.forceThreshold }),
        ...(joint.torqueThreshold !== undefined && { torqueThreshold: joint.torqueThreshold }),
      });
    }
  }
  const springSamples = applySpringLoads(world, skipJoints);
  const nsc = hooks?.nscContact ? prepareNsc(world, solving, hooks.nscContact) : undefined;
  velocity(world, dt);
  const integrator = INTEGRATORS[world.integrator];
  if (integrator.beforeSolve)
    for (const [slot, row] of integrating(world))
      if (row.dynamic) integrator.beforeSolve(world, slot, dt);
  // Native angular limits use the entire frame. Planar and recorded
  // solves cap the free speed. A spatial frame caps the solved speed.
  const frame = currentFrame(hooks?.contactResponse);
  // A one-pass ordered spatial world has no BoxFrame object. Use the same
  // gyroscopic step, speed bound and finite turn as a multi-pass frame.
  const singleSpatial =
    !frame &&
    world.dims === 3 &&
    isOrdered(hooks?.contactResponse) &&
    world.integrator === 'semi-implicit-euler';
  const spatial = frame?.spatial || singleSpatial;
  const rotation =
    hooks?.[normalizedRotation] ??
    (singleSpatial
      ? { maxSpeed: Math.PI / (4 * dt), fastRotation: new Set<BodyHandle>() }
      : undefined);
  if (!spatial) clampSpin();
  else if (world.integrator === 'semi-implicit-euler')
    for (const [slot, row] of integrating(world)) if (row.dynamic) spatialGyro(world, slot, dt);
  function clampSpin() {
    if (!rotation) return;
    const w = store.fields.angularVelocity;
    for (const [slot] of integrating(world)) {
      if (rotation.fastRotation.has(packHandle(slot, store.generation[slot]!))) continue;
      const i = 3 * slot;
      const speed = Math.hypot(w[i]!, w[i + 1]!, w[i + 2]!);
      if (speed > rotation.maxSpeed)
        for (let k = i; k < i + 3; k++) w[k] = w[k]! * (rotation.maxSpeed / speed);
    }
  }
  const deferLocks = world.locks?.size && projectAfterSolve(hooks?.contactResponse);
  function applyLocks() {
    if (world.locks)
      for (const h of world.locks.keys()) if (!store.disabled?.has(h)) constrainVelocity(world, h);
  }
  if (!deferLocks) applyLocks();
  beforeConstraints?.();
  // A one-pass Box3D solve can still contain rejected candidates, e.g.
  // a fresh sphere pair separated by less than the speculative margin.
  // A retained moving patch remains eligible, just as in the solver.
  const links =
    !collision.selected && world.dims === 3 && isOrdered(hooks?.contactResponse)
      ? solving.filter((m) => overrides.get(m)?.[retainedContactPatch] !== false)
      : solving;
  wakeTouched(world, [...links, ...jointLinks(world), ...(activation?.links ?? [])]);
  if (!collision.selected) updateTouching(world, manifolds);
  const solve = prepareConstraints(
    world,
    solving,
    jointRows,
    dt,
    overrides,
    results,
    coupledSlots,
    hooks?.contactResponse,
    hooks?.jointResponse,
    deferCorrection,
    hooks?.[cachedConstraintInertia],
    detection.allocated,
    hooks?.[recoveryPeriod],
    proxies,
    nsc
  );
  const prepared = hooks?.profile ? performance.now() : 0;
  return { batch: solve.batch, bodies: solve.bodies, bodyOf: solve.bodyOf, finish };
  function move() {
    // Optional native timing. A later relaxation pass can change a
    // locked velocity again, but the position never sees that change.
    if (deferLocks) applyLocks();
    // Box3D applies its frame-wide rotation limit after constraint impulses.
    if (spatial) clampSpin();
    const cap = hooks?.maxLinearSpeed ?? world.solver.options?.maxLinearSpeed;
    if (cap !== undefined) {
      const v = store.fields.linearVelocity;
      for (const [slot] of integrating(world)) {
        const i = slot * 3;
        const speed = Math.hypot(v[i]!, v[i + 1]!, v[i + 2]!);
        if (speed > cap) for (let k = i; k < i + 3; k++) v[k]! *= cap / speed;
      }
    }
    if (!rotation || (spatial && world.integrator === 'angular-momentum'))
      return position(world, dt);
    // Box advances a unit complex number (2D) or unit quaternion (3D)
    // by a normalized Euler increment. Feed the equivalent finite turn to
    // either exponential-map stepper without modifying the solved speeds.
    const w = store.fields.angularVelocity;
    const solved = w.slice();
    const scale = world.dims === 2 ? dt : dt / 2;
    for (const [slot] of integrating(world)) {
      const i = slot * 3;
      const angle = scale * Math.hypot(w[i]!, w[i + 1]!, w[i + 2]!);
      if (angle > 0) {
        const factor = Math.atan(angle) / angle;
        for (let k = i; k < i + 3; ++k) w[k] = w[k]! * factor;
      }
    }
    try {
      position(world, dt);
    } finally {
      w.set(solved);
    }
  }
  function finish(jobs = 0) {
    const solved = hooks?.profile ? performance.now() : 0;
    if (detection.next) world.solver.manifolds = detection.next;
    if (detection.simplices) world.solver.contactSimplices = detection.simplices;
    const relax = solve.needsRelaxation;
    if (relax) {
      solve.writeVelocities();
      move();
    }
    const impulses = hooks?.[recordBoxImpulses];
    if (impulses && world.dims === 3) impulses(solve.batch.points, true);
    solve.finish();
    impulses?.(solve.batch.points, false);
    if (frame) {
      frame.record(
        solve.batch.points,
        [...springSamples, ...(solve.jointThresholdSamples ?? [])],
        thresholdMeta
      );
    } else {
      queueContactReports(world, solve.batch.points, dt);
      const graph = world.dims === 3 ? world.solver.box3D : world.solver.box2D;
      if (graph && graph.step === world.steps + 1) {
        const samples: JointThresholdSample[] = [];
        for (const [joint, meta] of thresholdMeta) {
          const load = graph.joints.get(joint);
          if (!load) continue;
          samples.push({
            joint,
            bodyA: meta.bodyA,
            bodyB: meta.bodyB,
            ...(meta.forceThreshold !== undefined && { forceThreshold: meta.forceThreshold }),
            ...(meta.torqueThreshold !== undefined && { torqueThreshold: meta.torqueThreshold }),
            force: load.force,
            torque: load.torque,
          });
        }
        for (const s of springSamples) {
          if (!graph.joints.has(s.joint)) samples.push(s);
        }
        queueJointThresholdEvents(world, samples);
      } else {
        queueJointThresholdEvents(world, [
          ...springSamples,
          ...(solve.jointThresholdSamples ?? []),
        ]);
      }
    }
    if (!relax) move();
    if (integrator.dampAfterMotion)
      for (const [slot, row] of integrating(world))
        if (row.dynamic) dampVelocities(store, slot, dt);
    finishTargets(world);
    flattenBodies(world);
    updateHingeAngles(world, skipJoints);
    if (!collision.selected)
      updateSleep(world, dt, activation?.slots, [
        ...links,
        ...jointLinks(world),
        ...(activation?.links ?? []),
      ]);
    for (const name of ACCUMULATORS) {
      const width = BODY_FIELDS[name].components;
      if (!store.disabled) store.fields[name].fill(0, 0, store.size * width);
      else
        for (let slot = 0; slot < store.size; slot++) {
          if (!disabledSlot(store, slot))
            store.fields[name].fill(0, slot * width, (slot + 1) * width);
        }
    }
    world.time += dt;
    world.steps += 1;
    const integrated = hooks?.profile ? performance.now() : 0;
    return function report() {
      if (results && hooks?.postSolve) for (const result of results) hooks.postSolve(result);
      if (hooks?.profile) {
        const groups = partition(solve.batch);
        hooks.profile({
          candidatePairs: detection.pairs,
          manifolds: detection.manifolds.length,
          recycledManifolds: detection.recycled,
          solvedPoints: solve.batch.points.length,
          persistedPoints: solve.batch.points.filter((p) => p.persisted).length,
          islands: groups.length,
          rows: groups.reduce((n, g) => n + g.cost, 0),
          jobs,
          collisionJobs,
          collisionMs: detected - start,
          preparationMs: prepared - detected,
          solveMs: solved - prepared,
          integrationMs: integrated - solved,
        });
      }
    };
  }
}
