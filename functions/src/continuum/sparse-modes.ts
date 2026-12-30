import { eigh } from '@danielsimonjr/mathts-functions';
import { fields, finite, scalar } from './common';
import { reduced, type SparseMatrices } from './sparse-solver';
import type { SparseStructure, StructuralMode } from './structure';

/** Controls for the sparse vibration mode solver. */
export interface SparseModeOptions {
  /** Number of Ritz vectors retained between iterations, at least the requested count. */
  readonly blockSize?: number;
  /** Maximum number of subspace expansions. Defaults to 160. */
  readonly maxIterations?: number;
  /** Relative to squared angular frequency. Defaults to 1e-7. */
  readonly relativeTolerance?: number;
  /** Residual scaled by the inverse square root of the mass diagonal, in 1/s². Defaults to 128 times machine epsilon times the matrix infinity norm. */
  readonly absoluteTolerance?: number;
  /** Incomplete Cholesky with zero fill, diagonal scaling or no preconditioning. */
  readonly preconditioner?: 'ic0' | 'jacobi' | 'none';
}

/** Convergence information for the sparse mode calculation. */
export interface SparseModeReport {
  readonly converged: boolean;
  readonly reason: 'converged' | 'iteration-limit' | 'breakdown' | 'negative-eigenvalue';
  readonly iterations: number;
  readonly freeDofs: number;
  readonly nonzeros: number;
  readonly blockSize: number;
  /** Largest projected eigenproblem solved. */
  readonly maxSubspace: number;
  /** Shift in 1/s² applied only to the preconditioner. */
  readonly shift: number;
  /** Residual norms scaled by the mass diagonal, with bounds in frequency order. */
  readonly residuals: readonly number[];
  readonly tolerances: readonly number[];
}

/** Failure of the sparse vibration mode solver. */
export class SparseModeError extends RangeError {
  constructor(readonly report: SparseModeReport) {
    super(`Sparse modal analysis failed (${report.reason}) after ${report.iterations} iterations`);
    this.name = 'SparseModeError';
  }
}

type Vec = Float64Array;
interface Operator {
  data: Vec;
  indices: Int32Array;
  indptr: Int32Array;
  diagonal: Vec;
  scale: number;
}

function dot(x: Vec, y: Vec): number {
  let value = 0;
  for (let i = 0; i < x.length; i++) value += x[i]! * y[i]!;
  return value;
}

function add(x: Vec, y: Vec, scale: number): void {
  for (let i = 0; i < x.length; i++) x[i]! += scale * y[i]!;
}

// In diagonal-scaled coordinates B = D⁻¹ᐟ² M D⁻¹ᐟ². Lumped inertia
// gives the identity, while a consistent matrix requires B-orthogonality.
// Cache B q only for accepted basis vectors, which remain immutable.
function massMetric(s: SparseMatrices, inverseMass: Vec) {
  if (!s.massMatrix) return;
  const { data, indices, indptr } = reduced(s, 0, 1);
  for (let i = 0; i < inverseMass.length; i++)
    for (let p = indptr[i]!; p < indptr[i + 1]!; p++)
      data[p]! *= inverseMass[i]! * inverseMass[indices[p]!]!;
  const matrix = { data, indices, indptr };
  return { apply: (x: Vec) => multiply(matrix, x), basis: new WeakMap<Vec, Vec>() };
}
type Metric = ReturnType<typeof massMetric>;

// Twice-applied modified Gram–Schmidt also drops redundant search directions.
function append(basis: Vec[], x: Vec, metric: Metric): boolean {
  if (basis.length === x.length) return false;
  const start = dot(x, metric ? metric.apply(x) : x);
  for (let pass = 0; pass < 2; pass++) {
    for (const q of basis) add(x, q, -dot(metric ? metric.basis.get(q)! : q, x));
  }
  const bx = metric?.apply(x);
  const square = dot(x, bx ?? x);
  if (!Number.isFinite(square) || square <= 1e-20 * start) return false;
  const inverse = 1 / Math.sqrt(square);
  for (let i = 0; i < x.length; i++) {
    x[i]! *= inverse;
    if (bx) bx[i]! *= inverse;
  }
  if (bx) metric!.basis.set(x, bx);
  basis.push(x);
  return true;
}

