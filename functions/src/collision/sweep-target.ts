import type { ShapeDescriptor } from '@danielsimonjr/physjs-core';
import { kernelOf } from './shape-kernels';

/** Default length tolerance in both pinned Box engines, in metres. */
export const BOX_LINEAR_SLOP = 0.005;

/** Validate the optional Box-style core target independently of query candidates. */
export function checkLinearSlop(linearSlop: number | undefined, margin: number | undefined) {
  if (linearSlop === undefined) return;
  if (!Number.isFinite(linearSlop) || linearSlop <= 0 || !Number.isFinite(1.25 * linearSlop))
    throw new RangeError('linearSlop must be finite and positive');
  if (margin !== undefined)
    throw new RangeError('linearSlop cannot be combined with skin or targetDistance');
}

/** A positive clearance between cores can correspond to a negative surface gap. */
export function sweepTarget(a: ShapeDescriptor, b: ShapeDescriptor, linearSlop: number) {
  const radii = kernelOf(a).radius(a) + kernelOf(b).radius(b);
  return Math.max(linearSlop - radii, -linearSlop);
}
