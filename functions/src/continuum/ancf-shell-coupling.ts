/** Partitioned implicit coupling of gradient-based ANCF shells and rigid worlds. */
import type { BodyHandle, World } from '@danielsimonjr/physjs-core';
import { quaternionMultiply } from '@danielsimonjr/mathts-functions';
import { pointToLocal, pointToWorld } from '../collision/pose';
import { add, sub, scale, cross, length } from '../collision/vector';
import { rotationVector } from '../multibody/spherical';
import {
  getAngularVelocity,
  getBodyType,
  getLinearVelocity,
  getPosition,
  isBodyEnabled,
} from '../world/bodies';
import { originPose } from '../world/mass-frame';
import type { step } from '../world/step';
import { decodeEnvelope, encodeEnvelope, snapshot, restore } from '../world/snapshot';
import { shellJacobian, shellCoordinates } from './ancf-shell-element';
import { fields, finite, scalar, vector } from './common';
import {
  stepAncfShell,
  stepSparseAncfShell,
  type AncfShell,
  type SparseAncfShell,
} from './ancf-shell';
import { shellContact, type AncfShellContactPoint } from './ancf-shell-contact';
import { coupleProbes, ProbeCouplingFailure } from './probe-coupling';
import type { ShellCouplingOptions, ShellCouplingReport } from './shell-coupling';

type Model = AncfShell | SparseAncfShell;
export interface AncfShellBinding {
  /** Index into sphereContact.spheres. The probe must be massless. */
  readonly sphere: number;
  readonly body: BodyHandle;
}
type Bound = AncfShellBinding & {
  /** Center of the sphere in the original authored body frame. */
  readonly offset: readonly number[];
};
export interface AncfShellCoupling {
  readonly world: World;
  readonly shell: Model;
  readonly bindings: readonly Bound[];
}
export interface AncfShellCouplingOptions extends ShellCouplingOptions {
  /** Use step (default) or createWasmStepper() for each private rigid trial. */
  readonly advance?: typeof step;
}
export interface AncfShellCouplingReport extends ShellCouplingReport {
  /** Contacts on the accepted shell, including any unbound spheres. */
  points: AncfShellContactPoint[];
  pressureEnergy: number;
  frictionPower: number;
  dampingPower: number;
}

function bind(
  world: World,
  shell: Model,
  bindings: readonly AncfShellBinding[],
  saved = false
): AncfShellCoupling {
  const config = shell.sphereContact;
  if (
    world.dims !== 3 ||
    !config ||
    (shell.type !== 'ancf-shell' && shell.type !== 'sparse-ancf-shell')
  )
    throw new RangeError('Expected a 3D World and ANCF shell with sphere probes');
  if (!Array.isArray(bindings) || !bindings.length)
    throw new RangeError('Expected ANCF shell sphere bindings');
  const available = new Set(config.spheres.keys());
  const bound = Array.from(bindings, (b: AncfShellBinding) => {
    fields('ANCF shell binding', b, saved ? ['body', 'sphere', 'offset'] : ['body', 'sphere']);
    const { body, sphere } = b;
    const p = config.spheres[sphere];
    if (!available.delete(sphere) || !p || p.mass !== 0 || !p.fixed.every(Boolean))
      throw new RangeError('Expected distinct massless ANCF sphere indices');
    const pose = originPose(world, body);
    const center = p.center.map((x, j) => x + shell.displacement[p.dof + j]!);
    const offset = vector(
      'binding offset',
      saved ? (b as Bound).offset : pointToLocal(pose, center)
    );
    return Object.freeze({ body, sphere, offset: Object.freeze(offset) });
  });
  return Object.freeze({ world, shell, bindings: Object.freeze(bound) });
}

/** Bind each listed massless probe by its current center. Several probes
 * may share one body. The rigid world supplies their mass and inertia. */
export function createAncfShellCoupling(
  world: World,
  shell: Model,
  bindings: readonly AncfShellBinding[]
): AncfShellCoupling {
  return bind(world, shell, bindings);
}

const stateKeys = [
  'displacement',
  'velocity',
  'reaction',
  'prescribed',
  'previousLoad',
  'previousFollowerPressure',
  'previousSurfaceScale',
] as const;
type StateKey = (typeof stateKeys)[number];

/** Copy mutable stepping coordinates while sharing the reference assembly and loads. */
export function forkAncfShell(s: Model): Model {
  const state = Object.fromEntries(stateKeys.map((k) => [k, s[k].slice()])) as Record<
    StateKey,
    Float64Array
  >;
  return { ...s, ...state };
}
export function commitAncfShell(s: Model, trial: Model) {
  for (const k of stateKeys) s[k].set(trial[k]);
  s.time = trial.time;
}

