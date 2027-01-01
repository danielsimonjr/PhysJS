/** Rigid integration substeps, with one integration rate per connected component. */
import {
  BODY_FIELDS,
  BODY_TYPES,
  SOLVER_DEFAULTS,
  type BodyHandle,
  type ContactManifold,
  type PhysicsEvent,
  type World,
} from '@danielsimonjr/physjs-core';
import { planContacts } from '../collision/contacts';
import { targetRotationAt } from './targets';
import { bodyPose } from '../collision/pose';
import { add, scale, sub } from '../collision/vector';
import {
  pairKey,
  type ContactMaterial,
  type SolvedContact,
  type StepHooks,
  type StepProfile,
} from '../dynamics/solver';
import { updateSleep } from '../dynamics/sleep';
import { jointLinks } from '../joints/rows';
import { packHandle } from './handles';
import { FIELD_NAMES } from './storage';

/** Check whether the world requests extra steps for a solver island. */
export function hasIslandSubsteps(world: World) {
  if (world.solver.bodyOptions)
    for (const [h, options] of world.solver.bodyOptions)
      if (options.additionalSolverIterations > 0 && !world.bodies.disabled?.has(h)) return true;
  return false;
}

type Links = { bodyA: BodyHandle; bodyB: BodyHandle };
type Selection = {
  manifolds: ContactManifold[];
  solving: ContactManifold[];
  overrides: Map<ContactManifold, ContactMaterial>;
};

/** Static supports and prescribed trajectories are inputs to an island,
 * never edges between two otherwise independent islands. */
function rates(world: World, contacts: ContactManifold[]) {
  const store = world.bodies;
  const parent = new Map<BodyHandle, BodyHandle>();
  for (let slot = 0; slot < store.size; slot++) {
    if (!store.alive[slot] || !BODY_TYPES[store.typeIndex[slot]!]!.dynamic) continue;
    const h = packHandle(slot, store.generation[slot]!);
    if (!store.disabled?.has(h)) parent.set(h, h);
  }
  const root = (h: BodyHandle) => {
    while (parent.get(h) !== h) {
      const next = parent.get(parent.get(h)!)!;
      parent.set(h, next);
      h = next;
    }
    return h;
  };
  const join = ({ bodyA, bodyB }: Links) => {
    if (parent.has(bodyA) && parent.has(bodyB)) parent.set(root(bodyA), root(bodyB));
  };
  contacts.forEach(join);
  jointLinks(world).forEach(join);
  const counts = new Map<BodyHandle, number>();
  for (const h of parent.keys()) {
    const key = root(h);
    counts.set(
      key,
      Math.max(
        counts.get(key) ?? 1,
        1 + (world.solver.bodyOptions?.get(h)?.additionalSolverIterations ?? 0)
      )
    );
  }
  const result = new Map<BodyHandle, number>();
  for (const h of parent.keys()) result.set(h, counts.get(root(h))!);
  return result;
}

export function targetsAt(initial: World, view: World, t: number, count: number) {
  if (!initial.targets) return;
  view.targets = new Map();
  for (const [h, target] of initial.targets) {
    if (
      (t === 1 && (target.angularStepLimit === undefined || count === 1)) ||
      initial.bodies.disabled?.has(h)
    ) {
      view.targets.set(h, target);
      continue;
    }
    const cap =
      target.angularStepLimit === undefined
        ? {}
        : { angularStepLimit: target.angularStepLimit / count };
    if (t === 1) {
      view.targets.set(h, { ...target, ...cap });
      continue;
    }
    const pose = bodyPose(initial, h);
    view.targets.set(h, {
      ...cap,
      position: add(pose.position, scale(sub(target.position, pose.position), t)),
      rotation: targetRotationAt(initial, pose.rotation, target, t),
    });
  }
}

/** The caller owns a private trial world. Group disconnected islands with
 * the same rate so the existing TS or WASM integrator can process one
 * batch. Only selected dynamic slots are published from each batch. */
