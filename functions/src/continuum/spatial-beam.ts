import {
  quaternionConjugate,
  quaternionMultiply,
  quaternionRotate,
  lusolve,
} from '@danielsimonjr/mathts-functions';
import { advanceOrientation, rotationVector } from '../multibody/spherical';
import { readValue } from '../world/validate';
import { fields, finite, scalar, vector } from './common';
import { InvalidDeformation, NewtonFailure } from './nonlinear';
import { beamGeometry } from './beam-geometry';
import type { BeamElement, FrameNode } from './frame';
import type { SolidSolverOptions, SolidSolveResult } from './solid';
import { spatialElement, type SpatialMember, type SpatialMemberResult } from './spatial-element';

export type { SpatialMember, SpatialMemberResult } from './spatial-element';

export interface SpatialBeamNode extends Omit<FrameNode, 'inertia'> {
  /** Extra isotropic lumped rotary inertia in kg m². */
  readonly inertia?: number;
  /** World displacement and rotation vector target in m and rad, on fixed axes. */
  readonly prescribed?: readonly number[];
  /** Additional follower torque in the node frame, initially aligned with the world. */
  readonly localTorque?: readonly number[];
}

export interface SpatialBeamOptions {
  readonly nodes: readonly SpatialBeamNode[];
  readonly elements: readonly BeamElement[];
  readonly gravity?: readonly number[];
  /** Mass-proportional damping in 1/s. */
  readonly damping?: number;
}

export interface SpatialBeam {
  readonly type: 'spatial-beam';
  /** xyz triples in metres. */
  readonly rest: Float64Array;
  readonly displacement: Float64Array;
  /** World rotations relative to the reference geometry, scalar-first unit quaternions. */
  readonly rotation: Float64Array;
  readonly elements: readonly SpatialMember[];
  /** World linear and angular components, six per node. */
  readonly mass: Float64Array;
  readonly velocity: Float64Array;
  readonly load: Float64Array;
  readonly previousLoad: Float64Array;
  /** Three follower torque components per node. */
  readonly localTorque: Float64Array;
  readonly previousTorque: Float64Array;
  readonly reaction: Float64Array;
  readonly prescribed: Float64Array;
  readonly previousTarget: Float64Array;
  readonly free: readonly number[];
  readonly damping: number;
  time: number;
}

export interface SpatialBeamResponse {
  readonly elastic: number;
  readonly kinetic: number;
  readonly internal: Float64Array;
  /** Derivative of world forces and moments with respect to spatial increments. */
  readonly tangent: number[][];
  readonly elements: SpatialMemberResult[];
}

function six(name: string, v: unknown) {
  return readValue(name, v, { components: 6, rule: 'finite' });
}

