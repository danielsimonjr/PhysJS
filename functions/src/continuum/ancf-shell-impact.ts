/** Event-localized steps for ANCF contact with a rigid World. */
import type { BodyHandle } from '@danielsimonjr/physjs-core';
import { quaternionSlerp } from '@danielsimonjr/mathts-functions';
import { bodyPose } from '../collision/pose';
import { add, scale, sub, cross, length } from '../collision/vector';
import { snapshot, restore } from '../world/snapshot';
import {
  commitAncfShell,
  forkAncfShell,
  initialAncfContacts,
  stepCoupledAncfShell,
  type AncfShellCoupling,
  type AncfShellCouplingOptions,
  type AncfShellCouplingReport,
} from './ancf-shell-coupling';
import type { AncfShellContactPoint } from './ancf-shell-contact';
import { scalar } from './common';
import { InvalidDeformation, NewtonFailure } from './nonlinear';
import { ProbeCouplingFailure } from './probe-coupling';
import { UnresolvedSweep } from './shell-distance';
import { SparseSolveError } from './sparse-solver';

/** Fixed-step coupling settings plus bounds for adaptive impact localization. */
export interface AncfShellImpactOptions extends AncfShellCouplingOptions {
  /** Maximum free-flight step in seconds. Defaults to the requested interval. */
  readonly maxStep?: number;
  /** Maximum step in contact. Defaults to the smaller of maxStep and dt/32. */
  readonly contactStep?: number;
  /** Maximum time bracket for a change of patch activity. Defaults to contactStep/32. */
  readonly eventTolerance?: number;
  /** Optional maximum change in a patch's positive penetration per step, in metres. */
  readonly maxDepthChange?: number;
  /** Minimum permitted subdivision, in seconds. */
  readonly minStep?: number;
  /** Combined budget for accepted and rejected steps. Default 4096. */
  readonly maxAttempts?: number;
}
export interface AncfShellImpactEvent {
  type: 'begin' | 'end';
  /** Elapsed seconds bracketing this transition on the accepted trajectory. */
  lower: number;
  upper: number;
  /** The active endpoint of the bracket. */
  point: AncfShellContactPoint;
}
export interface AncfShellPatchImpulse {
  sphere: number;
  patch?: number;
  /** Linear impulse and angular impulse about the world origin on this sphere. */
  linear: number[];
  angular: number[];
  normalImpulse: number;
  peakNormalForce: number;
  peakDepth: number;
}
export interface AncfShellBodyImpulse {
  body: BodyHandle;
  /** Integral of contact force in world coordinates. */
  linear: number[];
  /** Integral of the torque about the instantaneous rigid mass center. */
  spin: number[];
  peakForce: number;
}
export interface AncfShellImpactReport {
  accepted: number;
  rejected: number;
  /** Rejected attempts that could not certify swept clearance. */
  sweepFailures: number;
  /** Other failed implicit solves or inadmissible trial states. */
  solverFailures: number;
  /** Accepted substep durations in seconds, in integration order. */
  steps: number[];
  events: AncfShellImpactEvent[];
  /** Maximum simultaneous active patches, including unbound spheres. */
  maxContacts: number;
  bodies: AncfShellBodyImpulse[];
  patches: AncfShellPatchImpulse[];
  /** Integrated shell contact dissipation, in joules. */
  frictionLoss: number;
  dampingLoss: number;
  /** Coupled endpoint loads and contacts of the last accepted step only. */
  last: AncfShellCouplingReport;
}
/** A failed interval leaves both systems at their original state. */
export class AncfShellImpactError extends RangeError {
  constructor(
    readonly reason: 'minimum-step' | 'attempt-limit' | 'no-progress',
    readonly accepted: number,
    readonly rejected: number,
    readonly elapsed: number,
    cause?: unknown
  ) {
    super(
      'ANCF impact subdivision failed (' +
        reason +
        ') after ' +
        accepted +
        ' accepted and ' +
        rejected +
        ' rejected steps',
      { cause }
    );
    this.name = 'AncfShellImpactError';
  }
}

type Coupling = AncfShellCoupling;
type Point = AncfShellContactPoint;
const key = (p: Point) => p.sphere + '/' + (p.patch ?? 0);
const index = (points: Point[]) => new Map(points.map((p) => [key(p), p]));

