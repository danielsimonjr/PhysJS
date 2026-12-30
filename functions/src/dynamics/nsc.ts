/** Projected successive over-relaxation for rigid three-component contact blocks. */
import type { ContactManifold, World } from '@danielsimonjr/physjs-core';
import { add, cross, dot, scale, sub, type Vec } from '../collision/vector';
import { rejectUnknownKeys, requireRecord } from '../world/validate';
import { projectFrictionCone } from './friction-cone';
import type { Row, SolverBody, StepHooks } from './solver';
import { requireSlot } from '../world/handles';

/** Per-step settings for non-smooth contact. Supply the same settings after restoring a snapshot. */
export interface NscContactOptions {
  /** Contact relaxation factor in (0, 2). Defaults to 1. */
  readonly omega?: number;
  /** Pre-projection normal violation in m/s. Zero (default) requests all sweeps.
   * A positive tolerance permits early stopping on islands with contacts alone. */
  readonly tolerance?: number;
  /** Limit on outward correction for penetration, m/s. Defaults to 0.6. */
  readonly maxRecoverySpeed?: number;
  /** Threshold on outgoing rebound speed, m/s. Defaults to 0.15. */
  readonly minBounceSpeed?: number;
  /** Measure the rebound target before external loads (default) or after the free velocity update. */
  readonly bouncePhase?: 'incoming' | 'free';
  /** Defaults to 'bounded'. The 'chrono10' diagnostic requires warmStart: false.
   * WARNING: With rollingFriction > 0 and spinningFriction = 0, it applies
   * an unbounded twist reaction even at separated, unloaded contact points. */
  readonly spinProjection?: 'bounded' | 'chrono10';
}

const options = new Set([
  'omega',
  'tolerance',
  'maxRecoverySpeed',
  'minBounceSpeed',
  'bouncePhase',
  'spinProjection',
]);

export function validateNsc(world: World, hooks: StepHooks) {
  const settings = hooks.nscContact!;
  requireRecord('nscContact', settings);
  rejectUnknownKeys('nscContact', settings, options);
  const solver = world.solver.options;
  if (
    world.dims !== 3 ||
    hooks.contactResponse !== undefined ||
    solver?.contactStiffness !== undefined ||
    solver?.frictionModel === 'compression'
  )
    throw new RangeError(
      'nscContact requires a 3D rigid world without contactResponse, contact stiffness or compression friction'
    );
  for (const key of options) {
    const value = settings[key];
    if (key === 'spinProjection') {
      if (value !== undefined && value !== 'bounded' && value !== 'chrono10')
        throw new RangeError('invalid nscContact.spinProjection');
      if (value === 'chrono10' && solver?.warmStart !== false)
        throw new RangeError("nscContact.spinProjection 'chrono10' requires warmStart: false");
      continue;
    }
    if (key === 'bouncePhase') {
      if (value !== undefined && value !== 'incoming' && value !== 'free')
        throw new RangeError('invalid nscContact.bouncePhase');
      continue;
    }
    if (
      value !== undefined &&
      (typeof value !== 'number' ||
        !Number.isFinite(value) ||
        value < 0 ||
        (key === 'omega' && (value <= 0 || value >= 2)))
    )
      throw new RangeError('invalid nscContact.' + key);
  }
}

type Rates = ReadonlyMap<number, { v: Vec; w: Vec }>;
export interface NscState extends NscContactOptions {
  readonly entering?: Rates;
}

/** Capture just the bodies present in the selected contacts. Target-driven
 * kinematic velocities are already set, and no solver impulses are applied. */
export function prepareNsc(
  world: World,
  contacts: readonly ContactManifold[],
  options: NscContactOptions
): NscState {
  if (options.bouncePhase === 'free') return options;
  const entering = new Map<number, { v: Vec; w: Vec }>();
  const { linearVelocity, angularVelocity } = world.bodies.fields;
  for (const c of contacts)
    for (const h of [c.bodyA, c.bodyB]) {
      const slot = requireSlot(world.bodies, h);
      if (entering.has(slot)) continue;
      const start = slot * 3;
      entering.set(slot, {
        v: Array.from(linearVelocity.subarray(start, start + 3)),
        w: Array.from(angularVelocity.subarray(start, start + 3)),
      });
    }
  return { ...options, entering };
}

export function incomingSpeed(
  rates: Rates,
  a: SolverBody,
  b: SolverBody,
  arms: { a: Vec; b: Vec },
  normal: Vec
) {
  const velocity = (body: SolverBody, arm: Vec) => {
    // A dominant body can present a stationary surface to a second body.
    if (body.source && body.source.v !== body.v) return 0;
    const { v, w } = rates.get(body.slot)!;
    return dot(normal, v) + dot(cross(arm, normal), w);
  };
  return velocity(b, arms.b) - velocity(a, arms.a);
}

/** A rebound within a gap must cover that gap during the step. An active
 * rebound replaces penetration recovery, including when it is slower. */
export function nscTarget(
  settings: NscContactOptions,
  depth: number,
  dt: number,
  speed: number,
  restitution: number,
  skipRecovery: boolean
) {
  const outgoing = -speed * restitution;
  if (outgoing > (settings.minBounceSpeed ?? 0.15) && outgoing * dt > -depth) return outgoing;
  return Math.min(depth / dt, skipRecovery ? 0 : (settings.maxRecoverySpeed ?? 0.6));
}

/** Each force acts at its own surface. Keep the midpoint for manifold matching. */
export function nscWitness(mid: Vec, normal: Vec, depth: number) {
  const half = scale(normal, depth / 2);
  return { pointA: add(mid, half), pointB: sub(mid, half) };
}

export interface NscBlock extends ReturnType<typeof nscWitness> {
  readonly gain: number;
  readonly tolerance: number;
}

export function nscBlock(
  settings: NscContactOptions,
  witnesses: ReturnType<typeof nscWitness>,
  normal: Row,
  tangents: readonly Row[]
): NscBlock {
  // A common inverse of the mean diagonal retains a circular tangent disk.
  // A locked component contributes zero response to the trace.
  const rows = [normal, ...tangents].filter((r) => r.mass > 0);
  const trace = rows.reduce((sum, r) => sum + 1 / r.mass, 0);
  return {
    ...witnesses,
    gain: normal.mass > 0 && trace > 0 ? ((settings.omega ?? 1) * rows.length) / trace : 0,
    tolerance: settings.tolerance ?? 0,
  };
}

export function solveNsc(
  block: NscBlock,
  normal: Row,
  tangents: [Row, Row],
  friction: number,
  speed: (r: Row) => number,
  apply: (r: Row, delta: number) => void
) {
  const { gain } = block;
  const error = normal.target - speed(normal);
  const update = (r: Row) => (gain && r.mass ? r.impulse + gain * (r.target - speed(r)) : 0);
  const [x, y] = tangents;
  const tx = update(x),
    ty = update(y);
  const projected = projectFrictionCone(
    gain ? normal.impulse + gain * error : 0,
    Math.hypot(tx, ty),
    friction,
    1,
    1
  );
  const set = (r: Row, value: number) => {
    apply(r, value - r.impulse);
    r.impulse = value;
  };
  set(normal, projected.normal);
  set(x, tx * projected.shrink);
  set(y, ty * projected.shrink);
  return Math.max(0, error);
}