export function integrateIslands(
  trial: World,
  dt: number,
  selected: Selection,
  {
    detection,
    start,
    collisionJobs,
  }: {
    detection: { manifolds: ContactManifold[]; pairs: number; recycled: number };
    start: number;
    collisionJobs: number;
  },
  hooks: StepHooks | undefined,
  advance: (world: World, h: number, hooks: StepHooks, contacts: Selection, begin: number) => void
) {
  const schedule = rates(trial, selected.solving);
  const groups = [...new Set(schedule.values())].sort((a, b) => a - b);
  const output = structuredClone(trial.bodies);
  const results: SolvedContact[] = [];
  const events: { offset: number; event: PhysicsEvent }[] = [];
  const cache: World['solver']['cache'] = new Map();
  let pending: World['targets'];
  let rows = 0,
    islands = 0,
    solvedPoints = 0,
    persistedPoints = 0,
    preparationMs = 0,
    solveMs = 0,
    integrationMs = 0;
  let collisionMs = hooks?.profile ? performance.now() - start : 0;
  const margin = trial.solver.options?.contactMargin ?? SOLVER_DEFAULTS.contactMargin;
  for (const count of groups) {
    const seconds = dt / count;
    if (!(seconds > 0)) throw new RangeError('invalid island substep duration');
    const bodies = structuredClone(trial.bodies);
    for (const [body, rate] of schedule)
      if (rate !== count) (bodies.disabled ??= new Map()).set(body, true);
    // Dynamic joints belong to precisely one batch. Keep their reaction,
    // motor and break state on the trial world across all local solves.
    const view: World = { ...trial, bodies, solver: { ...trial.solver }, events: [] };
    const contacts = selected.solving.filter(
      (c) => (schedule.get(c.bodyA) ?? schedule.get(c.bodyB)) === count
    );
    const pairs = contacts.map((c) => [c.colliderA, c.colliderB] as const);
    const materials = new Map(contacts.map((c) => [pairKey(c), selected.overrides.get(c)]));
    for (let i = 0; i < count; i++) {
      const offset = i * seconds;
      const begin = hooks?.profile ? performance.now() : 0;
      // Forces are held over dt. Spring loads and motors are recomputed
      // at the current poses and are never carried as external forces.
      bodies.fields.force.set(trial.bodies.fields.force);
      bodies.fields.torque.set(trial.bodies.fields.torque);
      targetsAt(trial, view, (i + 1) / count, count);
      const refresh =
        i === 0
          ? undefined
          : planContacts(view, margin, false, undefined, true, pairs, {
              boxPlaneEnvelope: hooks?.nscContact?.boxPlaneEnvelope,
              boxCylinderMargin: hooks?.nscContact?.boxCylinderMargin,
              boxCylinderSearch: hooks?.nscContact?.boxCylinderSearch,
              boxCylinderSeed: hooks?.nscContact?.boxCylinderSeed,
              boxCylinderPersistence: hooks?.nscContact?.boxCylinderPersistence,
            }).finish();
      const manifolds = refresh?.manifolds ?? contacts;
      // The view shares only the private trial's geometry map. Update
      // each island's moving supports without evicting other groups.
      if (refresh?.next && hooks?.nscContact?.boxCylinderPersistence && trial.solver.manifolds) {
        for (const [a, b] of pairs) {
          const key = a + ':' + b;
          const current = refresh.next.get(key);
          if (current?.rollerPatch) trial.solver.manifolds.set(key, current);
          else if (trial.solver.manifolds.get(key)?.rollerPatch) trial.solver.manifolds.delete(key);
        }
      }
      const overrides = new Map<ContactManifold, ContactMaterial>();
      for (const m of manifolds) {
        const mix = materials.get(pairKey(m));
        if (mix) overrides.set(m, mix);
      }
      const local: StepHooks = {
        ...hooks,
        ...(hooks?.postSolve && {
          postSolve: (p: SolvedContact) => {
            results.push({ ...p, substep: { offset, dt: seconds } });
          },
        }),
        ...(hooks?.profile && {
          profile: (p: StepProfile) => {
            if (i === 0) islands += p.islands;
            rows += p.rows;
            solvedPoints += p.solvedPoints;
            persistedPoints += p.persistedPoints;
            collisionMs += p.collisionMs;
            preparationMs += p.preparationMs;
            solveMs += p.solveMs;
            integrationMs += p.integrationMs;
          },
        }),
      };
      advance(view, seconds, local, { manifolds, solving: manifolds, overrides }, begin);
      for (const event of view.events) {
        events.push({
          offset,
          event: event.type === 'jointThreshold' ? { ...event, substep: i + 1 } : event,
        });
      }
      view.events.length = 0;
    }
    for (const [key, entries] of view.solver.cache) cache.set(key, entries);
    // All batches consume the same targets. Publish prescribed and static
    // slots only once, from the least subdivided batch.
    if (count === groups[0]) {
      pending = view.targets;
      if (bodies.targetMotion) output.targetMotion = bodies.targetMotion;
      else delete output.targetMotion;
    }
    for (let slot = 0; slot < bodies.size; slot++) {
      if (!bodies.alive[slot]) continue;
      const handle = packHandle(slot, bodies.generation[slot]!);
      if ((schedule.get(handle) ?? groups[0]) !== count) continue;
      for (const name of FIELD_NAMES) {
        const width = BODY_FIELDS[name].components;
        const at = slot * width;
        output.fields[name].set(bodies.fields[name].subarray(at, at + width), at);
      }
    }
  }
  // Restore outer pair order independently of the order of integration rates.
  trial.solver.cache = new Map();
  for (const c of selected.solving) {
    const key = pairKey(c),
      entries = cache.get(key);
    if (entries) trial.solver.cache.set(key, entries);
  }
  Object.assign(trial, { bodies: output });
  if (pending) trial.targets = pending;
  else delete trial.targets;
  events.sort((a, b) => a.offset - b.offset);
  const jointThresholdByHandle = new Map<
    number,
    Extract<PhysicsEvent, { type: 'jointThreshold' }>
  >();
  for (const { event } of events) {
    if (event.type === 'jointThreshold') {
      if (!jointThresholdByHandle.has(event.joint)) jointThresholdByHandle.set(event.joint, event);
      continue;
    }
    trial.events.push(event);
  }
  const orderedThresholds = [...jointThresholdByHandle.values()].sort((a, b) => a.joint - b.joint);
  for (const event of orderedThresholds) trial.events.push(event);
  // Timers describe rest at frame boundaries, independent of the rate.
  updateSleep(trial, dt, undefined, [...selected.solving, ...jointLinks(trial)]);
  trial.steps++;
  trial.time += dt;
  return () => {
    if (hooks?.postSolve) {
      results.sort((a, b) => a.substep!.offset - b.substep!.offset);
      for (const p of results) hooks.postSolve(p);
    }
    hooks?.profile?.({
      candidatePairs: detection.pairs,
      manifolds: detection.manifolds.length,
      recycledManifolds: detection.recycled,
      solvedPoints,
      persistedPoints,
      islands,
      rows,
      jobs: 0,
      collisionJobs,
      collisionMs,
      preparationMs,
      solveMs,
      integrationMs,
    });
  };
}