function operator(s: SparseMatrices, inverseMass: Vec): Operator {
  // CsrMatrix getters supply independent arrays. Only the free block is scaled.
  const { data, indices, indptr } = reduced(s, 1, 0);
  const diagonal = new Float64Array(inverseMass.length);
  let norm = 0;
  for (let i = 0; i < diagonal.length; i++) {
    let sum = 0;
    for (let p = indptr[i]!; p < indptr[i + 1]!; p++) {
      const j = indices[p]!;
      data[p]! *= inverseMass[i]! * inverseMass[j]!;
      sum += Math.abs(data[p]!);
      if (i === j) diagonal[i] = data[p]!;
    }
    norm = Math.max(norm, sum);
  }
  scalar('mass-scaled stiffness norm', norm, 'nonNegative');
  // Keep every subsequent dot product dimensionless, even for extreme material units.
  if (norm) {
    for (let i = 0; i < data.length; i++) data[i]! /= norm;
    for (let i = 0; i < diagonal.length; i++) diagonal[i]! /= norm;
  }
  return { data, indices, indptr, diagonal, scale: norm };
}

function multiply(a: Pick<Operator, 'data' | 'indices' | 'indptr'>, x: Vec): Vec {
  const result = new Float64Array(x.length);
  for (let i = 0; i < x.length; i++) {
    let value = 0;
    for (let p = a.indptr[i]!; p < a.indptr[i + 1]!; p++) value += a.data[p]! * x[a.indices[p]!]!;
    result[i] = value;
  }
  return result;
}

// Interior Hermite members can cancel an entire twist/slope coupling
// in K while its Cholesky factor still needs that entry. For a chain in
// node order, retain the narrow lower skyline just for preconditioning.
// If any row spans more than the local bandwidth, fall back to IC(0).
function lowerSkyline(a: Operator, limit: number): Operator {
  const n = a.diagonal.length;
  const indptr = new Int32Array(n + 1);
  for (let i = 0; i < n; i++) {
    const first = a.indptr[i] === a.indptr[i + 1] ? i : Math.min(i, a.indices[a.indptr[i]!]!);
    const width = i - first;
    if (width > limit || indptr[i]! + width > 0x7fffffff) return a;
    indptr[i + 1] = indptr[i]! + width;
  }
  const data = new Float64Array(indptr[n]!);
  const indices = new Int32Array(data.length);
  for (let i = 0; i < n; i++) {
    const end = indptr[i + 1]!;
    for (let p = indptr[i]!; p < end; p++) indices[p] = i + p - end;
    for (let p = a.indptr[i]!; p < a.indptr[i + 1]! && a.indices[p]! < i; p++)
      data[end - i + a.indices[p]!] = a.data[p]!;
  }
  return { ...a, data, indices, indptr };
}

// IC(0) keeps the strict lower triangle in the original CSR pattern. A diagonal
// shift permits free rigid motions and handles nonpositive incomplete pivots.
function incomplete(a: Operator, shift: number): ((x: Vec) => void) | undefined {
  const { data, indices, indptr, diagonal } = a;
  const lower = new Float64Array(data.length),
    inverse = new Float64Array(diagonal.length);
  for (let i = 0; i < diagonal.length; i++) {
    let pivot = diagonal[i]! + shift;
    for (let p = indptr[i]!; p < indptr[i + 1]! && indices[p]! < i; p++) {
      const j = indices[p]!;
      let value = data[p]!,
        left = indptr[i]!,
        right = indptr[j]!;
      // Dot product over the intersection of columns preceding j.
      while (left < p && right < indptr[j + 1]!) {
        const l = indices[left]!,
          r = indices[right]!;
        if (l === r) {
          value -= lower[left]! * lower[right]!;
          left++;
          right++;
        } else if (l < r) left++;
        else right++;
      }
      lower[p] = value * inverse[j]!;
      pivot -= lower[p]! ** 2;
    }
    if (!(pivot > Number.EPSILON)) return;
    inverse[i] = 1 / Math.sqrt(pivot);
  }
  return (x) => {
    for (let i = 0; i < x.length; i++) {
      for (let p = indptr[i]!; p < indptr[i + 1]! && indices[p]! < i; p++)
        x[i]! -= lower[p]! * x[indices[p]!]!;
      x[i]! *= inverse[i]!;
    }
    for (let i = x.length - 1; i >= 0; i--) {
      x[i]! *= inverse[i]!;
      for (let p = indptr[i]!; p < indptr[i + 1]! && indices[p]! < i; p++)
        x[indices[p]!]! -= lower[p]! * x[i]!;
    }
  };
}

