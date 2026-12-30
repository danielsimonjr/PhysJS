import { eigh } from '@danielsimonjr/mathts-functions';
import { finite } from './common';
import type { StructuralMode } from './structure';

/** Compute vibration modes from the mass and stiffness of free coordinates. */
export function eigenmodes(
  free: readonly number[],
  stiffness: readonly (readonly number[])[],
  mass: (i: number, j: number) => number
): StructuralMode[] {
  if (!free.length) return [];
  const k = free.map((i) => free.map((j) => stiffness[i]![j]!));
  const m = free.map((i) => free.map((j) => mass(i, j)));
  const result = eigh(k, { b: m });
  const tolerance = Number.EPSILON * free.length * Math.abs(result.values.at(-1)!);
  return result.values.map((lambda, col) => {
    if (!Number.isFinite(lambda) || lambda < -tolerance)
      throw new RangeError('Invalid eigenvalue for a stable structure');
    const shape = new Float64Array(stiffness.length);
    for (const [row, i] of free.entries()) shape[i] = result.vectors[row]![col]!;
    return {
      frequency: Math.sqrt(lambda <= tolerance ? 0 : lambda) / (2 * Math.PI),
      shape: finite(shape),
    };
  });
}
