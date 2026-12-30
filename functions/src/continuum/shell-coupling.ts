/** Two-way coupling of spatial finite elements and a 3D PhysJS rigid world. */
import type { BodyHandle, World } from '@danielsimonjr/physjs-core';
import { quaternionMultiply } from '@danielsimonjr/mathts-functions';
import { pointToLocal, pointToWorld } from '../collision/pose';
import { add, cross, sub, length } from '../collision/vector';
import { applyForce, applyTorque } from '../dynamics/loads';
import { rotationVector } from '../multibody/spherical';
import { getAngularVelocity, getBodyType, getPosition, isBodyEnabled } from '../world/bodies';
import { originPose } from '../world/mass-frame';
import { snapshot, restore } from '../world/snapshot';
import { step } from '../world/step';
import { fields, scalar } from './common';
import {
  stepSparseSpatialShell,
  stepSpatialShell,
  type SpatialShell,
  type SparseSpatialShell,
} from './spatial-shell';
import type { SparseSpatialSolverOptions } from './spatial-linear';

type Model = SpatialShell | SparseSpatialShell;

/** An existing massless, fully fixed sphere node carried by a rigid body. */
export interface ShellBinding {
  readonly node: number;
  readonly body: BodyHandle;
}

/** Fixed offsets are measured in the authored body frame when bound. */
export interface ShellCoupling {
  readonly world: World;
  readonly shell: Model;
  readonly bindings: readonly (ShellBinding & {
    readonly offset: readonly number[];
    readonly rotation: readonly number[];
  })[];
}

export interface ShellCouplingOptions {
  /** Force iteration controls. Defaults to 24 passes and relaxation 1. */
  readonly maxIterations?: number;
  readonly relaxation?: number;
  /** Relative tolerance and absolute floors in N and N m. */
  readonly relativeTolerance?: number;
  readonly forceTolerance?: number;
  readonly torqueTolerance?: number;
  /** Inner shell solve options. Use linear only for sparse shells. */
  readonly newton?: Omit<SparseSpatialSolverOptions, 'steps'>;
}

export interface ShellBodyLoad {
  body: BodyHandle;
  /** World force and torque about the current mass center. */
  force: number[];
  torque: number[];
}

export interface ShellCouplingReport {
  iterations: number;
  /** Largest force and torque mismatch on dynamic bodies, N and N m. */
  forceResidual: number;
  torqueResidual: number;
  /** One contact resultant per body, including fixed and kinematic bodies. */
  loads: ShellBodyLoad[];
}

/** Capture sphere probe positions and orientations relative to their bodies. */
export function createShellCoupling(
  world: World,
  shell: Model,
  bindings: readonly ShellBinding[]
): ShellCoupling {
  if (world.dims !== 3 || !shell.sphereContact)
    throw new RangeError('Expected a 3D world and a sphere contact shell');
  if (!Array.isArray(bindings) || !bindings.length)
    throw new TypeError('Expected shell sphere bindings');
  const available = new Set(shell.sphereContact.spheres.map((p) => p.node));
  const bound = Array.from(bindings, (input: ShellBinding) => {
    fields('shell binding', input, ['node', 'body']);
    const { node, body } = input;
    if (!available.delete(node) || shell.mass[6 * node] !== 0)
      throw new RangeError('Expected a distinct massless fixed shell sphere node');
    const origin = originPose(world, body);
    const p = [0, 1, 2].map((k) => shell.rest[3 * node + k]! + shell.displacement[3 * node + k]!);
    const q = Array.from(shell.rotation.subarray(4 * node, 4 * node + 4));
    return {
      node,
      body,
      offset: pointToLocal(origin, p),
      rotation: quaternionMultiply([...origin.inverse], q),
    };
  });
  return { world, shell, bindings: bound };
}

function commit(shell: Model, trial: Model) {
  for (const key of [
    'displacement',
    'rotation',
    'velocity',
    'reaction',
    'prescribed',
    'previousTarget',
    'previousLoad',
    'previousTorque',
    'previousPressure',
    'separationHistory',
    'plasticHistory',
    'slidingHistory',
  ] as const)
    shell[key].set(trial[key]);
  if (trial.lastSphereContact) shell.lastSphereContact = trial.lastSphereContact;
  if (trial.lastContact) shell.lastContact = trial.lastContact;
  shell.time = trial.time;
}

/** Solve world loads and shell motion together over one step. Only a
 * converged pair of trials updates the two states and their clocks. */