export function createSpatialBeam(options: SpatialBeamOptions): SpatialBeam {
  fields('spatial beam', options, ['nodes', 'elements', 'gravity', 'damping']);
  const { nodes, elements } = options;
  if (!Array.isArray(nodes) || nodes.length < 2 || nodes.length > 256)
    throw new RangeError('Dense spatial beam solver requires 2 to 256 nodes');
  if (!Array.isArray(elements) || !elements.length)
    throw new RangeError('Expected spatial beam elements');
  const g = options.gravity === undefined ? [0, 0, 0] : vector('gravity', options.gravity);
  const damping =
    options.damping === undefined ? 0 : scalar('damping', options.damping, 'nonNegative');
  const n = nodes.length * 6;
  const rest = new Float64Array(n / 2),
    rotation = new Float64Array(nodes.length * 4),
    mass = new Float64Array(n),
    load = new Float64Array(n),
    localTorque = new Float64Array(n / 2),
    prescribed = new Float64Array(n);
  const points: number[][] = [],
    free: number[] = [];
  for (const [a, node] of nodes.entries()) {
    fields('spatial beam node', node, [
      'position',
      'localTorque',
      'fixed',
      'load',
      'prescribed',
      'mass',
      'inertia',
    ]);
    const p = vector('position', node.position);
    points.push(p);
    rest.set(p, 3 * a);
    rotation[4 * a] = 1;
    if (
      node.fixed !== undefined &&
      (!Array.isArray(node.fixed) ||
        node.fixed.length !== 6 ||
        !Array.from(node.fixed).every((v) => typeof v === 'boolean'))
    )
      throw new TypeError('Expected six fixed flags');
    if (node.localTorque !== undefined)
      localTorque.set(vector('localTorque', node.localTorque), 3 * a);
    if (node.load !== undefined) load.set(six('load', node.load), 6 * a);
    if (node.prescribed !== undefined) prescribed.set(six('prescribed', node.prescribed), 6 * a);
    const m = node.mass === undefined ? 0 : scalar('mass', node.mass, 'nonNegative');
    const j = node.inertia === undefined ? 0 : scalar('inertia', node.inertia, 'nonNegative');
    mass.set([m, m, m, j, j, j], 6 * a);
    // A fixed spatial axis with two free rotations is nonholonomic.
    const locked = node.fixed?.slice(3).filter(Boolean).length ?? 0;
    if (locked === 1) throw new RangeError('Use fully fixed, free or single-axis hinge rotations');
    if (locked === 2 && prescribed.subarray(6 * a + 3, 6 * a + 6).some(Boolean))
      throw new RangeError('Use a fixed node to prescribe rotations');
    for (let k = 0; k < 6; k++) {
      if (node.fixed?.[k]) continue;
      if (prescribed[6 * a + k]) throw new RangeError('Prescribed motion requires fixed axes');
      free.push(6 * a + k);
    }
  }
  const members: SpatialMember[] = [];
  for (const beam of elements) {
    const { ids, edge, length, basis } = beamGeometry(beam, points);
    const { young, shear, area, iy, iz, torsion, density } = beam;
    const stiffness = [young * area, shear * torsion, young * iy, young * iz].map((v) =>
      scalar('section stiffness', v / length)
    );
    members.push({ nodes: [...ids], chord: edge, axes: basis, length, stiffness });
    for (const i of ids)
      for (let k = 0; k < 6; k++)
        mass[6 * i + k]! += 0.5 * density * length * (k < 3 ? area : iy + iz);
  }
  if (!mass.every((v) => v > 0 && Number.isFinite(v)))
    throw new RangeError('Expected mass and inertia at each spatial node');
  for (let k = 0; k < n; k++) if (k % 6 < 3) load[k]! += mass[k]! * g[k % 6]!;
  return {
    type: 'spatial-beam',
    rest,
    rotation,
    mass,
    load: finite(load),
    prescribed,
    damping,
    free,
    elements: members,
    localTorque,
    previousTorque: new Float64Array(n / 2),
    previousLoad: new Float64Array(n),
    previousTarget: new Float64Array(n),
    displacement: new Float64Array(rest.length),
    velocity: new Float64Array(n),
    reaction: new Float64Array(n),
    time: 0,
  };
}

function orientation(q: Float64Array, i: number) {
  return Array.from(q.subarray(4 * i, 4 * i + 4));
}

/** Principal rotation vector in world axes. The quaternion retains orientation across half turns. */
export function spatialBeamRotation(s: SpatialBeam, i: number): number[] {
  if (!Number.isInteger(i) || i < 0 || i >= s.rotation.length / 4)
    throw new RangeError('Invalid spatial node');
  return rotationVector(orientation(s.rotation, i));
}