// The mass center moves on a segment. Its offset rotates on a circular
// arc. The panel controls are expressed relative to the sphere center,
// hence the negative sign on the radial midpoint correction.
function offsetArc(arm: number[], turn: number[]) {
  const angle = length(turn);
  if (!angle) return;
  const axis = scale(turn, 1 / angle),
    tangent = cross(axis, arm);
  const radial = cross(tangent, axis);
  const acceleration = angle * angle * length(radial);
  if (!acceleration) return;
  return {
    acceleration,
    correction(t: number, h: number) {
      const r = add(scale(radial, Math.cos(angle * t)), scale(tangent, Math.sin(angle * t)));
      return scale(r, -2 * Math.sin((angle * h) / 4) ** 2);
    },
  };
}

// Clone only state changed by a trial, keeping the MathTS CSR prototype.
function trialModel(c: AncfShellCoupling, w: World, active: Set<BodyHandle>, dt?: number) {
  const { world, shell, bindings } = c;
  const config = shell.sphereContact!;
  const state = forkAncfShell(shell);
  const spheres = config.spheres.slice();
  for (const { body, sphere, offset } of bindings) {
    const p = spheres[sphere]!,
      i = p.dof;
    if (shell.load.subarray(i, i + 6).some((x) => x !== 0))
      throw new RangeError('Apply loads on a bound ANCF probe to its World body');
    const before = originPose(world, body),
      after = originPose(w, body);
    const end = pointToWorld(after, offset);
    const turn = rotationVector(quaternionMultiply([...after.rotation], [...before.inverse]));
    const moving = active.has(body);
    if (
      moving &&
      dt !== undefined &&
      (length(turn) >= Math.PI - 1e-12 || dt * length(getAngularVelocity(w, body)) >= Math.PI)
    )
      throw new ProbeCouplingFailure('Reduce the ANCF shell coupling angular step');
    // Probe coordinates follow the two accepted poses. A position-driven
    // body's target velocities are cleared when the rigid step finishes.
    const atStart = pointToWorld(before, offset);
    for (let k = 0; k < 3; k++) {
      state.displacement[i + k] = atStart[k]! - p.center[k]!;
      state.prescribed[i + k] = end[k]! - p.center[k]!;
      state.prescribed[i + 3 + k] = shell.displacement[i + 3 + k]! + turn[k]!;
    }
    const twist = new Float64Array(6);
    const type = getBodyType(w, body);
    if (moving && dt !== undefined && type !== 'static') {
      const center = getPosition(w, body),
        target = type === 'kinematic-position';
      const omega = target ? scale(turn, 1 / dt) : getAngularVelocity(w, body);
      const velocity = target
        ? scale(sub(center, getPosition(world, body)), 1 / dt)
        : getLinearVelocity(w, body);
      twist.set(add(velocity, cross(omega, sub(end, center))));
      twist.set(omega, 3);
      finite(twist);
    }
    const arc = moving && offsetArc(sub(atStart, getPosition(world, body)), turn);
    spheres[sphere] = { ...p, twist, ...(arc && { arc }), patches: moving ? p.patches : [] };
  }
  return { ...state, sphereContact: { ...config, spheres } };
}

/** Geometric contact at the start of the interval, including edits to rigid poses. */
export function initialAncfContacts(c: AncfShellCoupling) {
  const active = new Set(c.bindings.map((b) => b.body).filter((b) => isBodyEnabled(c.world, b)));
  const s = trialModel(c, c.world, active);
  return shellContact(s, s.displacement, undefined, undefined).points;
}

/** Solve one coupled step. All passes start from the same state and only
 * the converged pair consumes applied loads, targets or solver history. */
export function stepCoupledAncfShell(
  c: AncfShellCoupling,
  dt: number,
  options: AncfShellCouplingOptions = {}
): AncfShellCouplingReport {
  const { shell, world, bindings } = c;
  const { advance, ...settings } = options;
  if (advance !== undefined && typeof advance !== 'function')
    throw new TypeError('Expected a World stepper');
  const { newton = {} } = settings;
  fields('ANCF shell coupling Newton options', newton, [
    'absoluteTolerance',
    'relativeTolerance',
    'maxIterations',
    ...(shell.type === 'sparse-ancf-shell' ? ['linear'] : []),
  ]);
  scalar('time', world.time + scalar('dt', dt));
  if (world.time + dt <= world.time || shell.time + dt <= shell.time)
    throw new RangeError('Coupling step is below clock resolution');
  const bodies = new Map(bindings.map((b) => [b.sphere, b.body]));
  let contact: ReturnType<typeof shellContact>;
  const report = coupleProbes(
    'shell',
    world,
    bindings,
    dt,
    settings,
    (w, active, byBody) => {
      if (w.time !== world.time + dt || w.steps !== world.steps + 1)
        throw new RangeError('Expected a single World step per ANCF coupling trial');
      const s = trialModel(c, w, active, dt);
      if (s.type === 'ancf-shell') stepAncfShell(s, dt, newton);
      else stepSparseAncfShell(s, dt, newton);
      for (const { sphere } of bindings) {
        const p = s.sphereContact.spheres[sphere]!;
        s.velocity.set(p.twist!, p.dof);
      }
      contact = shellContact(
        s,
        s.displacement,
        { velocity: s.velocity, inverseStep: 1 / dt },
        undefined
      );
      for (const p of contact.points) {
        const body = bodies.get(p.sphere);
        if (body === undefined) continue;
        const load = byBody.get(body)!;
        load.force = add(load.force, p.force);
        // Sum each center force and its free couple about the current mass
        // center, including offset bodies and simultaneous support patches.
        load.torque = add(
          load.torque,
          add(cross(sub(p.center, getPosition(w, body)), p.force), p.torque)
        );
      }
      return () => commitAncfShell(shell, s);
    },
    advance
  );
  const { points, pressureEnergy, frictionPower, dampingPower } = contact!;
  return { ...report, points, pressureEnergy, frictionPower, dampingPower };
}