export function stepCoupledShell(
  coupling: ShellCoupling,
  dt: number,
  options: ShellCouplingOptions = {}
): ShellCouplingReport {
  const { world, shell, bindings } = coupling;
  fields('shell coupling', options, [
    'maxIterations',
    'relativeTolerance',
    'forceTolerance',
    'torqueTolerance',
    'relaxation',
    'newton',
  ]);
  const {
    maxIterations = 24,
    relativeTolerance = 1e-7,
    forceTolerance = 1e-7,
    torqueTolerance = 1e-8,
    relaxation = 1,
    newton = {},
  } = options;
  scalar('dt', dt);
  if (
    !Number.isSafeInteger(maxIterations) ||
    maxIterations <= 0 ||
    scalar('relaxation', relaxation) > 1 ||
    scalar('relativeTolerance', relativeTolerance, 'nonNegative') >= 1
  )
    throw new RangeError('Invalid shell coupling iteration controls');
  scalar('forceTolerance', forceTolerance);
  scalar('torqueTolerance', torqueTolerance);
  fields('shell coupling Newton options', newton, [
    'absoluteTolerance',
    'relativeTolerance',
    'maxIterations',
    ...(shell.type === 'sparse-spatial-shell' ? ['linear'] : []),
  ]);
  const bound = new Map(bindings.map((b) => [b.node, b.body]));
  const bodies = [...new Set(bindings.map((b) => b.body))];
  const active = new Set(bodies.filter((body) => isBodyEnabled(world, body)));
  const dynamic = new Set(
    bodies.filter((body) => active.has(body) && getBodyType(world, body) === 'dynamic')
  );
  const zero = () => bodies.map((body) => ({ body, force: [0, 0, 0], torque: [0, 0, 0] }));
  const guess = zero();
  for (let iteration = 1; iteration <= maxIterations; iteration++) {
    // Start every pass with the same unconsumed loads, support targets
    // and histories. Never integrate an unsuccessful iterate forward.
    const w = structuredClone(world),
      s = structuredClone(shell);
    for (const { body, force, torque } of guess)
      if (dynamic.has(body)) {
        if (force.some(Boolean)) applyForce(w, body, force);
        if (torque.some(Boolean)) applyTorque(w, body, torque);
      }
    step(w, dt);
    for (const { node, body, offset, rotation } of bindings) {
      const pose = originPose(w, body);
      const center = pointToWorld(pose, offset);
      const orientation = quaternionMultiply([...pose.rotation], [...rotation]);
      // Kinematic target velocities reset at the endpoint. Check the
      // quaternion increment itself for an ambiguous half turn as well.
      const halfAngleCosine = orientation.reduce(
        (sum, value, j) => sum + value * shell.rotation[4 * node + j]!,
        0
      );
      if (
        active.has(body) &&
        (Math.abs(halfAngleCosine) < 1e-12 || dt * length(getAngularVelocity(w, body)) >= Math.PI)
      )
        throw new RangeError('Reduce the shell coupling angular step');
      const turn = rotationVector(orientation);
      for (let k = 0; k < 3; k++) s.prescribed[6 * node + k] = center[k]! - s.rest[3 * node + k]!;
      s.prescribed.set(turn, 6 * node + 3);
      // A single endpoint solve has no interpolation of the target.
      // Use its principal branch even when it wrapped at pi. The actual
      // motion is computed from the accepted and trial quaternions.
      s.previousTarget.set(turn, 6 * node + 3);
    }
    const probes = s.sphereContact!.spheres;
    for (const probe of probes) {
      const body = bound.get(probe.node);
      if (body !== undefined && !active.has(body))
        Object.assign(probe, { exclude: s.elements.map((_, i) => i) });
    }
    if (s.type === 'spatial-shell') stepSpatialShell(s, dt, newton);
    else stepSparseSpatialShell(s, dt, newton);
    const loads = zero();
    const byBody = new Map(loads.map((load) => [load.body, load]));
    for (const p of s.lastSphereContact!.points) {
      const body = bound.get(p.node);
      if (body === undefined) continue;
      const load = byBody.get(body)!;
      const moment = cross(sub(p.spine?.position ?? p.center, getPosition(w, body)), p.force);
      load.force = add(load.force, p.force);
      load.torque = add(load.torque, p.shear ? add(moment, p.shear.sourceMoment) : moment);
      if (![...load.force, ...load.torque].every(Number.isFinite))
        throw new RangeError('Non-finite shell body load');
    }
    let forceResidual = 0,
      torqueResidual = 0,
      converged = true;
    for (const [i, load] of loads.entries())
      if (dynamic.has(load.body)) {
        for (const key of ['force', 'torque'] as const) {
          const old = guess[i]![key],
            value = load[key],
            residual = length(sub(value, old));
          const tolerance = key === 'force' ? forceTolerance : torqueTolerance;
          if (key === 'force') forceResidual = Math.max(forceResidual, residual);
          else torqueResidual = Math.max(torqueResidual, residual);
          if (residual > tolerance + relativeTolerance * Math.max(length(value), length(old)))
            converged = false;
          for (let k = 0; k < 3; k++) old[k]! += relaxation * (value[k]! - old[k]!);
        }
      }
    if (converged) {
      restore(world, snapshot(w));
      commit(shell, s);
      return { iterations: iteration, forceResidual, torqueResidual, loads };
    }
  }
  throw new RangeError('Shell coupling did not converge. Reduce the time step or use relaxation.');
}
