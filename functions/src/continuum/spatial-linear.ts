import { type CsrMatrix, lusolve, splu } from '@danielsimonjr/mathts-functions';
import { fields, scalar } from './common';
import { NewtonFailure, residualNorm } from './nonlinear';
import { SparseSolveError, Triplets, type SparseSolveReport } from './sparse-solver';
import type { SolidSolveResult, SolidSolverOptions } from './solid';

/** Add a contribution to one entry of a spatial system matrix. */
export type SpatialAdd = (row: number, column: number, value: number) => void;
/** Create a matrix assembler and linear solver for the specified size. */
export type SpatialSystem = (n: number) => { add: SpatialAdd; solve(rhs: number[]): number[] };

/** Factorization controls for a sparse spatial system. */
export interface SpatialLinearOptions {
  /** Column ordering for the nonsymmetric factorization. Defaults to NATURAL. */
  readonly ordering?: 'NATURAL' | 'MMD_AT_PLUS_A' | 'COLAMD';
  /** Tolerances on the actual residual of the free equations. */
  readonly relativeTolerance?: number;
  readonly absoluteTolerance?: number;
  /** Extra triangular solves against the recomputed residual. Defaults to two. */
  readonly maxRefinements?: number;
}

/** Nonlinear and linear solver settings for a sparse spatial model. */
export interface SparseSpatialSolverOptions extends SolidSolverOptions {
  readonly linear?: SpatialLinearOptions;
}
/** Factorization statistics for a sparse linear solve. */
export interface SpatialLinearReport extends SparseSolveReport {
  /** Combined stored entries of the sparse lower and upper factors, including diagonals. */
  readonly factorNonzeros: number;
}
/** Nonlinear solution and reports from the sparse linear solves. */
export interface SparseSpatialSolveResult extends SolidSolveResult {
  /** One sparse LU report per accepted Newton update. Iterations count triangular solve pairs. */
  readonly linear: readonly SpatialLinearReport[];
}

/** Allocate a dense tangent matrix and its assembly operations. */
export function denseTangent(n: number) {
  const matrix = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  const add: SpatialAdd = (i, j, v) => {
    matrix[i]![j]! += v;
  };
  function finish() {
    if (!matrix.every((row) => row.every(Number.isFinite)))
      throw new RangeError('Non-finite spatial tangent');
    return matrix;
  }
  return { add, finish };
}

/** Collect tangent matrix entries for sparse assembly. */
export function sparseTangent(n: number) {
  const entries = new Triplets(n);
  return { add: entries.add.bind(entries), finish: () => entries.finish() };
}

export const denseSystem: SpatialSystem = (n) => {
  const matrix = denseTangent(n);
  return {
    add: matrix.add,
    solve(rhs) {
      try {
        return (lusolve(matrix.finish(), rhs) as number[][]).map((row) => row[0]!);
      } catch (cause) {
        throw new NewtonFailure('Singular spatial tangent', { cause });
      }
    },
  };
};

// The physical moment tangent, follower loads and angular inertia need a
// general linear solve. Symmetrization would change the Newton direction.
/** Configure a sparse system solver and record factorization results. */
export function sparseSystem(
  options: SpatialLinearOptions,
  reports: SpatialLinearReport[]
): SpatialSystem {
  fields('spatial linear solver', options, [
    'ordering',
    'absoluteTolerance',
    'relativeTolerance',
    'maxRefinements',
  ]);
  const {
    ordering = 'NATURAL',
    absoluteTolerance = 1e-12,
    relativeTolerance = 1e-9,
    maxRefinements = 2,
  } = options;
  if (ordering !== 'NATURAL' && ordering !== 'MMD_AT_PLUS_A' && ordering !== 'COLAMD')
    throw new RangeError('Invalid sparse ordering');
  scalar('absoluteTolerance', absoluteTolerance, 'nonNegative');
  scalar('relativeTolerance', relativeTolerance, 'nonNegative');
  if (relativeTolerance >= 1 || (!relativeTolerance && !absoluteTolerance))
    throw new RangeError('Invalid sparse tolerances');
  if (!Number.isSafeInteger(maxRefinements) || maxRefinements < 0)
    throw new RangeError('Invalid maxRefinements');
  function solve(a: CsrMatrix, rhs: number[]) {
    const rhsNorm = scalar('right hand side norm', residualNorm(rhs), 'nonNegative');
    const tolerance = Math.max(absoluteTolerance, relativeTolerance * rhsNorm);
    const info = { freeDofs: a.rows, nonzeros: a.nnz, rhsNorm, tolerance };
    let lu: ReturnType<typeof splu>;
    try {
      lu = splu(a, { permcSpec: ordering });
    } catch (cause) {
      const error = new SparseSolveError({
        ...info,
        converged: false,
        reason: 'breakdown',
        iterations: 0,
        residual: rhsNorm,
      });
      error.cause = cause;
      throw error;
    }
    const x = rhs.map(() => 0);
    let residual = rhsNorm,
      defect = rhs;
    for (let iterations = 1; ; iterations++) {
      const correction = lu.solve(defect);
      for (let i = 0; i < x.length; i++) x[i]! += correction[i]!;
      const applied = a.matvec(x);
      defect = rhs.map((v, i) => v - applied[i]!);
      const previous = residual;
      residual = residualNorm(defect);
      const report = { ...info, iterations, residual, factorNonzeros: lu.nnz };
      if (!Number.isFinite(residual) || !x.every(Number.isFinite))
        throw new SparseSolveError({ ...report, converged: false, reason: 'breakdown' });
      if (residual <= tolerance) {
        reports.push({ ...report, converged: true, reason: 'converged' });
        return x;
      }
      if (iterations > maxRefinements || residual >= previous)
        throw new SparseSolveError({ ...report, converged: false, reason: 'residual' });
    }
  }
  return (n) => {
    const matrix = sparseTangent(n);
    return { add: matrix.add, solve: (rhs) => solve(matrix.finish(), rhs) };
  };
}