export function spatialBeamResponse(
  s: SpatialBeam,
  displacement = s.displacement,
  rotation = s.rotation
): SpatialBeamResponse {
  const n = s.mass.length;
  if (displacement.length !== n / 2 || rotation.length * 3 !== n * 2)
    throw new RangeError('Invalid spatial beam state dimensions');
  finite(displacement);
  finite(rotation);
  for (let i = 0; i < rotation.length / 4; i++)
    if (Math.abs(Math.hypot(...orientation(rotation, i)) - 1) > 1e-10)
      throw new RangeError('Expected unit beam quaternions');
  const internal = new Float64Array(n),
    tangent = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  let elastic = 0;
  const elements: SpatialMemberResult[] = [];
  for (const e of s.elements) {
    const local = spatialElement(e, displacement, rotation);
    const dofs = Array.from({ length: 12 }, (_, i) => 6 * e.nodes[i < 6 ? 0 : 1]! + (i % 6));
    for (const [a, i] of dofs.entries()) {
      internal[i]! += local.result.endActions[a]!;
      for (const [b, j] of dofs.entries()) tangent[i]![j]! += local.tangent[a]![b]!;
    }
    elements.push(local.result);
    elastic += local.elastic;
  }
  const kinetic = s.velocity.reduce((sum, v, k) => sum + 0.5 * s.mass[k]! * v * v, 0);
  finite(internal);
  if (
    !Number.isFinite(elastic) ||
    !Number.isFinite(kinetic) ||
    !tangent.every((r) => r.every(Number.isFinite))
  )
    throw new RangeError('Non-finite spatial beam response');
  return { elastic, kinetic, internal, tangent, elements };
}

interface Pose {
  u: Float64Array;
  q: Float64Array;
}

function enforce(s: SpatialBeam, base: Pose, locked: Uint8Array, t: number) {
  const u = base.u.slice(),
    q = base.q.slice();
  const target = (i: number) => s.previousTarget[i]! * (1 - t) + s.prescribed[i]! * t;
  for (let i = 0; i < locked.length; i += 6) {
    for (let k = 0; k < 3; k++) if (locked[i + k]) u[i / 2 + k] = target(i + k);
    if (locked[i + 3] && locked[i + 4] && locked[i + 5]) {
      const r = [target(i + 3), target(i + 4), target(i + 5)];
      q.set(advanceOrientation([1, 0, 0, 0], r, 1), 4 * (i / 6));
    }
  }
  return { u, q };
}

function retract(p: Pose, delta: Float64Array, alpha: number) {
  const u = p.u.slice(),
    q = p.q.slice();
  for (let i = 0; i < delta.length; i += 6) {
    for (let k = 0; k < 3; k++) u[i / 2 + k]! += alpha * delta[i + k]!;
    const r = Array.from(delta.subarray(i + 3, i + 6));
    if (!r.some(Boolean)) continue;
    if (Math.hypot(...r) * alpha > Math.PI / 2)
      throw new InvalidDeformation('Excessive rotation increment');
    q.set(advanceOrientation(orientation(p.q, i / 6), r, alpha), 4 * (i / 6));
  }
  return { u, q };
}

// Left inverse Jacobian of the logarithm. This maps the instantaneous
// Newton rotation to a change in the total step rotation vector.
function rotationJacobian(r: number[]) {
  const angle = Math.hypot(...r);
  if (angle >= Math.PI - 1e-8) throw new InvalidDeformation('Reduce the angular time increment');
  const c =
    angle < 1e-4
      ? 1 / 12 + (angle * angle) / 720
      : (1 - (0.5 * angle) / Math.tan(0.5 * angle)) / (angle * angle);
  const m = r.map((x, i) => r.map((y, j) => (i === j ? 1 - c * angle * angle : 0) + c * x * y));
  for (let k = 0; k < 3; k++) {
    const i = (k + 1) % 3,
      j = (k + 2) % 3;
    m[i]![j]! += 0.5 * r[k]!;
    m[j]![i]! -= 0.5 * r[k]!;
  }
  return m;
}

