/** Rolling and spinning resistance, shared by rigid and reduced-coordinate contacts. */
import { invertResponse } from './response';
import type { CachedImpulse, ShapeDescriptor } from '@danielsimonjr/physjs-core';
import { hullInnerRadius } from '../collision/hull';
import { AXES, add, dot, scale } from '../collision/vector';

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
  /** Adhesion pull included in a normal impulse, N s. Zero or absent without adhesion. */
  readonly adhesionImpulse?: number;
}

/** Compressive load that bounds friction and resistance. The net normal impulse
 * of an adhesive contact can be tensile while its surfaces remain pressed. */
export function contactLoad(normal: Impulse) {
  return Math.max(0, normal.impulse + (normal.adhesionImpulse ?? 0));
}

function totalLoad(normals: Impulse[]) {
  return normals.reduce((sum, r) => sum + contactLoad(r), 0);
}

type Angular = NonNullable<CachedImpulse['angular']>;
type Kind = Exclude<keyof Angular, 'dt'>;

/** The rows of each block share one Euclidean impulse bound. Keep all
 * fields plain so worker messages preserve the constraint graph. */
export interface RollingBlock<R> {
  kind: Kind;
  axes: number[][];
  length: number;
  normals: R[];
  rows: R[];
  mass: number[][];
  /** Projection onto the range of the response for singular blocks. */
  range?: number[][];
  /** Relaxation of a diagnostic, load-independent Chrono 10 twist row. */
  chronoSpinOmega?: number;
}

interface Point<R> {
  normal: R;
  resistance: RollingBlock<R>[];
  rolling?: RollingBlock<R> | undefined;
}

type Make<R> = (axis: number[]) => R;
type Coupling<R> = (a: R, b: R) => number;

function block<R extends Impulse>(
  kind: Kind,
  axes: number[][],
  length: number,
  normals: R[],
  make: Make<R>,
  coupling: Coupling<R>
): RollingBlock<R> {
  const rows = axes.map((axis) => make(axis));
  if (rows.length === 1) {
    const inverse = coupling(rows[0]!, rows[0]!);
    return {
      kind,
      axes,
      length,
      normals,
      rows,
      mass: [[inverse > 0 ? 1 / inverse : 0]],
      ...(inverse <= 0 && { range: [[0]] }),
    };
  }
  // K = J M^-1 J^T on the chosen angular axes. Pad a tangent disk
  // to 3x3 with zeros. Project warm starts onto mobile modes only.
  const response = new Array<number>(9).fill(0);
  rows.forEach((r, i) =>
    rows.forEach((s, j) => {
      response[3 * i + j] = coupling(r, s);
    })
  );
  return {
    kind,
    axes,
    length,
    normals,
    rows,
    ...invertResponse(response, rows.length),
  };
}

/** One length-scaled couple per point, independent of the optional
 * dimensionless, radius-scaled couple shared across the manifold. */
export function pointResistance<R extends Impulse>(
  dims: 2 | 3,
  normal: R,
  axis: number[],
  tangents: number[][],
  rolling: number,
  spinning: number,
  make: Make<R>,
  coupling: Coupling<R>,
  chronoSpinOmega?: number
) {
  const blocks: RollingBlock<R>[] = [];
  if (rolling)
    blocks.push(
      block('rolling', dims === 2 ? [[0, 0, 1]] : tangents, rolling, [normal], make, coupling)
    );
  if (dims === 3 && (spinning || (rolling && chronoSpinOmega))) {
    const spin = block('spinning', [axis], spinning, [normal], make, coupling);
    if (!spinning && chronoSpinOmega) spin.chronoSpinOmega = chronoSpinOmega;
    blocks.push(spin);
  }
  return blocks;
}

/** Build the rolling resistance block for a contact. */
export function rollingBlock<R extends Impulse>(
  dims: 2 | 3,
  length: number,
  normals: R[],
  make: Make<R>,
  coupling: Coupling<R>
) {
  const axes = (dims === 2 ? [AXES[2]!] : AXES).map((axis) => [...axis]);
  return block('radius', axes, length, normals, make, coupling);
}

