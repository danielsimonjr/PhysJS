/** Two-way coupling of spatial finite elements and a 3D PhysJS rigid world. */
import type { BodyHandle, World } from '@danielsimonjr/physjs-core';
import { quaternionMultiply } from '@danielsimonjr/mathts-functions';
import { pointToLocal, pointToWorld } from '../collision/pose';
import { add, cross, sub, length } from '../collision/vector';
import { coupleProbes } from './probe-coupling';
import { rotationVector } from '../multibody/spherical';
import { getAngularVelocity, getPosition } from '../world/bodies';
import { originPose } from '../world/mass-frame';
import { fields } from './common';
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
  const { newton = {} } = options;
  fields('shell coupling Newton options', newton, [
    'absoluteTolerance',
    'relativeTolerance',
    'maxIterations',
    ...(shell.type === 'sparse-spatial-shell' ? ['linear'] : []),
  ]);
  const bound = new Map(bindings.map((b) => [b.node, b.body]));
  return coupleProbes('shell', world, bindings, dt, options, (w, active, byBody) => {
    const s = structuredClone(shell);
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
    for (const p of s.lastSphereContact!.points) {
      const body = bound.get(p.node);
      if (body === undefined) continue;
      const load = byBody.get(body)!;
      const moment = cross(sub(p.spine?.position ?? p.center, getPosition(w, body)), p.force);
      load.force = add(load.force, p.force);
      load.torque = add(load.torque, p.shear ? add(moment, p.shear.sourceMoment) : moment);
    }
    return () => commit(shell, s);
  });
}
