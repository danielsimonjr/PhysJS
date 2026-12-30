import { lusolve } from '@danielsimonjr/mathts-functions';
import { fields, finite, scalar } from './common';
import type {
  SolidSolverOptions,
  SolidSolveResult,
  SparseSolidSolveResult,
  SparseSolidSolverOptions,
} from './solid';
import {
  addReduced,
  Triplets,
  solveTangent,
  sparseControls,
  type SparseSolveReport,
} from './sparse-solver';
import type { Structure } from './structure';

/** Deformation outside the admissible range of the model. */
export class InvalidDeformation extends RangeError {}
/** Failure of the nonlinear Newton iteration. */
export class NewtonFailure extends RangeError {}

/** Trial velocity in a backward Euler solve and its derivative with respect to displacement. */
export interface TrialRate {
  readonly velocity: Float64Array;
  readonly inverseStep: number;
}

interface IncrementLaw<History> {
  /** Opt in for strain-rate-dependent material forces during time integration. */
  rateDependent?: boolean;
  initial: History;
  massPerDof?: boolean;
  /** Track free increments separately for small transient motion at large deflection. */
  incrementalDynamics?: boolean;
  previousLoad?: Float64Array;
  prescribed?: Float64Array;
  evaluate(
    u: Float64Array,
    history: History,
    rate?: TrialRate
  ): {
    internal: Float64Array;
    /** A sparse law solves the reduced correction directly, adding the given inertia. */
    tangent:
      number[][] | ((inertia: readonly number[], rhs: number[], massScale: number) => number[]);
    /** For conservative laws, a second line search criterion based on total potential. */
    strainEnergy?: number;
    /** External work along the line search from this trial to the supplied displacement. */
    followerWork?: (to: Float64Array) => number;
    history: History;
  };
}

// Avoid passing large sparse residuals through the engine's argument stack.
/** Compute the Euclidean norm of the residual vector. */
export function residualNorm(values: number[]): number {
  if (values.length <= 4096) return Math.hypot(...values);
  let norm = 0;
  for (let i = 0; i < values.length; i += 4096)
    norm = Math.hypot(norm, ...values.slice(i, i + 4096));
  return norm;
}

function count(name: string, value: number): number {
  if (!Number.isSafeInteger(value) || value <= 0) throw new RangeError('Invalid ' + name);
  return value;
}