function prepare(a: Operator, method: SparseModeOptions['preconditioner']) {
  if (!a.scale || method === 'none') return { shift: 0, apply: (_x: Vec) => {} };
  if (method === 'jacobi') {
    const shift = a.diagonal.every((v) => v > 0) ? 0 : 1e-8;
    return {
      shift,
      apply: (x: Vec) => {
        for (let i = 0; i < x.length; i++) x[i]! /= a.diagonal[i]! + shift;
      },
    };
  }
  for (const shift of [0, 1e-8, 1e-5, 1e-3, 0.01, 0.1, 1.01]) {
    const apply = incomplete(a, shift);
    if (apply) return { shift, apply };
  }
  throw new RangeError('Unable to factor the modal preconditioner');
}

// A seeded independent block can resolve repeated eigenvalues that a single
// starting vector would represent by only one linear combination.
function initial(n: number, size: number, metric: Metric): Vec[] {
  const basis: Vec[] = [];
  let seed = 0x35838dd5;
  for (let j = 0; j < size; j++) {
    const x = new Float64Array(n);
    for (let i = 0; i < n; i++) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      x[i] = seed / 4294967296 - 0.5;
    }
    if (!append(basis, x, metric)) throw new RangeError('Rank deficient initial modal block');
  }
  return basis;
}

function projected(a: Operator, basis: Vec[]): number[][] {
  const products = basis.map((q) => multiply(a, q));
  const matrix = basis.map(() => new Array<number>(basis.length));
  for (const [i, x] of basis.entries()) {
    for (let j = 0; j <= i; j++) {
      const value = dot(x, products[j]!);
      matrix[i]![j] = matrix[j]![i] = value;
    }
  }
  return matrix;
}

/** Lowest undamped modes of K φ = ω² M φ by locally optimal block preconditioned conjugate gradients. */
export function sparseStructureModes(
  s: SparseStructure,
  count: number,
  options: SparseModeOptions = {}
): { modes: StructuralMode[]; report: SparseModeReport } {
  return sparseLinearModes(s, count, options);
}