function solve(s: SpatialBeam, options: SolidSolverOptions, dt?: number): SolidSolveResult {
  fields('solver', options, ['steps', 'maxIterations', 'absoluteTolerance', 'relativeTolerance']);
  const {
    steps = 1,
    maxIterations = 30,
    absoluteTolerance = 1e-9,
    relativeTolerance = 1e-9,
  } = options;
  for (const x of [steps, maxIterations])
    if (!Number.isSafeInteger(x) || x < 1)
      throw new RangeError('Expected a positive iteration count');
  scalar('absoluteTolerance', absoluteTolerance, 'nonNegative');
  scalar('relativeTolerance', relativeTolerance, 'nonNegative');
  if (relativeTolerance >= 1) throw new RangeError('Expected relativeTolerance < 1');
  const h = dt === undefined ? 0 : scalar('time increment', dt / steps);
  const n = s.mass.length;
  const locked = new Uint8Array(n).fill(1);
  finite(s.load);
  finite(s.localTorque);
  finite(s.prescribed);
  finite(s.previousTarget);
  for (const i of s.free) {
    locked[i] = 0;
    if (s.prescribed[i]) throw new RangeError('Prescribed motion requires fixed axes');
  }
  for (let i = 3; i < n; i += 6) {
    const fixed = locked[i]! + locked[i + 1]! + locked[i + 2]!;
    if (fixed !== 3 && s.prescribed.subarray(i, i + 3).some(Boolean))
      throw new RangeError('Use a fixed node to prescribe rotations');
    const change = Math.hypot(
      ...[0, 1, 2].map((k) => s.prescribed[i + k]! - s.previousTarget[i + k]!)
    );
    if (change / steps >= Math.PI)
      throw new RangeError('Use smaller prescribed rotation increments');
  }
  let pose: Pose = { u: s.displacement.slice(), q: s.rotation.slice() };
  let velocity: Float64Array = h ? s.velocity.slice() : new Float64Array(n);
  const report = { iterations: 0, backtracks: 0, residual: 0 };
  const inertia = s.mass.map((m) => (h ? (m * (1 / h + s.damping)) / h : 0));
  finite(inertia);
  let reaction: Float64Array = new Float64Array(n);
  // A large imposed support motion must not silently change a member's twist
  // branch. Global rotations may turn many times across sufficiently fine elements.
  let previous = s.prescribed.some((v, i) => i % 6 >= 3 && v !== s.previousTarget[i])
    ? spatialBeamResponse(s).elements
    : undefined;
  function sameBranch(a: SpatialMemberResult[], b: SpatialMemberResult[]) {
    if (a.some((e, i) => Math.abs(e.twist - b[i]!.twist) >= Math.PI))
      throw new InvalidDeformation(
        'Excessive twist increment. Refine the mesh or the loading path.'
      );
  }
  for (let step = 1; step <= steps; step++) {
    const t = step / steps,
      base = pose;
    const applied = s.load.map((f, i) =>
      h ? f + (s.mass[i]! * velocity[i]!) / h : f * t + (1 - t) * s.previousLoad[i]!
    );
    const follower = h
      ? s.localTorque
      : s.localTorque.map((m, i) => m * t + (1 - t) * s.previousTorque[i]!);
    pose = enforce(s, base, locked, t);
    function evaluate(trial: Pose) {
      const { internal, tangent, elastic, elements } = spatialBeamResponse(s, trial.u, trial.q);
      const external = applied.slice();
      for (let i = 0; i < n; i += 6) {
        const m = Array.from(follower.subarray(i / 2, i / 2 + 3));
        if (!m.some(Boolean)) continue;
        const world = quaternionRotate(orientation(trial.q, i / 6), m);
        // The derivative of minus R M along a left rotation is [R M]×.
        for (let k = 0; k < 3; k++) {
          external[i + 3 + k]! += world[k]!;
          const j = i + 3 + ((k + 1) % 3),
            l = i + 3 + ((k + 2) % 3);
          tangent[j]![l]! -= world[k]!;
          tangent[l]![j]! += world[k]!;
        }
      }
      let potential = elastic;
      const motion = new Float64Array(n);
      if (h)
        for (let i = 0; i < n; i += 6) {
          const r = rotationVector(
            quaternionMultiply(
              orientation(trial.q, i / 6),
              quaternionConjugate(orientation(base.q, i / 6))
            )
          );
          const jacobian = rotationJacobian(r);
          for (let k = 0; k < 3; k++) {
            motion[i + k] = trial.u[i / 2 + k]! - base.u[i / 2 + k]!;
            tangent[i + k]![i + k]! += inertia[i + k]!;
            motion[i + 3 + k] = r[k]!;
            for (let j = 0; j < 3; j++)
              tangent[i + 3 + k]![i + 3 + j]! += inertia[i + 3 + k]! * jacobian[k]![j]!;
          }
        }
      for (let i = 0; i < n; i++) {
        internal[i]! += inertia[i]! * motion[i]! - external[i]!;
        potential += 0.5 * inertia[i]! * motion[i]! ** 2;
      }
      const residual = s.free.map((i) => internal[i]!);
      const norm = scalar('residual norm', Math.hypot(...residual), 'nonNegative');
      return { norm, residual, tangent, internal, motion, potential, external, elements };
    }
    let state = evaluate(pose);
    if (previous) sameBranch(previous, state.elements);
    const target = absoluteTolerance + relativeTolerance * state.norm;
    for (let iteration = 0; state.norm > target; iteration++) {
      if (iteration === maxIterations)
        throw new NewtonFailure('Spatial beam iteration limit exceeded');
      const matrix = s.free.map((i) => s.free.map((j) => state.tangent[i]![j]!));
      const rhs = state.residual.map((v) => -v);
      let direction: number[][];
      try {
        direction = lusolve(matrix, rhs) as number[][];
      } catch (cause) {
        throw new NewtonFailure('Singular spatial beam tangent', { cause });
      }
      const delta = new Float64Array(n);
      let slope = 0,
        work = 0;
      for (const [k, i] of s.free.entries()) {
        const x = direction[k]![0]!;
        delta[i] = x;
        slope += x * state.residual[k]!;
        work += x * state.external[i]!;
      }
      finite(delta);
      // A world moment has no scalar potential in three dimensions. Its work
      // along this particular geodesic trial is exactly M · (alpha * dtheta).
      let accepted = false;
      for (let alpha = 1; alpha >= 2 ** -20; alpha *= 0.5) {
        try {
          const trial = retract(pose, delta, alpha);
          const next = evaluate(trial);
          sameBranch(state.elements, next.elements);
          const descent =
            slope < 0 && next.potential - state.potential - alpha * work <= 1e-4 * alpha * slope;
          if (descent || next.norm <= (1 - 1e-4 * alpha) * state.norm) {
            state = next;
            pose = trial;
            accepted = true;
            report.iterations++;
            break;
          }
        } catch (error) {
          if (!(error instanceof InvalidDeformation)) throw error;
        }
        report.backtracks++;
      }
      if (!accepted) throw new NewtonFailure('Spatial beam line search failed');
    }
    previous = state.elements;
    if (h) velocity = state.motion.map((x) => x / h);
    report.residual = state.norm;
    reaction = state.internal;
    for (const i of s.free) reaction[i] = 0;
  }
  // Only commit after all requested load or time increments have converged.
  finite(velocity);
  finite(reaction);
  s.displacement.set(pose.u);
  s.rotation.set(pose.q);
  s.velocity.set(velocity);
  s.reaction.set(reaction);
  s.previousTarget.set(s.prescribed);
  s.previousLoad.set(s.load);
  s.previousTorque.set(s.localTorque);
  if (dt !== undefined) s.time += dt;
  return report;
}

export function solveSpatialBeam(
  s: SpatialBeam,
  options: SolidSolverOptions = {}
): SolidSolveResult {
  return solve(s, options);
}

/** Backward Euler with isotropic lumped node inertia and full spatial increments. */
export function stepSpatialBeam(
  s: SpatialBeam,
  dt: number,
  options: SolidSolverOptions = {}
): SolidSolveResult {
  scalar('dt', dt);
  scalar('time', s.time + dt);
  return solve(s, options, dt);
}
