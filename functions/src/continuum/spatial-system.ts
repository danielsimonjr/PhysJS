import {
  quaternionConjugate,
  quaternionMultiply,
  quaternionRotate,
} from '@danielsimonjr/mathts-functions';
import {
  addMassCoupling,
  firstMoment,
  nodeMomentum,
  addRotaryInertia,
  rotaryMomentum,
} from './spatial-inertia';
import { advanceOrientation, rotationVector } from '../multibody/spherical';
import { readValue } from '../world/validate';
import { fields, finite, scalar, vector } from './common';
import { InvalidDeformation, NewtonFailure, residualNorm } from './nonlinear';
import {
  denseSystem,
  sparseSystem,
  type SpatialSystem,
  type SpatialAdd,
  type SparseSpatialSolverOptions,
  type SparseSpatialSolveResult,
  type SpatialLinearReport,
} from './spatial-linear';
import type { FrameNode } from './frame';
import type { SolidSolverOptions, SolidSolveResult } from './solid';

/** Node with spatial degrees of freedom. */
export interface SpatialNode extends Omit<FrameNode, 'inertia'> {
  /** Extra isotropic lumped rotary inertia in kg m². */
  readonly inertia?: number;
  /** World displacement and rotation vector target in m and rad, on fixed axes. */
  readonly prescribed?: readonly number[];
  /** Additional follower torque in the node frame, initially aligned with the world. */
  readonly localTorque?: readonly number[];
}

