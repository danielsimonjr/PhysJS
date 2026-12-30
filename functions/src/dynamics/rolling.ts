/** Radius-scaled angular resistance, shared by rigid and reduced-coordinate contacts. */
import { eigSym3 } from '@danielsimonjr/mathts-functions';
import type { ShapeDescriptor } from '@danielsimonjr/physjs-core';
import { hullInnerRadius } from '../collision/hull';
import { AXES } from '../collision/vector';

function radius(shape: ShapeDescriptor) {
  if ('borderRadius' in shape) return shape.borderRadius;
  if ('radius' in shape) return shape.radius;
  if (shape.type === 'box')
    return 0.25 * Math.min(shape.halfExtents[0]!, shape.halfExtents[1]!, shape.halfExtents[2]!);
  if (shape.type === 'convexPolyhedron') return 0.25 * hullInnerRadius(shape);
  return 0;
}

/** Compute a rolling resistance length from the shapes and coefficient. */
export function rollingLength(a: ShapeDescriptor, b: ShapeDescriptor, coefficient: number) {
  if (!coefficient) return 0;
  return Math.min(Number.MAX_VALUE, coefficient * Math.max(radius(a), radius(b)));
}

interface Impulse {
  impulse: number;
}

/** One angular impulse per manifold. Keep the block plain for worker messages. */
export interface RollingBlock<R> {
  length: number;
  normals: R[];
  rows: R[];
  mass: number[][];
}

/** Build the rolling resistance block for a contact. */
export function rollingBlock<R extends Impulse>(
  dims: 2 | 3,
  length: number,
  normals: R[],
  make: (axis: number[]) => R,
  coupling: (a: R, b: R) => number
): RollingBlock<R> {
  const rows = (dims === 2 ? [AXES[2]!] : AXES).map((axis) => make([...axis]));
  if (dims === 2) {
    const inverse = coupling(rows[0]!, rows[0]!);
    return { length, normals, rows, mass: [[inverse > 0 ? 1 / inverse : 0]] };
  }
  // K = J M^-1 J^T on world angular axes. Invert only mobile modes
  // so locks and mechanisms with fewer than three movable axes remain valid.
  const response = rows.flatMap((a) => rows.map((b) => coupling(a, b)));
  const scale = Math.max(...response.map(Math.abs));
  const eigen = new Float64Array(3),
    axes = new Float64Array(9);
  if (scale > 0)
    eigSym3(
      eigen,
      axes,
      response.map((v) => v / scale)
    );
  const mass = rows.map((_, i) =>
    rows.map((_, j) =>
      eigen.reduce(
        (sum, value, k) =>
          value > 1e-12 ? sum + (axes[3 * k + i]! * axes[3 * k + j]!) / value / scale : sum,
        0
      )
    )
  );
  return { length, normals, rows, mass };
}

/** Apply the projected change. The caller updates the row's accumulated impulse. */
export function sweepRolling<R extends Impulse>(
  block: RollingBlock<R>,
  speed: (row: R) => number,
  apply: (row: R, delta: number) => void
) {
  const { rows, normals, mass } = block;
  const limit = block.length * normals.reduce((sum, r) => sum + r.impulse, 0);
  const omega = rows.map(speed);
  const requested = rows.map(
    (r, i) => r.impulse - mass[i]!.reduce((sum, m, j) => sum + m * omega[j]!, 0)
  );
  const norm = Math.hypot(...requested);
  const factor = norm > limit ? limit / norm : 1;
  rows.forEach((r, i) => apply(r, requested[i]! * factor - r.impulse));
}