/** A material update always starts at the last converged increment, even across rejected trials. */
export function solveNonlinear<History>(
  s: Omit<Structure, 'type' | 'stiffness' | 'elements' | 'rest'>,
  law: IncrementLaw<History>,
  options: SolidSolverOptions,
  dt?: number
): { report: SolidSolveResult; history: History } {
  fields('solver', options, ['steps', 'maxIterations', 'relativeTolerance', 'absoluteTolerance']);
  const steps = count('steps', options.steps === undefined ? 1 : options.steps);
  const limit = count(
    'maxIterations',
    options.maxIterations === undefined ? 30 : options.maxIterations
  );
  const { relativeTolerance = 1e-9, absoluteTolerance = 1e-9 } = options;
  scalar('relativeTolerance', relativeTolerance, 'nonNegative');
  scalar('absoluteTolerance', absoluteTolerance, 'nonNegative');
  if (relativeTolerance >= 1) throw new RangeError('Expected relativeTolerance < 1');
  const h = dt === undefined ? 0 : scalar('time increment', dt / steps);
  const { free, load, mass, damping } = s;
  const matrix = h ? s.massMatrix : undefined;
  const massScale = matrix ? (1 / h + damping) / h : 0;
  let u: Float64Array = s.displacement.slice();
  const velocity = new Float64Array(u.length);
  let history = law.initial;
  const { previousLoad, prescribed } = law;
  const fixed: number[] = [];
  if (prescribed || matrix) {
    if (prescribed) finite(prescribed);
    const isFixed = new Uint8Array(u.length).fill(1);
    for (const i of free) {
      isFixed[i] = 0;
      if (prescribed && prescribed[i] !== 0)
        throw new RangeError('Prescribed displacement requires a fixed axis');
    }
    for (let i = 0; i < u.length; i++) if (isFixed[i]) fixed.push(i);
  }
  if (h) {
    for (const i of free) velocity[i] = s.velocity[i]!;
    for (const i of fixed) velocity[i] = s.velocity[i]!;
  }
  const report = { iterations: 0, backtracks: 0, residual: 0 };
  const reaction = new Float64Array(u.length);
  const massAt = (i: number) => mass[law.massPerDof ? i : Math.floor(i / 3)]!;
  const inertia = free.map((i) => (h && !matrix ? (massAt(i) * (1 / h + damping)) / h : 0));
  for (let step = 1; step <= steps; step++) {
    const initial = u;
    const fraction = step / steps;
    if (prescribed && fixed.length) {
      u = initial.slice();
      for (const i of fixed) u[i] = fraction * prescribed[i]! + (1 - fraction) * s.displacement[i]!;
    }
    const applied = h
      ? load
      : load.map((target, i) => fraction * target + (1 - fraction) * (previousLoad?.[i] ?? 0));
    // Backward Euler eliminates v_next = (u_next − u_previous)/h.
    // Subtracting nearly equal deflections before multiplication by M/h²
    // can prevent convergence even when the Newton correction is accurate.
    let delta =
      h && (law.incrementalDynamics || matrix) ? new Float64Array(free.length) : undefined;
    // Constrained displacements contribute to the free residual through M_fc.
    // Separate this fixed term so that the incremental potential has the
    // correct derivative for both stationary and moving supports.
    const base = matrix?.matvec(
      Array.from(u, (v, i) => massScale * (v - initial[i]!) - velocity[i]! / h)
    );
    const evaluate = (trial: Float64Array, increment?: Float64Array) => {
      let rate: TrialRate | undefined;
      if (h && law.rateDependent) {
        const v = trial.map((x, i) => (x - initial[i]!) / h);
        if (increment) for (const [k, i] of free.entries()) v[i] = increment[k]! / h;
        rate = { velocity: finite(v), inverseStep: 1 / h };
      }
      const response = law.evaluate(trial, history, rate);
      let coupled: number[] | undefined;
      if (matrix) {
        const change = new Array<number>(u.length).fill(0);
        for (const [k, i] of free.entries()) change[i] = massScale * increment![k]!;
        coupled = matrix.matvec(change).map((v, i) => v + base![i]!);
      }
      const residual = free.map((i, k) => {
        const dynamic = coupled
          ? coupled[i]!
          : h
            ? inertia[k]! * (increment ? increment[k]! : trial[i]! - initial[i]!) -
              (massAt(i) * velocity[i]!) / h
            : 0;
        return response.internal[i]! - applied[i]! + dynamic;
      });
      const norm = scalar('residual norm', residualNorm(residual), 'nonNegative');
      let potential = response.strainEnergy;
      if (potential !== undefined) {
        for (const [k, i] of free.entries()) {
          const du = increment ? increment[k]! : trial[i]! - initial[i]!;
          potential -= applied[i]! * du;
          if (coupled) potential += 0.5 * du * (coupled[i]! + base![i]!);
          else if (h) potential += du * (0.5 * inertia[k]! * du - (massAt(i) * velocity[i]!) / h);
        }
      }
      return { response, residual, norm, potential, coupled };
    };
    let state = evaluate(u, delta);
    const tolerance = absoluteTolerance + relativeTolerance * state.norm;
    for (let iteration = 0; state.norm > tolerance; iteration++) {
      if (iteration === limit) throw new NewtonFailure('Solid Newton iteration limit exceeded');
      const { tangent } = state.response;
      const rhs = state.residual.map((r) => -r);
      let direction: number[];
      try {
        if (typeof tangent === 'function') direction = tangent(inertia, rhs, massScale);
        else {
          const k = free.map((i, a) =>
            free.map(
              (j) =>
                tangent[i]![j]! +
                (matrix ? massScale * matrix.get(i, j) : i === j ? inertia[a]! : 0)
            )
          );
          direction = (lusolve(k, rhs) as number[][]).map((row) => row[0]!);
        }
      } catch (cause) {
        if (!(cause instanceof Error) || cause.name !== 'NumericError') throw cause;
        throw new NewtonFailure(cause.message, { cause });
      }
      // A conservative bending step can reduce the potential even as second-order
      // stretching increases the residual in a stiff axial mode.
      const slope =
        state.potential === undefined
          ? 0
          : state.residual.reduce((sum, r, k) => sum + r * direction[k]!, 0);
      let accepted = false;
      for (let alpha = 1; alpha >= 2 ** -20; alpha *= 0.5) {
        const trial = u.slice();
        const increment = delta?.slice();
        for (const [a, i] of free.entries()) {
          const shift = alpha * direction[a]!;
          if (increment) {
            increment[a]! += shift;
            trial[i] = initial[i]! + increment[a]!;
          } else trial[i]! += shift;
        }
        try {
          const candidate = evaluate(trial, increment);
          const descent =
            slope < 0 &&
            state.potential !== undefined &&
            candidate.potential !== undefined &&
            candidate.potential - state.potential - (state.response.followerWork?.(trial) ?? 0) <=
              1e-4 * alpha * slope;
          if (descent || candidate.norm <= (1 - 1e-4 * alpha) * state.norm) {
            state = candidate;
            u = trial;
            delta = increment;
            accepted = true;
            report.iterations++;
            break;
          }
        } catch (error) {
          if (!(error instanceof InvalidDeformation)) throw error;
        }
        report.backtracks++;
      }
      if (!accepted) throw new NewtonFailure('Solid Newton line search failed');
    }
    history = state.response.history;
    if (h) {
      for (const [k, i] of free.entries())
        velocity[i] = (delta ? delta[k]! : u[i]! - initial[i]!) / h;
      for (const i of fixed) {
        const next = (u[i]! - initial[i]!) / h;
        reaction[i] = state.coupled
          ? state.coupled[i]!
          : massAt(i) * ((next - velocity[i]!) / h + damping * next);
        velocity[i] = next;
      }
    }
    if (step === steps) {
      report.residual = state.norm;
      for (let i = 0; i < u.length; i++) reaction[i]! += state.response.internal[i]! - load[i]!;
      for (const i of free) reaction[i] = 0;
    }
  }
  // Commit after all increments converge, so a failed step can be retried.
  finite(velocity);
  finite(reaction);
  s.displacement.set(u);
  s.velocity.set(velocity);
  s.reaction.set(reaction);
  if (dt !== undefined) s.time += dt;
  return { report, history };
}

