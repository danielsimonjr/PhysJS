/** Position constraints on a mover's translation, independent of rigid-body contacts. */
import type { NumericInput } from '@danielsimonjr/physjs-core';
import { readValue } from '../world/validate';
import { add, dot, length, scale } from './vector';

/** A unit normal pointing out of the obstacle. The allowed displacements
 * satisfy dot(normal, delta) >= offset, up to the mover tolerance. */
export interface CollisionPlane {
  readonly normal: NumericInput;
  readonly offset: number;
  /** Maximum correction in metres. Defaults to Infinity. */
  readonly pushLimit?: number;
  /** Clip inward velocity after a positive push. Defaults to true. */
  readonly clipVelocity?: boolean;
}

/** Collision plane with the solver response for that plane. */
export type SolvedPlane<P extends CollisionPlane = CollisionPlane> = Omit<
  P,
  'normal' | 'push' | 'pushLimit' | 'clipVelocity'
> & {
  readonly normal: readonly number[];
  /** Accumulated outward correction in metres. */
  readonly push: number;
  readonly pushLimit: number;
  readonly clipVelocity: boolean;
};

/** Corrected displacement and results for the individual collision planes. */
export interface PlaneSolverResult<P extends CollisionPlane = CollisionPlane> {
  readonly delta: number[];
  /** Zero-based index of the converged sweep, or 20 if the sweep limit was reached. */
  readonly iterationCount: number;
  /** In input order, retaining metadata such as the mover's collider handles. */
  readonly planes: readonly SolvedPlane<P>[];
}

// Box2D 3.2.0 and Box3D 0.1.0 both use this distance in metre-scaled scenes.
export const moverSlop = 0.005;
const sweepLimit = 20;

function vectorOf(name: string, vector: NumericInput) {
  if (vector.length !== 2 && vector.length !== 3)
    throw new TypeError(name + ' requires a planar or spatial vector');
  return readValue(name, vector, { components: vector.length, rule: 'finite' });
}

function readNormal(value: NumericInput, dims: number) {
  const normal = readValue('plane normal', value, { components: dims, rule: 'finite' });
  if (Math.abs(length(normal) - 1) > 1e-6) throw new RangeError('expected a unit plane normal');
  return normal;
}

function clips(value?: boolean) {
  if (value !== undefined && typeof value !== 'boolean')
    throw new TypeError('clipVelocity must be boolean');
  return value ?? true;
}

function project(v: number[], normal: number[], correction: number) {
  const next = add(v, scale(normal, correction));
  if (!next.every(Number.isFinite)) throw new RangeError('mover correction out of range');
  return next;
}

/**
 * Project a desired displacement onto ordered contact planes. Each plane
 * can spend or release its own limited push as later planes change the result.
 * The input planes and displacement are left untouched.
 */
export function solvePlanes<P extends CollisionPlane>(
  targetDelta: NumericInput,
  planes: readonly P[]
): PlaneSolverResult<P> {
  let delta = vectorOf('targetDelta', targetDelta);
  const rows = planes.map((p) => {
    const pushLimit = p.pushLimit === undefined ? Infinity : p.pushLimit;
    if (typeof pushLimit !== 'number' || !(pushLimit >= 0))
      throw new RangeError('expected a non-negative pushLimit');
    if (!Number.isFinite(p.offset)) throw new RangeError('expected a finite plane offset');
    return {
      ...p,
      normal: readNormal(p.normal, delta.length),
      clipVelocity: clips(p.clipVelocity),
      pushLimit,
      push: 0,
    };
  });
  for (let sweep = 0; sweep < sweepLimit; sweep++) {
    let travel = 0;
    for (const row of rows) {
      const gap = dot(row.normal, delta) - row.offset;
      if (!Number.isFinite(gap)) throw new RangeError('plane separation out of range');
      const previous = row.push;
      row.push = Math.min(row.pushLimit, Math.max(0, previous - (gap + moverSlop)));
      const change = row.push - previous;
      if (change !== 0) delta = project(delta, row.normal, change);
      travel += Math.abs(change);
    }
    if (travel < moverSlop) return { delta, planes: rows, iterationCount: sweep };
  }
  return { delta, planes: rows, iterationCount: sweepLimit };
}

/** Remove inward velocity once per active plane, in the order used by solvePlanes. */
export function clipVector(
  vector: NumericInput,
  planes: readonly {
    readonly normal: NumericInput;
    readonly push: number;
    readonly clipVelocity?: boolean;
  }[]
): number[] {
  let v = vectorOf('vector', vector);
  for (const plane of planes) {
    const n = readNormal(plane.normal, v.length);
    if (!Number.isFinite(plane.push) || plane.push < 0)
      throw new RangeError('expected a finite non-negative push');
    if (!clips(plane.clipVelocity) || !plane.push) continue;
    const inward = -dot(n, v);
    if (!Number.isFinite(inward)) throw new RangeError('normal speed out of range');
    if (inward > 0) v = project(v, n, inward);
  }
  return v;
}
