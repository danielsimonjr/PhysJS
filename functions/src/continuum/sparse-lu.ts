/** Sparse Newton corrections for nonsymmetric force laws. */
import { fields } from './common';
import { addReduced } from './sparse-solver';
import { solveNonlinear, type TrialRate } from './nonlinear';
import { sparseSystem, type SpatialAdd, type SpatialLinearReport } from './spatial-linear';
import type { SparseSolidSolverOptions } from './solid';
import type { Structure } from './structure';

type Model = Omit<Structure, 'type' | 'stiffness' | 'rest' | 'elements'> & {
  readonly previousLoad?: Float64Array;
  readonly prescribed?: Float64Array;
};

/** Assemble the full nonsymmetric free tangent, including inertia, and
 * backtrack on the residual or an optional conservative potential. The caller owns the material history. */
export function solveSparseLU<History>(
  model: Model,
  initial: History,
  assemble: (
    u: Float64Array,
    prior: History,
    add: SpatialAdd,
    rate?: TrialRate
  ) => {
    internal: Float64Array;
    elements: History;
    staticPotential?: number;
    followerWork?: (to: Float64Array) => number;
  },
  options: SparseSolidSolverOptions,
  dt?: number,
  incrementalDynamics = false,
  rateDependent = false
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
      initial,
      incrementalDynamics,
      rateDependent,
      ...(model.previousLoad && { previousLoad: model.previousLoad }),
      ...(model.prescribed && { prescribed: model.prescribed }),
      evaluate(u, prior, rate) {
        const matrix = system(model.free.length);
        const { internal, elements, staticPotential, followerWork } = assemble(
          u,
          prior,
          (row, col, v) => {
            const i = index[row]!,
              j = index[col]!;
            if (i >= 0 && j >= 0) matrix.add(i, j, v);
          },
          rate
        );
        return {
          internal,
          history: elements,
          ...(followerWork && { followerWork }),
          ...(staticPotential === undefined ? {} : { strainEnergy: staticPotential }),
          tangent(inertia, rhs, massScale) {
            if (model.massMatrix)
              addReduced(model.massMatrix, massScale, index, (i, j, v) => matrix.add(i, j, v));
            else for (const [i, v] of inertia.entries()) matrix.add(i, i, v);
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