interface SparseIncrementLaw<History> extends Omit<
  IncrementLaw<History>,
  'evaluate' | 'rateDependent'
> {
  evaluate(
    u: Float64Array,
    history: History,
    add: (row: number, column: number, value: number) => void
  ): Omit<ReturnType<IncrementLaw<History>['evaluate']>, 'tangent'>;
}

/** Assemble only free rows and columns while preserving full internal forces
 * for reaction recovery. The material owns its trial history in either path. */
export function solveSparseNonlinear<History>(
  s: Omit<Structure, 'type' | 'stiffness' | 'elements' | 'rest'>,
  law: SparseIncrementLaw<History>,
  options: SparseSolidSolverOptions,
  dt?: number
): { report: SparseSolidSolveResult; history: History } {
  fields('sparse solver', options, [
    'steps',
    'maxIterations',
    'relativeTolerance',
    'absoluteTolerance',
    'linear',
  ]);
  const { linear = {}, ...newton } = options;
  const controls = sparseControls(linear, s.free.length);
  const index = new Int32Array(s.displacement.length).fill(-1);
  for (const [k, i] of s.free.entries()) index[i] = k;
  const reports: SparseSolveReport[] = [];
  const { report, history } = solveNonlinear(
    s,
    {
      ...law,
      evaluate(u, prior) {
        const entries = new Triplets(s.free.length);
        const response = law.evaluate(u, prior, (row, col, value) => {
          const i = index[row]!,
            j = index[col]!;
          if (i >= 0 && j >= 0) entries.add(i, j, value);
        });
        return {
          ...response,
          tangent(inertia, rhs, massScale) {
            if (s.massMatrix)
              addReduced(s.massMatrix, massScale, index, (i, j, v) => entries.add(i, j, v));
            else for (const [i, v] of inertia.entries()) entries.add(i, i, v);
            const result = solveTangent(entries.finish(), rhs, controls);
            reports.push(result.report);
            return result.x;
          },
        };
      },
    },
    newton,
    dt
  );
  return { report: { ...report, linear: reports }, history };
}