export function sparseLinearModes(
  s: SparseMatrices,
  count: number,
  options: SparseModeOptions = {},
  skylineLimit = 0
): { modes: StructuralMode[]; report: SparseModeReport } {
  fields('sparse modes', options, [
    'blockSize',
    'maxIterations',
    'relativeTolerance',
    'absoluteTolerance',
    'preconditioner',
  ]);
  const n = s.free.length;
  if (!Number.isSafeInteger(count) || count < 1 || count > n)
    throw new RangeError('Expected a positive mode count no larger than the free dimension');
  const {
    blockSize = Math.min(n, count + Math.min(3, count)),
    maxIterations = 160,
    relativeTolerance = 1e-7,
    preconditioner = 'ic0',
  } = options;
  if (!Number.isSafeInteger(blockSize) || blockSize < count || blockSize > n)
    throw new RangeError('Invalid modal blockSize');
  if (!Number.isSafeInteger(maxIterations) || maxIterations < 1)
    throw new RangeError('Invalid modal maxIterations');
  if (!['ic0', 'jacobi', 'none'].includes(preconditioner))
    throw new RangeError('Unknown modal preconditioner');
  scalar('relativeTolerance', relativeTolerance, 'nonNegative');
  const inverseMass = Float64Array.from(
    s.free,
    (i) =>
      1 / Math.sqrt(scalar('nodal mass', s.massMatrix?.get(i, i) ?? s.mass![Math.floor(i / 3)]!))
  );
  const a = operator(s, inverseMass);
  const { absoluteTolerance = 128 * Number.EPSILON * a.scale } = options;
  scalar('absoluteTolerance', absoluteTolerance, 'nonNegative');
  if (relativeTolerance >= 1 || (absoluteTolerance === 0 && relativeTolerance === 0))
    throw new RangeError('Invalid modal tolerances');
  const { shift, apply } = prepare(
    skylineLimit ? lowerSkyline(a, skylineLimit) : a,
    preconditioner
  );
  const metric = massMetric(s, inverseMass);
  let basis = initial(n, blockSize, metric);
  let maxSubspace = 0;
  for (let iterations = 0; ; iterations++) {
    maxSubspace = Math.max(maxSubspace, basis.length);
    const residuals: number[] = [],
      tolerances: number[] = [];
    const report = (reason: SparseModeReport['reason']): SparseModeReport => ({
      converged: reason === 'converged',
      reason,
      iterations,
      freeDofs: n,
      nonzeros: a.data.length,
      blockSize,
      maxSubspace,
      shift: shift * a.scale,
      residuals,
      tolerances,
    });
    const { vectors } = eigh(projected(a, basis));
    const ritz: Vec[] = [],
      directions: Vec[] = [],
      corrections: Vec[] = [];
    const values: number[] = [];
    for (let j = 0; j < blockSize; j++) {
      const x = new Float64Array(n),
        p = new Float64Array(n);
      for (let k = 0; k < basis.length; k++) {
        add(x, basis[k]!, vectors[k]![j]!);
        if (k >= blockSize) add(p, basis[k]!, vectors[k]![j]!);
      }
      if (!append(ritz, x, metric)) throw new SparseModeError(report('breakdown'));
      // Recompute each Rayleigh quotient and residual from the sparse operator.
      const residual = multiply(a, x);
      const rayleigh = dot(x, residual);
      const roundoff = 32 * Number.EPSILON;
      if (rayleigh < -roundoff) throw new SparseModeError(report('negative-eigenvalue'));
      const scaled = rayleigh <= roundoff ? 0 : rayleigh;
      const lambda = scaled * a.scale;
      add(residual, metric ? metric.basis.get(x)! : x, -scaled);
      const error = a.scale * Math.sqrt(dot(residual, residual));
      if (!Number.isFinite(error)) throw new SparseModeError(report('breakdown'));
      const tolerance = Math.max(absoluteTolerance, relativeTolerance * lambda);
      if (j < count) {
        values.push(lambda);
        residuals.push(error);
        tolerances.push(tolerance);
      }
      if (error > tolerance) {
        apply(residual);
        corrections.push(residual);
        if (iterations) directions.push(p);
      }
    }
    if (residuals.every((value, j) => value <= tolerances[j]!)) {
      // Recomputed quotients can swap the ordering of a numerically repeated pair.
      const order = values.map((_, j) => j).sort((i, j) => values[i]! - values[j]!);
      const modes = order.map((j) => {
        const lambda = values[j]!;
        const shape = new Float64Array(s.stiffness.rows);
        for (const [k, i] of s.free.entries()) shape[i] = ritz[j]![k]! * inverseMass[k]!;
        return { frequency: Math.sqrt(lambda) / (2 * Math.PI), shape: finite(shape) };
      });
      return {
        modes,
        report: {
          ...report('converged'),
          residuals: order.map((j) => residuals[j]!),
          tolerances: order.map((j) => tolerances[j]!),
        },
      };
    }
    if (iterations === maxIterations) throw new SparseModeError(report('iteration-limit'));
    basis = ritz;
    for (const v of corrections) append(basis, v, metric);
    for (const v of directions) append(basis, v, metric);
    if (basis.length === blockSize) throw new SparseModeError(report('breakdown'));
  }
}
