import { CsrMatrix, minres, pcg } from '@danielsimonjr/mathts-functions';
import { length } from '../collision/vector';
import { fields, scalar } from './common';
import type { SparseStructure } from './structure';

/** Stiffness contributions assembled directly in coordinate form. */
export class Triplets {
  private readonly rows: number[] = [];
  private readonly columns: number[] = [];
  private readonly values: number[] = [];

  constructor(private readonly size: number) {
    if (size > 0x7fffffff) throw new RangeError('Too many DOFs for 32-bit sparse indexing');
  }

  add(row: number, column: number, value: number): void {
    if (value === 0) return;
    if (this.values.length >= 0x7fffffff) throw new RangeError('Too many sparse contributions');
    this.rows.push(row);
    this.columns.push(column);
    this.values.push(value);
  }

  finish(): CsrMatrix {
    // MathTS sorts columns, sums contributions sharing a coordinate and drops exact zeros.
    const matrix = CsrMatrix.fromTriplets(
      this.size,
      this.size,
      this.rows,
      this.columns,
      this.values
    );
    if (!matrix.data.every(Number.isFinite)) throw new RangeError('Non-finite sparse matrix');
    return matrix;
  }
}

/** Iteration controls for a sparse system. */
export interface SparseSolverOptions {
  /** Diagonal scaling is enabled by default. */
  readonly preconditioner?: 'jacobi' | 'none';
  /** Defaults to 1e-9, relative to the norm of the free right hand side. */
  readonly relativeTolerance?: number;
  /** Defaults to 1e-12 in N (statics) or N s (dynamics). */
  readonly absoluteTolerance?: number;
  readonly maxIterations?: number;
}

/** Convergence information from a sparse solve. */
export interface SparseSolveReport {
  readonly converged: boolean;
  readonly reason:
    'converged' | 'iteration-limit' | 'non-positive-diagonal' | 'breakdown' | 'residual';
  readonly iterations: number;
  /** Recomputed 2-norm of b − A x on the free degrees of freedom. */
  readonly residual: number;
  readonly rhsNorm: number;
  /** Maximum accepted absolute residual. */
  readonly tolerance: number;
  readonly freeDofs: number;
  /** Nonzero entries in the reduced system. */
  readonly nonzeros: number;
}

/** Failure of the sparse linear solver. */
export class SparseSolveError extends RangeError {
  constructor(readonly report: SparseSolveReport) {
    super(
      `Sparse structural solve failed (${report.reason}) after ${report.iterations} iterations. Residual ${report.residual}, tolerance ${report.tolerance}`
    );
    this.name = 'SparseSolveError';
  }
}

/** Add only free rows and columns of a scaled CSR matrix. */
export function addReduced(
  matrix: CsrMatrix,
  factor: number,
  index: Int32Array,
  add: (i: number, j: number, value: number) => void
) {
  if (!factor) return;
  for (const { row, col, value } of matrix.entries()) {
    const i = index[row]!,
      j = index[col]!;
    if (i >= 0 && j >= 0) add(i, j, factor * value);
  }
}

/** A nodal vector mass is used only for structures with lumped xyz
 * entries. A full consistent matrix supports arbitrary DOFs per node. */
export type SparseMatrices = Pick<SparseStructure, 'free' | 'stiffness'> &
  (
    | Pick<SparseStructure, 'mass' | 'massMatrix'>
    | { readonly massMatrix: CsrMatrix; readonly mass?: never }
  );

/** Combine stiffness and inertia on the free coordinates. */
export function reduced(s: SparseMatrices, spring: number, inertia: number): CsrMatrix {
  const { free, stiffness, mass, massMatrix } = s;
  const index = new Int32Array(stiffness.rows).fill(-1);
  const entries = new Triplets(free.length);
  for (const [i, dof] of free.entries()) {
    index[dof] = i;
    if (inertia && !massMatrix) entries.add(i, i, inertia * mass![Math.floor(dof / 3)]!);
  }
  const add = (i: number, j: number, value: number) => entries.add(i, j, value);
  if (massMatrix) addReduced(massMatrix, inertia, index, add);
  addReduced(stiffness, spring, index, add);
  return entries.finish();
}

/** Validate solver settings for the system size. */
export function sparseControls(options: SparseSolverOptions, n: number) {
  fields('sparse solver', options, [
    'preconditioner',
    'relativeTolerance',
    'absoluteTolerance',
    'maxIterations',
  ]);
  const {
    preconditioner = 'jacobi',
    relativeTolerance = 1e-9,
    absoluteTolerance = 1e-12,
    maxIterations = Math.min(10000, Math.max(100, 2 * n)),
  } = options;
  if (preconditioner !== 'jacobi' && preconditioner !== 'none')
    throw new RangeError('Unknown sparse preconditioner');
  scalar('relativeTolerance', relativeTolerance, 'nonNegative');
  scalar('absoluteTolerance', absoluteTolerance, 'nonNegative');
  if (relativeTolerance >= 1 || (relativeTolerance === 0 && absoluteTolerance === 0))
    throw new RangeError('Invalid sparse tolerances');
  if (!Number.isSafeInteger(maxIterations) || maxIterations < 1)
    throw new RangeError('Invalid maxIterations');
  return { preconditioner, relativeTolerance, absoluteTolerance, maxIterations };
}

