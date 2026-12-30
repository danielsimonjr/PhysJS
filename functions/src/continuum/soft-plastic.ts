import { quaternionRotate } from '@danielsimonjr/mathts-functions';
import { cross, dot, scale } from '../collision/vector';
import type { SoftBody, SoftCell } from './soft-body';
import { fit } from './soft-cluster-frame';
import type { SoftElasticity } from './soft-elastic';
import { simplex } from './soft-volume';

// F = Fe Fp. Fp carries the permanent, volume-preserving change of rest
// frame. Keep it cell-local so neighbouring cells can flow independently.
const history = new WeakMap<SoftCell, number[][]>();
const identity = (d: number) =>
  Array.from({ length: d }, (_, i) => Array.from({ length: d }, (_, j) => Number(i === j)));
const strain = (A: number[][]) => A.map((r, i) => r.map((x, j) => x - Number(i === j)));
const columns = (A: number[][]) => A.map((_, i) => A.map((r) => r[i]!));
const det = (A: number[][]) =>
  A.length === 2 ? A[0]![0]! * A[1]![1]! - A[0]![1]! * A[1]![0]! : dot(A[0]!, cross(A[1]!, A[2]!));
function normalize(A: number[][]) {
  const J = det(A);
  if (!Number.isFinite(J) || J <= 1e-12) return;
  return A.map((row) => scale(row, J ** (-1 / A.length)));
}

/** Permanent deformation gradient from the authored cell to its relaxed frame. Returns a copy. */
export function softCellPlasticDeformation(s: SoftBody, index: number): number[][] {
  const c = s.cells[index];
  if (!Number.isInteger(index) || !c) throw new RangeError('invalid soft cell');
  return history.get(c)?.map((row) => row.slice()) ?? identity(s.world.dims);
}
export function clearCellFlow(s: SoftBody) {
  for (const c of s.cells) history.delete(c);
}
export function packCellFlow(s: SoftBody) {
  const matrices = s.cells.map((c) => history.get(c)?.map((row) => row.slice()));
  return matrices.some(Boolean) ? matrices : undefined;
}
export function restoreCellFlow(s: SoftBody, matrices: (number[][] | undefined)[]) {
  const d = s.world.dims;
  if (!Array.isArray(matrices) || matrices.length !== s.cells.length)
    throw new RangeError('invalid plastic cell count');
  for (const [i, A] of matrices.entries()) {
    if (A === undefined) continue;
    if (
      !Array.isArray(A) ||
      A.length !== d ||
      !A.every((r) => Array.isArray(r) && r.length === d && r.every(Number.isFinite)) ||
      !(Math.abs(det(A) - 1) < 1e-8)
    )
      throw new RangeError('invalid plastic cell deformation');
    history.set(
      s.cells[i]!,
      A.map((r) => r.slice())
    );
  }
}

export function cellGradient(s: SoftBody, c: SoftCell) {
  const A = history.get(c);
  const reference = c.nodes.map((i) => s.rest[i]!);
  const origin = reference[0]!;
  const relaxed = A
    ? reference.map((p) => A.map((r) => r.reduce((sum, v, i) => sum + v * (p[i]! - origin[i]!), 0)))
    : reference;
  return simplex(relaxed).gradient;
}

// Use beginning-of-step strains, exactly once per accepted step. Yield
// is insensitive to rigid rotation and uniform dilation. Project the trial
// plastic deformation onto the isochoric manifold before and after capping.
export function trialFlow(c: SoftCell, F: number[][], dt: number, m: Required<SoftElasticity>) {
  const d = F.length;
  if (!(det(F) > 1e-12)) return;
  const rotation = fit(F, d === 2)?.rotation;
  if (!rotation) return;
  const I = identity(d);
  const R = I.map((e) => quaternionRotate(rotation, [e[0]!, e[1]!, e[2] ?? 0]).slice(0, d));
  const axes = columns(F);
  const E = strain(R.map((r) => axes.map((v) => dot(r, v))));
  const mean = E.reduce((sum, r, i) => sum + r[i]!, 0) / d;
  const size = Math.hypot(...E.flatMap((r, i) => r.map((v, j) => v - (i === j ? mean : 0))));
  if (!(size > m.plasticYield)) return;
  const amount = Math.min(1, dt * m.plasticCreep * (1 - m.plasticYield / size));
  const prior = columns(history.get(c) ?? I);
  const update = E.map((r, i) => r.map((v, j) => I[i]![j]! + amount * v));
  let next = normalize(update.map((r) => prior.map((v) => dot(r, v))));
  if (!next) return;
  const change = strain(next);
  const norm = Math.hypot(...change.flat());
  if (norm > m.plasticMax)
    next = normalize(change.map((r, i) => r.map((v, j) => I[i]![j]! + (v * m.plasticMax) / norm)));
  if (next && Math.abs(det(next) - 1) < 1e-8) {
    const result = next;
    return () => {
      history.set(c, result);
    };
  }
  return;
}