/** Shared nodal state of spatial structures. */
export interface SpatialState {
  /** xyz triples in metres. */
  readonly rest: Float64Array;
  readonly displacement: Float64Array;
  /** World rotations relative to the reference geometry, scalar-first unit quaternions. */
  readonly rotation: Float64Array;
  /** Nodal masses and reference rotary diagonal components, six per node. */
  readonly mass: Float64Array;
  /** Optional reference rotary off-diagonals xy, yz, zx per node. */
  readonly rotaryProducts?: Float64Array;
  /** For beams with mass offsets, gravity is an independent world acceleration
   * acting at the moving centroids. The load array holds nodal actions only. */
  readonly eccentric?: {
    /** Reference first moments about the nodes, kg m. */
    readonly firstMoments: Float64Array;
    readonly gravity: Float64Array;
    readonly previousGravity: Float64Array;
  };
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

function six(name: string, v: unknown) {
  return readValue(name, v, { components: 6, rule: 'finite' });
}

/** Initialize the spatial degrees of freedom. */
export function spatialState(
  options: { nodes: readonly SpatialNode[]; gravity?: readonly number[]; damping?: number },
  assemble: (
    points: number[][],
    mass: Float64Array,
    masslessSupports: Set<number>
  ) => void | Float64Array
): SpatialState {
  const { nodes } = options;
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
    fields('spatial node', node, [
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
  // Only explicitly designated and fully restrained probes can omit mass.
  const masslessSupports = new Set<number>();
  const first = assemble(points, mass, masslessSupports);
  if (
    !mass.every((v, i) => {
      if (v > 0 && Number.isFinite(v)) return true;
      const node = Math.floor(i / 6);
      return v === 0 && masslessSupports.has(node) && nodes[node]!.fixed?.every(Boolean);
    })
  )
    throw new RangeError('Expected mass and inertia at each spatial node');
  if (!first) for (let k = 0; k < n; k++) if (k % 6 < 3) load[k]! += mass[k]! * g[k % 6]!;
  return {
    rest,
    rotation,
    mass,
    load: finite(load),
    ...(first && {
      eccentric: {
        firstMoments: finite(first),
        gravity: Float64Array.from(g),
        previousGravity: new Float64Array(3),
      },
    }),
    prescribed,
    damping,
    free,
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
export function spatialRotation(s: SpatialState, i: number): number[] {
  if (!Number.isInteger(i) || i < 0 || i >= s.rotation.length / 4)
    throw new RangeError('Invalid spatial node');
  return rotationVector(orientation(s.rotation, i));
}

/** Check the state and inputs of a spatial system. */
export function validateSpatial(
  s: SpatialState,
  displacement: Float64Array,
  rotation: Float64Array
) {
  const n = s.mass.length;
  if (displacement.length !== n / 2 || rotation.length * 3 !== n * 2)
    throw new RangeError('Invalid spatial state dimensions');
  finite(displacement);
  finite(rotation);
  for (let i = 0; i < rotation.length / 4; i++)
    if (Math.abs(Math.hypot(...orientation(rotation, i)) - 1) > 1e-10)
      throw new RangeError('Expected unit beam quaternions');
}

interface Coordinates {
  u: Float64Array;
  q: Float64Array;
}
interface Pose extends Coordinates {
  increment?: Coordinates;
}

function relativeRotation(p: Coordinates, base: Coordinates, node: number) {
  return quaternionMultiply(orientation(p.q, node), quaternionConjugate(orientation(base.q, node)));
}

// Retain the incremental motion beside the absolute pose for the coupled
// mass solve. Subtracting nearly equal deformed poses loses acceleration
// precision as 1/h², especially during adaptive subdivisions.
function relativeMotion(p: Coordinates, base: Coordinates) {
  const u = p.u.map((x, i) => x - base.u[i]!);
  const q = new Float64Array(p.q.length);
  for (let i = 0; i < q.length; i += 4) {
    if ([0, 1, 2, 3].every((k) => p.q[i + k] === base.q[i + k])) q[i] = 1;
    else q.set(relativeRotation(p, base, i / 4), i);
  }
  return { u, q };
}

function enforce(s: SpatialState, base: Pose, locked: Uint8Array, t: number) {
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

function retractCoordinates(p: Coordinates, delta: Float64Array, alpha: number) {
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

function retract(p: Pose, delta: Float64Array, alpha: number): Pose {
  const result: Pose = retractCoordinates(p, delta, alpha);
  if (p.increment) result.increment = retractCoordinates(p.increment, delta, alpha);
  return result;
}

// Left inverse Jacobian of the logarithm. This maps the instantaneous
// Newton rotation to a change in the total step rotation vector.
export function rotationJacobian(r: number[]) {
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

/** Optional bilateral constraints, assembled as additional Newton rows.
 * The multiplier rows follow the complete nodal DOFs before elimination. */
export interface SpatialConstraints {
  multipliers: Float64Array;
  residual(
    u: Float64Array,
    base: Float64Array,
    velocity: Float64Array,
    end: number,
    h: number,
    lambda: Float64Array,
    q: Float64Array,
    baseQ: Float64Array,
    motion: Float64Array,
    internal: Float64Array,
    add: SpatialAdd
  ): number[];
}

/** Operations that evaluate the response of a spatial model. */
export interface SpatialLaw<Result> {
  constraints?: SpatialConstraints;
  /** Assemble material station loads and the negative spatial load derivative. */
  wrenches?(
    u: Float64Array,
    q: Float64Array,
    t: number,
    dynamic: boolean,
    external: Float64Array,
    add: SpatialAdd
  ): void;
  /** A nonconservative contact law has no energy descent criterion. */
  residualOnly?: boolean;
  /** Add material damping and its full Newton derivative at this step. */
  materialDamping?(
    u: Float64Array,
    q: Float64Array,
    motion: Float64Array,
    h: number,
    internal: Float64Array,
    add: SpatialAdd
  ): void;
  /** Replace nodal inertia and gravity by projected distributed momenta.
   * The previous state is fixed for the duration of a Newton solve. */
  inertia?(
    base: Float64Array,
    velocity: Float64Array,
    h: number,
    gravity: number[],
    baseDisplacement?: Float64Array
  ): (
    q: Float64Array,
    motion: Float64Array,
    residual: Float64Array,
    add: SpatialAdd,
    displacement?: Float64Array
  ) => void;
  evaluate(
    u: Float64Array,
    q: Float64Array,
    add: SpatialAdd
  ): {
    elastic: number;
    /** Irreversible work added to the potential for the Newton line search. */
    dissipated?: number;
    /** Advance private material history after a converged substep. */
    accept?(): void;
    internal: Float64Array;
    elements: Result[];
  };
  /** Optional substep-local material excursion at a free velocity predictor. */
  predict?(u: Float64Array, q: Float64Array): void;
  commit?(): void;
  checkBranch?(a: Result[], b: Result[]): void;
  /** Add the negative load derivative to the tangent, return the current load. */
  surface?(u: Float64Array, t: number, add?: SpatialAdd): Float64Array;
}

/** Solve the spatial system using the supplied response function. */
export function solveSpatial<Result>(
  s: SpatialState,
  options: SolidSolverOptions,
  law: SpatialLaw<Result>,
  dt?: number,
  build: SpatialSystem = denseSystem
): SolidSolveResult {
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
  const constraints = law.constraints;
  let lambda = constraints?.multipliers.slice();
  const size = lambda?.length ?? 0;
  const index = new Int32Array(n + size).fill(-1);
  for (let i = 0; i < size; i++) index[n + i] = s.free.length + i;
  for (const [i, dof] of s.free.entries()) index[dof] = i;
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
  if (s.eccentric) {
    finite(s.eccentric.gravity);
    finite(s.eccentric.previousGravity);
  }
  const tensor = h && s.rotaryProducts;
  const inertia = s.mass.map((m, i) =>
    h && !law.inertia && !(tensor && i % 6 >= 3) ? (m * (1 / h + s.damping)) / h : 0
  );
  finite(inertia);
  let reaction: Float64Array = new Float64Array(n);
  let previous =
    law.checkBranch && s.prescribed.some((v, i) => i % 6 >= 3 && v !== s.previousTarget[i])
      ? law.evaluate(s.displacement, s.rotation, () => {}).elements
      : undefined;
  for (let step = 1; step <= steps; step++) {
    const t = step / steps,
      base = pose;
    const applied = s.load.map((f, i) =>
      h
        ? law.inertia
          ? f
          : f + (s.mass[i]! * velocity[i]!) / h
        : f * t + (1 - t) * s.previousLoad[i]!
    );
    const e = s.eccentric;
    const g = e
      ? Array.from(e.gravity, (v, k) => (h ? v : t * v + (1 - t) * e.previousGravity[k]!))
      : undefined;
    const distributed = law.inertia?.(base.q, velocity, h, g ?? [0, 0, 0], base.u);
    const gravity = distributed ? undefined : g;
    const previousRate: number[][] = [];
    if (h && tensor && !distributed)
      for (let i = 0; i < n; i += 6) {
        const omega = Array.from(velocity.subarray(i + 3, i + 6));
        const q = orientation(base.q, i / 6);
        if (e) {
          const v = Array.from(velocity.subarray(i, i + 3));
          const { linear, spin } = nodeMomentum(s, i / 6, q, v, omega);
          previousRate.push(linear.map((x) => x / s.mass[i]! / h));
          for (let a = 0; a < 3; a++) {
            applied[i + a] = s.load[i + a]! + linear[a]! / h;
            applied[i + 3 + a] = s.load[i + 3 + a]! + spin[a]! / h;
          }
        } else {
          const momentum = rotaryMomentum(s, i / 6, q, omega);
          for (let a = 0; a < 3; a++) applied[i + 3 + a] = s.load[i + 3 + a]! + momentum[a]! / h;
        }
      }
    if (gravity)
      for (let i = 0; i < n; i += 6)
        for (let k = 0; k < 3; k++) applied[i + k]! += s.mass[i]! * gravity[k]!;
    const follower = h
      ? s.localTorque
      : s.localTorque.map((m, i) => m * t + (1 - t) * s.previousTorque[i]!);
    pose = enforce(s, base, locked, t);
    if (h && law.predict) {
      const freeVelocity = velocity.map((v, i) => (locked[i] ? 0 : v));
      const predictor = retractCoordinates(pose, freeVelocity, h);
      law.predict(predictor.u, predictor.q);
    }
    if (h && e) pose.increment = relativeMotion(pose, base);
    function evaluate(trial: Pose, reactions: Float64Array | undefined) {
      const matrix = build(s.free.length + size);
      const add: SpatialAdd = (row, col, value) => {
        if (!Number.isFinite(value)) throw new InvalidDeformation('Non-finite spatial tangent');
        const i = index[row]!,
          j = index[col]!;
        if (i >= 0 && j >= 0) matrix.add(i, j, value);
      };
      const {
        internal,
        elastic,
        elements,
        dissipated = 0,
        accept,
      } = law.evaluate(trial.u, trial.q, add);
      const external = applied.slice();
      law.wrenches?.(trial.u, trial.q, t, !!h, external, add);
      const pressure = law.surface?.(trial.u, h ? 1 : t, add);
      if (pressure) for (let k = 0; k < n; k++) external[k]! += pressure[k]!;

      for (let i = 0; i < n; i += 6) {
        const m = Array.from(follower.subarray(i / 2, i / 2 + 3));
        if (!m.some(Boolean)) continue;
        const world = quaternionRotate(orientation(trial.q, i / 6), m);
        // The derivative of minus R M along a left rotation is [R M]×.
        for (let k = 0; k < 3; k++) {
          external[i + 3 + k]! += world[k]!;
          const j = i + 3 + ((k + 1) % 3),
            l = i + 3 + ((k + 2) % 3);
          add(j, l, -world[k]!);
          add(l, j, world[k]!);
        }
      }
      let potential = elastic + dissipated;
      const motion = new Float64Array(n);
      if (h)
        for (let i = 0; i < n; i += 6) {
          const r = rotationVector(
            trial.increment
              ? orientation(trial.increment.q, i / 6)
              : relativeRotation(trial, base, i / 6)
          );
          const jacobian = rotationJacobian(r);
          if (tensor && !distributed)
            addRotaryInertia(
              s,
              i,
              orientation(trial.q, i / 6),
              r,
              jacobian,
              (1 / h + s.damping) / h,
              internal,
              add
            );
          for (let k = 0; k < 3; k++) {
            motion[i + k] = trial.increment
              ? trial.increment.u[i / 2 + k]!
              : trial.u[i / 2 + k]! - base.u[i / 2 + k]!;
            add(i + k, i + k, inertia[i + k]!);
            motion[i + 3 + k] = r[k]!;
            if (!tensor)
              for (let j = 0; j < 3; j++)
                add(i + 3 + k, i + 3 + j, inertia[i + 3 + k]! * jacobian[k]![j]!);
          }
          if (gravity) {
            const d = firstMoment(s, i / 6, orientation(trial.q, i / 6));
            addMassCoupling(d, i, gravity, internal, add, {
              r,
              jacobian,
              translation: Array.from(motion.subarray(i, i + 3)),
              previous: previousRate[i / 6]!,
              factor: (1 / h + s.damping) / h,
            });
          }
        }
      else if (gravity)
        for (let i = 0; i < n; i += 6) {
          const d = firstMoment(s, i / 6, orientation(trial.q, i / 6));
          addMassCoupling(d, i, gravity, internal, add);
        }
      distributed?.(trial.q, motion, internal, add, trial.u);
      if (h) law.materialDamping?.(trial.u, trial.q, motion, h, internal, add);
      for (let i = 0; i < n; i++) {
        internal[i]! += inertia[i]! * motion[i]! - external[i]!;
        potential += 0.5 * inertia[i]! * motion[i]! ** 2;
      }
      const extra = constraints?.residual(
        trial.u,
        base.u,
        velocity,
        t,
        h,
        reactions!,
        trial.q,
        base.q,
        motion,
        internal,
        add
      );
      const residual = s.free.map((i) => internal[i]!);
      if (extra) for (const r of extra) residual.push(r);
      const norm = scalar('residual norm', residualNorm(residual), 'nonNegative');
      return {
        norm,
        residual,
        solve: matrix.solve,
        internal,
        motion,
        potential,
        external,
        elements,
        pressure,
        accept,
      };
    }
    let state = evaluate(pose, lambda);
    if (previous) law.checkBranch?.(previous, state.elements);
    const target = absoluteTolerance + relativeTolerance * state.norm;
    for (let iteration = 0; state.norm > target; iteration++) {
      if (iteration === maxIterations) throw new NewtonFailure('Spatial iteration limit exceeded');
      const direction = state.solve(state.residual.map((v) => -v));
      const delta = new Float64Array(n);
      let slope = 0,
        work = 0;
      for (const [k, i] of s.free.entries()) {
        const x = direction[k]!;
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
          const trialLambda = lambda?.map((x, j) => x + alpha * direction[s.free.length + j]!);
          const next = evaluate(trial, trialLambda);
          law.checkBranch?.(state.elements, next.elements);
          let trialWork = alpha * work;
          if (state.pressure && next.pressure && law.surface) {
            // The current area vector is quadratic along a linear positional
            // trial. Simpson integration gives the exact pressure work.
            const mid = law.surface(
              pose.u.map((x, i) => (x + trial.u[i]!) / 2),
              h ? 1 : t
            );
            for (let i = 0; i < mid.length; i++)
              if (i % 6 < 3)
                trialWork +=
                  (alpha * delta[i]! * (4 * mid[i]! + next.pressure[i]! - 5 * state.pressure[i]!)) /
                  6;
          }
          const descent =
            // Convecting an anisotropic inertia includes gyroscopic moments.
            !constraints &&
            !tensor &&
            !gravity &&
            !law.residualOnly &&
            !(h && law.materialDamping) &&
            slope < 0 &&
            next.potential - state.potential - trialWork <= 1e-4 * alpha * slope;
          if (descent || next.norm <= (1 - 1e-4 * alpha) * state.norm) {
            state = next;
            pose = trial;
            lambda = trialLambda;
            accepted = true;
            report.iterations++;
            break;
          }
        } catch (error) {
          if (!(error instanceof InvalidDeformation)) throw error;
        }
        report.backtracks++;
      }
      if (!accepted) throw new NewtonFailure('Spatial line search failed');
    }
    state.accept?.();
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
  if (s.eccentric) s.eccentric.previousGravity.set(s.eccentric.gravity);
  s.previousTorque.set(s.localTorque);
  if (lambda) constraints!.multipliers.set(lambda);
  law.commit?.();
  if (dt !== undefined) s.time += dt;
  return report;
}

/** Solve the nonlinear spatial system with a sparse linear solver. */
export function solveSparseSpatial<Result>(
  s: SpatialState,
  options: SparseSpatialSolverOptions,
  law: SpatialLaw<Result>,
  dt?: number
): SparseSpatialSolveResult {
  fields('sparse spatial solver', options, [
    'steps',
    'maxIterations',
    'absoluteTolerance',
    'relativeTolerance',
    'linear',
  ]);
  const { linear = {}, ...newton } = options;
  const reports: SpatialLinearReport[] = [];
  const result = solveSpatial(s, newton, law, dt, sparseSystem(linear, reports));
  return { ...result, linear: reports };
}