const buffers = [...stateKeys, 'load', 'followerPressure', 'surfaceScale'] as const;
const version = 'PhysJS-ANCF-shell-World-1';
type Checkpoint = {
  version: typeof version;
  reference: string;
  time: number;
  world: Uint8Array;
  bindings: Bound[];
  state: Record<(typeof buffers)[number], Float64Array>;
};
// Only the immutable reference assembly is needed to verify compatibility.
// Exclude quadrature caches and factorization workspaces. The sparse and
// dense models use the same inertia, contact and material coordinates.
function reference(s: Model) {
  const panels = s.elements.map((e) => [
    e.nodes,
    e.lengthX,
    e.lengthY,
    e.midsurfaceOffset,
    e.layers,
    e.integration,
    e.formulation,
  ]);
  return JSON.stringify(
    [
      Array.from(s.rest),
      s.free,
      Array.from(s.mass),
      s.totalMass,
      s.damping,
      panels,
      ...(s.bricks
        ? [
            s.bricks.map((b) => [
              b.nodes,
              b.lengthX,
              b.lengthY,
              b.lengthZ,
              b.layers,
              b.integration,
              b.formulation,
            ]),
          ]
        : []),
      s.loadAssembly,
      s.surfaces,
      s.sphereContact,
    ],
    (_, v: unknown) =>
      v && typeof v === 'object' && !Array.isArray(v)
        ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)))
        : v
  );
}
function validateState(shell: Model, state: Checkpoint['state']) {
  fields('ANCF shell state', state, [...buffers]);
  for (const k of buffers) {
    const a = state[k];
    if (!(a instanceof Float64Array) || a.length !== shell[k].length)
      throw new RangeError('Incompatible ANCF shell checkpoint ' + k);
    finite(a);
  }
  for (const i of shell.free)
    if (state.prescribed[i])
      throw new RangeError('Prescribed motion on a free ANCF shell coordinate');
  for (const e of shell.bricks ?? shell.elements) {
    const u = shellCoordinates(state.displacement, e.dofs);
    shellJacobian(
      e,
      e.initial.map((p, i) => add(p, u[i]!)),
      e.depth,
      e.determinant
    );
  }
}

/** Exact local snapshot including rigid caches, pending targets, immutable
 * binding offsets, probe spin, support reactions and distributed loads. */
export function snapshotAncfShellCoupling(c: AncfShellCoupling): ArrayBuffer {
  const { world, shell, bindings } = c;
  for (const b of bindings) getBodyType(world, b.body);
  const state = Object.fromEntries(buffers.map((k) => [k, shell[k]])) as Checkpoint['state'];
  validateState(shell, state);
  return encodeEnvelope({
    version,
    world: new Uint8Array(snapshot(world)),
    bindings,
    reference: reference(shell),
    time: scalar('time', shell.time, 'nonNegative'),
    state,
  });
}

/** Restore a trusted local snapshot into a compatible World and ANCF shell.
 * Return the restored bindings, preserving offsets exactly across restarts. */
export function restoreAncfShellCoupling(
  world: World,
  shell: Model,
  bytes: Uint8Array | ArrayBuffer
): AncfShellCoupling {
  const c = decodeEnvelope(bytes) as Checkpoint;
  fields('ANCF shell checkpoint', c, [
    'version',
    'reference',
    'world',
    'bindings',
    'time',
    'state',
  ]);
  if (c.version !== version || c.reference !== reference(shell) || !(c.world instanceof Uint8Array))
    throw new RangeError('Incompatible ANCF shell coupling checkpoint');
  scalar('time', c.time, 'nonNegative');
  validateState(shell, c.state);
  const trial = structuredClone(world);
  restore(trial, c.world);
  const { bindings } = bind(trial, shell, c.bindings, true);
  restore(world, c.world);
  for (const k of buffers) shell[k].set(c.state[k]);
  shell.time = c.time;
  return Object.freeze({ world, shell, bindings });
}
