import { choFactor, choSolve, CsrMatrix } from '@danielsimonjr/mathts-functions';
import { dot } from '../collision/vector';
import { finite } from './common';
import { solveFree, type SparseSolverOptions, type SparseSolveReport } from './sparse-solver';
import type { StructureIntegrator } from './structure';

type Matrix = readonly (readonly number[])[];
interface LinearState<M> {
  readonly mass: M;
  readonly stiffness: M;
  readonly damping: number;
  readonly free: readonly number[];
  readonly displacement: Float64Array;
  readonly velocity: Float64Array;
  readonly load: Float64Array;
  readonly reaction: Float64Array;
  time: number;
}

type LinearSystem =
  | (LinearState<Matrix> & { readonly dampingMatrix?: Matrix })
  | (LinearState<CsrMatrix> & { readonly dampingMatrix?: never });

/** Multiply the system matrix by a vector. */
export function product(matrix: Matrix | CsrMatrix, x: Float64Array): Float64Array {
  const values = Array.from(x);
  if (matrix instanceof CsrMatrix) return Float64Array.from(matrix.matvec(values));
  return Float64Array.from(matrix, (row) => dot(row, values));
}

/** Solve the linear system or advance it over a time step. */
export function advance(
  model: LinearSystem,
  dt?: number,
  method?: StructureIntegrator,
  options: SparseSolverOptions = {}
): SparseSolveReport | undefined {
  const { mass, stiffness, damping, free, load } = model;
  const dynamic = dt !== undefined;
  const extra = dynamic ? model.dampingMatrix : undefined;
  const h = dt === undefined ? 0 : method === 'implicit-midpoint' ? dt / 2 : dt;
  // Solve for average/end velocity in dynamics or free displacement in statics.
  const u = model.displacement.slice(),
    v = new Float64Array(u.length);
  if (dynamic) for (const i of free) v[i] = model.velocity[i]!;
  else for (const i of free) u[i] = 0;
  const force = product(stiffness, u);
  const momentum = product(mass, v);
  const rhs = free.map((i) => {
    const residual = load[i]! - force[i]!;
    return dynamic ? momentum[i]! + h * residual : residual;
  });
  let x: number[], report: SparseSolveReport | undefined;
  if (mass instanceof CsrMatrix || stiffness instanceof CsrMatrix) {
    if (!(mass instanceof CsrMatrix && stiffness instanceof CsrMatrix))
      throw new TypeError('Inconsistent linear matrix storage');
    ({ x, report } = solveFree(
      {
        free,
        stiffness,
        massMatrix: mass,
        displacement: model.displacement,
        velocity: model.velocity,
      },
      dynamic ? h * h : 1,
      dynamic ? 1 + damping * h : 0,
      rhs,
      options
    ));
  } else {
    const system = free.map((i) =>
      free.map((j) =>
        dynamic
          ? (1 + damping * h) * mass[i]![j]! +
            h * h * stiffness[i]![j]! +
            (extra ? h * extra[i]![j]! : 0)
          : stiffness[i]![j]!
      )
    );
    x = free.length ? choSolve(choFactor(system), rhs) : [];
  }
  const rate = new Float64Array(u.length);
  for (const [a, i] of free.entries()) {
    const solution = x[a]!;
    if (dynamic) {
      u[i]! += h * solution;
      rate[i] = (solution - v[i]!) / h + damping * solution;
      v[i] = method === 'implicit-midpoint' ? 2 * solution - v[i]! : solution;
    } else u[i] = solution;
  }
  // Consistent mass couples free motion to support reactions, including moments.
  const inertia = product(mass, rate);
  if (extra) {
    // Use the same trial rate as the implicit solve for support reactions.
    const trial = new Float64Array(v.length);
    for (const [a, i] of free.entries()) trial[i] = x[a]!;
    const viscous = product(extra, trial);
    for (let i = 0; i < inertia.length; i++) inertia[i]! += viscous[i]!;
  }
  const reaction = product(stiffness, u).map((f, i) => f + inertia[i]! - load[i]!);
  for (const [a, i] of free.entries()) {
    if (method === 'implicit-midpoint') u[i]! += h * x[a]!;
    reaction[i] = 0;
  }
  finite(u);
  finite(v);
  finite(reaction);
  model.displacement.set(u);
  model.velocity.set(v);
  model.reaction.set(reaction);
  if (dt !== undefined) model.time += dt;
  return report;
}

/** Compute the kinetic and elastic energy of a linear system. */
export function energy(model: LinearSystem): { kinetic: number; elastic: number } {
  const { velocity: v, displacement: u } = model;
  return {
    kinetic: dot(Array.from(v), Array.from(product(model.mass, v))) / 2,
    elastic: dot(Array.from(u), Array.from(product(model.stiffness, u))) / 2,
  };
}