// Only accepted trials advance the reference for subsequent substeps.
// Loads span the whole interval. Interpolate targets from the original
// poses so the motion does not depend on the sequence of rejected trials.
function trialAt(initial: Coupling, current: Coupling, fraction: number) {
  const { bindings } = initial;
  const world = structuredClone(current.world);
  const { force, torque } = initial.world.bodies.fields;
  world.bodies.fields.force.set(force);
  world.bodies.fields.torque.set(torque);
  if (initial.world.targets) {
    world.targets = new Map();
    for (const [body, target] of initial.world.targets) {
      if (fraction === 1 || world.bodies.disabled?.has(body)) {
        world.targets.set(body, structuredClone(target));
        continue;
      }
      const pose = bodyPose(initial.world, body);
      world.targets.set(body, {
        position: add(pose.position, scale(sub(target.position, pose.position), fraction)),
        rotation: quaternionSlerp([...pose.rotation], target.rotation, fraction),
      });
    }
  }
  const shell = forkAncfShell(current.shell);
  const from = initial.shell.displacement,
    to = initial.shell.prescribed;
  shell.prescribed.set(to);
  if (fraction < 1) {
    const fixed = new Uint8Array(to.length).fill(1);
    for (const i of shell.free) fixed[i] = 0;
    for (let i = 0; i < fixed.length; i++)
      if (fixed[i]) shell.prescribed[i] = (1 - fraction) * from[i]! + fraction * to[i]!;
  }
  return { world, shell, bindings };
}
function impulse(total: number[], load: number[], h: number) {
  const next = add(total, scale(load, h));
  if (!next.every(Number.isFinite)) throw new RangeError('Non-finite ANCF contact impulse');
  return next;
}
function recordPatch(patches: Map<string, AncfShellPatchImpulse>, p: Point, h: number) {
  const id = key(p);
  const hit = patches.get(id) ?? {
    sphere: p.sphere,
    ...(p.patch !== undefined && { patch: p.patch }),
    linear: [0, 0, 0],
    angular: [0, 0, 0],
    normalImpulse: 0,
    peakDepth: 0,
    peakNormalForce: 0,
  };
  hit.linear = impulse(hit.linear, p.force, h);
  hit.angular = impulse(hit.angular, cross(p.point, p.force), h);
  hit.normalImpulse = scalar(
    'normal impulse',
    hit.normalImpulse + h * p.normalForce,
    'nonNegative'
  );
  hit.peakDepth = Math.max(hit.peakDepth, p.depth);
  hit.peakNormalForce = Math.max(hit.peakNormalForce, p.normalForce);
  patches.set(id, hit);
}

/** Advance a complete interval, subdividing missed sweeps, geometric contact
 * transitions, large depth changes and failed implicit trials. The controller
 * localizes compliant impacts and does not apply a separate restitution impulse. */
