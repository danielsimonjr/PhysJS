/** Optional frequency-based normal constraints with a separate relaxation pass. */
import type { World } from '@danielsimonjr/physjs-core';
import { applyImpulse, rowSpeed, type Row, type SolverBody } from './solver';

export interface ContactResponse {
  readonly hertz: number;
  readonly dampingRatio: number;
  readonly maxSpeed: number;
  readonly restitutionIterations: number;
  readonly propagate: boolean;
}

export function validateResponse(response: ContactResponse) {
  const { hertz, dampingRatio, maxSpeed, restitutionIterations, propagate } = response;
  if (
    ![hertz, dampingRatio, maxSpeed].every((v) => Number.isFinite(v) && v >= 0) ||
    !Number.isSafeInteger(restitutionIterations) ||
    restitutionIterations < 0 ||
    restitutionIterations > 63 ||
    typeof propagate !== 'boolean'
  )
    throw new RangeError('invalid contact response');
}

/** Implicit damped spring relative to the effective normal mass. Resolve the
 * velocity bias while advancing positions, then remove it from momentum. */
export class NormalResponse {
  private rows: { row: Row; mass: number; gapSpeed: number; bounce: number; passive: boolean }[] =
    [];
  constructor(
    private readonly dt: number,
    private readonly settings: ContactResponse,
    private readonly dims: number
  ) {}

  prepare(row: Row, depth: number, restitution: number, approach: number, threshold: number): Row {
    const { dt, settings } = this;
    const fixed = !row.a.inverseMass || !row.b.inverseMass;
    const frequency = Math.min(settings.hertz, 0.125 / dt) * (fixed ? 2 : 1);
    const omega = 2 * Math.PI * frequency;
    const damping = fixed && this.dims === 3 ? settings.dampingRatio : 2 * settings.dampingRatio;
    const denominator = damping + dt * omega;
    const strength = dt * omega * denominator;
    const ratio = strength / (1 + strength);
    const mass = row.mass;
    let normal = row;
    if (depth >= 0 && mass > 0) {
      // A disabled spring still participates in the hard relaxation pass.
      normal =
        ratio > 0 && Number.isFinite(1 / (mass * strength))
          ? {
              ...row,
              target: Math.min((depth * omega) / denominator, settings.maxSpeed / ratio),
              mass: mass * ratio,
              softness: 1 / (mass * strength),
            }
          : { ...row, mass: 0, target: 0 };
    }
    this.rows.push({
      row: normal,
      mass,
      gapSpeed: depth / dt,
      bounce: approach > threshold ? approach * restitution : 0,
      passive: !restitution && !settings.propagate,
    });
    return normal;
  }

  relax(world: World, bodies: Map<number, SolverBody>) {
    // The position phase may have capped speed or advanced an asymmetric spin.
    const f = world.bodies.fields;
    for (const { slot, v, w } of bodies.values()) {
      v.splice(0, 3, ...f.linearVelocity.subarray(3 * slot, 3 * slot + 3));
      w.splice(0, 3, ...f.angularVelocity.subarray(3 * slot, 3 * slot + 3));
    }
    function project(row: Row, mass: number, target: number) {
      const impulse = Math.max(0, row.impulse + mass * (target - rowSpeed(row)));
      applyImpulse(row, impulse - row.impulse);
      row.impulse = impulse;
    }
    // Estimate the new gap from the actual displacement along each fixed
    // normal. Capture every velocity before modifying either shared endpoint.
    let rebound = false;
    for (const p of this.rows) {
      p.gapSpeed = Math.min(0, p.gapSpeed - rowSpeed(p.row));
      if (!p.row.impulse) p.bounce = 0;
      if (p.bounce) rebound = true;
    }
    for (const p of this.rows) project(p.row, p.mass, p.gapSpeed);
    if (rebound)
      for (let i = 0; i < this.settings.restitutionIterations; i++)
        for (const p of this.rows) if (!p.passive) project(p.row, p.mass, p.bounce || p.gapSpeed);
  }
}