function multiply(matrix: number[][], vector: number[]) {
  return matrix.map((r) => r.reduce((s, m, i) => s + m * vector[i]!, 0));
}

function bound(values: number[], limit: number) {
  const norm = Math.hypot(...values);
  if (norm <= limit) return values;
  const factor = limit / norm;
  return values.map((v) => v * factor);
}

function seed<R extends Impulse>(
  b: RollingBlock<R>,
  normal: number,
  prior: Angular,
  dt: number,
  apply: (row: R, delta: number) => void
) {
  const old = prior[b.kind];
  if (!old) return;
  const values = b.axes.map((axis) => dot(axis, old) * (dt / prior.dt));
  if (!values.every(Number.isFinite)) return;
  const mobile = b.range ? multiply(b.range, values) : values;
  const next = bound(mobile, b.length * normal);
  b.rows.forEach((r, i) => apply(r, next[i]!));
}

/** Match shared couples one point at a time. Missing or retired points
 * contribute nothing. Each surviving share is bounded by its own load. */
export function seedResistance<R extends Impulse>(
  p: Point<R>,
  prior: CachedImpulse | undefined,
  dt: number,
  apply: (row: R, delta: number) => void
) {
  if (!prior?.angular) return;
  const load = contactLoad(p.normal);
  if (!(load > 0)) return;
  for (const b of p.resistance) seed(b, load, prior.angular, dt, apply);
  if (p.rolling) seed(p.rolling, load, prior.angular, dt, apply);
}

/** Apply the projected change. The caller updates each row's accumulated impulse. */
function sweep<R extends Impulse>(
  b: RollingBlock<R>,
  speed: ((row: R) => number) | undefined,
  apply: (row: R, delta: number) => void
) {
  if (b.chronoSpinOmega !== undefined) {
    // The native zero spinning-length branch skips the axial bound while
    // rolling is active. A single scalar twist row remains in the block.
    const row = b.rows[0]!;
    if (speed) apply(row, -b.chronoSpinOmega * b.mass[0]![0]! * speed(row));
    return;
  }
  const correction = speed && multiply(b.mass, b.rows.map(speed));
  const requested = b.rows.map((r, i) => r.impulse - (correction?.[i] ?? 0));
  const next = bound(requested, b.length * totalLoad(b.normals));
  b.rows.forEach((r, i) => apply(r, next[i]! - r.impulse));
}

/** Omit speed to clip the existing impulse after a change in normal load. */
export function sweepResistance<R extends Impulse>(
  p: Point<R>,
  speed: ((row: R) => number) | undefined,
  apply: (row: R, delta: number) => void
) {
  for (const b of p.resistance) sweep(b, speed, apply);
  if (p.rolling && p.rolling.normals.at(-1) === p.normal) sweep(p.rolling, speed, apply);
}

/** Keep each law separate. A rotating normal must never turn an old
 * rolling couple into a new twist, or vice versa. */
export function cacheResistance<R extends Impulse>(p: Point<R>, dt: number): Angular | undefined {
  if (!(p.rolling || p.resistance.length)) return;
  // An unloaded diagnostic spin row is reportable but never warm-started.
  const share = contactLoad(p.normal);
  if (!share && !p.resistance.some((b) => b.chronoSpinOmega !== undefined)) return;
  const result: Partial<Record<Kind, number[]>> = {};
  const collect = (b: RollingBlock<R>, fraction: number) => {
    const value = b.rows.reduce(
      (v, r, i) => add(v, scale(b.axes[i]!, r.impulse * fraction)),
      [0, 0, 0]
    );
    if (value.some(Boolean)) result[b.kind] = value;
  };
  for (const b of p.resistance) collect(b, 1);
  if (p.rolling) {
    const load = totalLoad(p.rolling.normals);
    if (load) collect(p.rolling, share / load);
  }
  if (result.radius || result.rolling || result.spinning) return { dt, ...result };
  return undefined;
}

/** Sum the angular resistance contributions or return a zero vector. */
export function totalResistance(angular: Angular | undefined) {
  const zero = [0, 0, 0];
  return angular
    ? add(add(angular.rolling ?? zero, angular.spinning ?? zero), angular.radius ?? zero)
    : zero;
}