export function stepAdaptiveCoupledAncfShell(
  c: AncfShellCoupling,
  dt: number,
  options: AncfShellImpactOptions = {}
): AncfShellImpactReport {
  scalar('interval', dt);
  const {
    maxStep = dt,
    contactStep = Math.min(maxStep, dt / 32),
    eventTolerance = contactStep / 32,
    maxDepthChange,
    minStep = Math.min(dt * 2 ** -24, eventTolerance),
    maxAttempts = 4096,
    ...solver
  } = options;
  scalar('maxStep', maxStep);
  scalar('contactStep', contactStep);
  scalar('eventTolerance', eventTolerance);
  scalar('minStep', minStep);
  if (maxDepthChange !== undefined) scalar('maxDepthChange', maxDepthChange);
  if (
    !Number.isSafeInteger(maxAttempts) ||
    maxAttempts < 1 ||
    minStep > Math.min(dt, eventTolerance, maxStep, contactStep)
  )
    throw new RangeError('Invalid ANCF shell impact step limits');
  const { world, shell, bindings } = c;
  scalar('time', world.time + dt);
  scalar('time', shell.time + dt);
  if (shell.sphereContact?.shearStiffness)
    throw new RangeError('Use shearDamping for adaptive ANCF shell impacts');
  for (const { body } of bindings) {
    const target = world.targets?.get(body);
    if (target && !world.bodies.disabled?.has(body)) {
      const q = bodyPose(world, body).rotation;
      if (Math.abs(q.reduce((a, x, i) => a + x * target.rotation[i]!, 0)) <= 5e-13)
        throw new RangeError('Ambiguous half turn in ANCF shell coupling target');
    }
  }
  const steps: number[] = [],
    events: AncfShellImpactEvent[] = [];
  const bodies = [...new Set(bindings.map((b) => b.body))].map((body) => ({
    body,
    linear: [0, 0, 0],
    spin: [0, 0, 0],
    peakForce: 0,
  }));
  const patches = new Map<string, AncfShellPatchImpulse>();
  let current = c,
    prior = index(initialAncfContacts(c)),
    maxContacts = prior.size;
  let t = 0,
    next = maxStep,
    rejected = 0,
    sweepFailures = 0,
    solverFailures = 0;
  let frictionLoss = 0,
    dampingLoss = 0,
    last: AncfShellCouplingReport | undefined;
  let fault: unknown;
  function fail(reason: AncfShellImpactError['reason']): never {
    throw new AncfShellImpactError(reason, steps.length, rejected, t, fault);
  }
  function refine(h: number) {
    rejected++;
    if (h <= minStep || next <= minStep) fail('minimum-step');
    // Try the permitted minimum before giving up if bisection undershoots it.
    next = Math.max(minStep, h / 2);
  }
  while (t < dt) {
    if (steps.length + rejected >= maxAttempts) fail('attempt-limit');
    const remaining = dt - t;
    const limit = Math.min(next, maxStep, prior.size ? contactStep : maxStep);
    let h = Math.min(remaining, limit);
    // Avoid a near-zero remainder caused by roundoff on a uniform schedule.
    if (remaining - h <= Math.min(16 * Number.EPSILON * dt, 1e-6 * h)) h = remaining;
    else if (remaining - h < minStep) h = remaining / 2;
    if (h < minStep) fail('minimum-step');
    const end = h === remaining ? dt : t + h;
    if (
      end <= t ||
      current.world.time + h <= current.world.time ||
      current.shell.time + h <= current.shell.time
    )
      fail('no-progress');
    const trial = trialAt(c, current, end / dt);
    let result: AncfShellCouplingReport;
    try {
      result = stepCoupledAncfShell(trial, h, solver);
    } catch (e) {
      if (e instanceof UnresolvedSweep) sweepFailures++;
      else if (
        e instanceof InvalidDeformation ||
        e instanceof NewtonFailure ||
        e instanceof ProbeCouplingFailure ||
        e instanceof SparseSolveError
      )
        solverFailures++;
      else throw e;
      fault = e;
      refine(h);
      continue;
    }
    const active = index(result.points);
    const changes: AncfShellImpactEvent[] = [];
    let depthChange = 0;
    for (const [id, p] of prior) {
      const q = active.get(id);
      depthChange = Math.max(depthChange, Math.abs(p.depth - (q?.depth ?? 0)));
      if (!q) changes.push({ type: 'end', lower: t, upper: end, point: p });
    }
    for (const [id, p] of active)
      if (!prior.has(id)) {
        depthChange = Math.max(depthChange, p.depth);
        changes.push({ type: 'begin', lower: t, upper: end, point: p });
      }
    fault = undefined;
    if (
      (changes.length && h > Math.min(contactStep, eventTolerance)) ||
      (maxDepthChange !== undefined && depthChange > maxDepthChange)
    ) {
      refine(h);
      continue;
    }
    current = trial;
    prior = active;
    last = result;
    t = end;
    next = 2 * h;
    steps.push(h);
    for (const event of changes) events.push(event);
    maxContacts = Math.max(maxContacts, active.size);
    for (const [i, load] of result.loads.entries()) {
      const entry = bodies[i]!;
      entry.linear = impulse(entry.linear, load.force, h);
      entry.spin = impulse(entry.spin, load.torque, h);
      entry.peakForce = Math.max(entry.peakForce, length(load.force));
    }
    for (const p of result.points) recordPatch(patches, p, h);
    frictionLoss = scalar('friction loss', frictionLoss + h * result.frictionPower, 'nonNegative');
    dampingLoss = scalar('damping loss', dampingLoss + h * result.dampingPower, 'nonNegative');
  }
  // Publish only after all slices and their diagnostics have succeeded.
  current.world.time = world.time + dt;
  current.shell.time = shell.time + dt;
  restore(world, snapshot(current.world));
  commitAncfShell(shell, current.shell);
  return {
    accepted: steps.length,
    rejected,
    sweepFailures,
    solverFailures,
    steps,
    events,
    maxContacts,
    bodies,
    patches: [...patches.values()],
    frictionLoss,
    dampingLoss,
    last: last!,
  };
}