/** Solve for the unconstrained degrees of freedom. */
export function solveFree(
  s: SparseMatrices & Pick<SparseStructure, 'velocity' | 'displacement'>,
  spring: number,
  inertia: number,
  rhs: number[],
  options: SparseSolverOptions
): { x: number[]; report: SparseSolveReport } {
  const { preconditioner, relativeTolerance, absoluteTolerance, maxIterations } = sparseControls(
    options,
    rhs.length
  );
  if (!rhs.length)
    return {
      x: [],
      report: {
        converged: true,
        reason: 'converged',
        iterations: 0,
        residual: 0,
        rhsNorm: 0,
        tolerance: absoluteTolerance,
        freeDofs: 0,
        nonzeros: 0,
      },
    };

  const matrix = reduced(s, spring, inertia);
  const rhsNorm = scalar('right hand side norm', length(rhs), 'nonNegative');
  const tolerance = Math.max(relativeTolerance * rhsNorm, absoluteTolerance);
  const info = { rhsNorm, tolerance, freeDofs: rhs.length, nonzeros: matrix.nnz };
  for (let i = 0; i < rhs.length; i++) {
    if (matrix.get(i, i) <= 0) {
      throw new SparseSolveError({
        ...info,
        converged: false,
        reason: 'non-positive-diagonal',
        iterations: 0,
        residual: rhsNorm,
      });
    }
  }
  const initial = inertia ? s.velocity : s.displacement;
  const result = pcg(matrix, rhs, {
    x0: s.free.map((i) => (rhsNorm ? initial[i]! : 0)),
    maxIter: maxIterations,
    tol: rhsNorm ? tolerance / rhsNorm : tolerance,
    ...(preconditioner === 'jacobi' ? { preconditioner } : {}),
  });
  // PCG's recursively updated residual can drift in ill-conditioned systems.
  // Test the actual assembled equations before publishing a state change.
  const { x, iterations } = result;
  const applied = matrix.matvec(x);
  const residual = length(rhs.map((v, i) => v - applied[i]!));
  if (!Number.isFinite(residual) || residual > tolerance) {
    const reason = !Number.isFinite(residual)
      ? 'breakdown'
      : result.converged
        ? 'residual'
        : iterations >= maxIterations
          ? 'iteration-limit'
          : 'breakdown';
    throw new SparseSolveError({ ...info, converged: false, reason, iterations, residual });
  }
  return { x, report: { ...info, converged: true, reason: 'converged', iterations, residual } };
}

// Geometric stiffness can make the Newton tangent indefinite. Use the
// short-recurrence symmetric solver with a positive diagonal congruence DAD.
/** Solve a sparse tangent system. */
export function solveTangent(
  matrix: CsrMatrix,
  rhs: number[],
  controls: ReturnType<typeof sparseControls>
): { x: number[]; report: SparseSolveReport } {
  const { preconditioner, relativeTolerance, absoluteTolerance, maxIterations } = controls;
  const rhsNorm = scalar('right hand side norm', length(rhs), 'nonNegative');
  const tolerance = Math.max(absoluteTolerance, relativeTolerance * rhsNorm);
  let smallest = Infinity;
  const scale = rhs.map((_, i) => {
    const diag = preconditioner === 'jacobi' ? Math.abs(matrix.get(i, i)) : 1;
    const d = diag ? 1 / Math.sqrt(diag) : 1;
    smallest = Math.min(smallest, d);
    return d;
  });
  const scaled = (x: number[]) => x.map((v, i) => v * scale[i]!);
  const b = scaled(rhs);
  // ||D r|| >= min(D) ||r||. Require a little margin for Lanczos roundoff.
  const tol = Math.min(0.5, (0.5 * tolerance * smallest) / length(b));
  const result = minres((v: number[]) => scaled(matrix.matvec(scaled(v))), b, {
    tol,
    maxIter: maxIterations,
  });
  const x = scaled(result.x);
  const applied = matrix.matvec(x);
  const residual = length(rhs.map((v, i) => v - applied[i]!));
  const info = {
    iterations: result.iterations,
    residual,
    rhsNorm,
    tolerance,
    freeDofs: rhs.length,
    nonzeros: matrix.nnz,
  };
  if (!Number.isFinite(residual) || residual > tolerance || !x.every(Number.isFinite)) {
    const reason =
      !Number.isFinite(residual) || !x.every(Number.isFinite)
        ? 'breakdown'
        : result.iterations >= maxIterations
          ? 'iteration-limit'
          : 'residual';
    throw new SparseSolveError({ ...info, converged: false, reason });
  }
  return { x, report: { ...info, converged: true, reason: 'converged' } };
}
