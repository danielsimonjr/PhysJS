/** General sparse Newton corrections for non-associated flow or a current-volume force law. */
import { fields } from './common';
import { solveNonlinear } from './nonlinear';
import {
  sparseSystem,
  type SparseSpatialSolverOptions,
  type SpatialAdd,
  type SpatialLinearReport,
} from './spatial-linear';
import type { SparseSolidSolverOptions, SparseSolidSolveResult } from './solid';
import type { SparseSolveReport } from './sparse-solver';
import type { Structure } from './structure';

/** Associated reference-volume flow uses MINRES. Non-associated flow and
 * current-volume forces use sparse LU ordering and refinement controls. */
export type SparsePlasticSolverOptions = SparseSolidSolverOptions & SparseSpatialSolverOptions;

export interface SparsePlasticSolveResult extends SparseSolidSolveResult {
  /** LU reports include the number of stored factor entries. Iterations
   * count triangular solve pairs including any iterative refinement. */
  readonly linear: readonly (SparseSolveReport & { readonly factorNonzeros?: number })[];
}

type Model<History> = Omit<Structure, 'type' | 'stiffness' | 'rest' | 'elements'> & {
  readonly history: History;
  readonly previousLoad: Float64Array;
  readonly prescribed: Float64Array;
};

/** Assemble the full nonsymmetric free tangent, including inertia, and
 * backtrack on the residual alone. The caller owns the material history. */
export function solvePlasticLU<History>(
  model: Model<History>,
  assemble: (
    u: Float64Array,
    prior: History,
    add: SpatialAdd
  ) => { internal: Float64Array; elements: History },
  options: SparsePlasticSolverOptions,
  dt?: number
) {
  fields('sparse solver', options, [
    'steps',
    'maxIterations',
    'relativeTolerance',
    'absoluteTolerance',
    'linear',
  ]);
  const { linear = {}, ...newton } = options;
  const reports: SpatialLinearReport[] = [];
  const system = sparseSystem(linear, reports);
  const index = new Int32Array(model.displacement.length).fill(-1);
  for (const [k, i] of model.free.entries()) index[i] = k;
  const { report, history } = solveNonlinear<History>(
    model,
    {
      initial: model.history,
      previousLoad: model.previousLoad,
      prescribed: model.prescribed,
      evaluate(u, prior) {
        const matrix = system(model.free.length);
        const { internal, elements } = assemble(u, prior, (row, col, v) => {
          const i = index[row]!,
            j = index[col]!;
          if (i >= 0 && j >= 0) matrix.add(i, j, v);
        });
        return {
          internal,
          history: elements,
          tangent(inertia, rhs) {
            for (const [i, v] of inertia.entries()) matrix.add(i, i, v);
            return matrix.solve(rhs);
          },
        };
      },
    },
    newton,
    dt
  );
  return { report: { ...report, linear: reports }, history };
}
