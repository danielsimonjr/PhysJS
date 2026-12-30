/** Optional frequency-based normal constraints with a separate relaxation pass. */
import { takesImpulse } from './partition';
import { applyImpulse, rowSpeed, scatterContact, type Row } from './solver';

/** Solver controls for contact stiffness, damping and restitution. */
export interface ContactResponse {
  readonly hertz: number;
  readonly dampingRatio: number;
  readonly maxSpeed: number;
  readonly restitutionIterations: number;
  readonly propagate: boolean;
  /** Solve sequential tangent rows after motion and normal relaxation, before restitution. */
  readonly frictionAfterMotion?: boolean;
}

/** Check the ranges of the contact response settings. */
export function validateResponse(response: ContactResponse) {
  const { hertz, dampingRatio, maxSpeed, restitutionIterations, propagate } = response;
  if (
    ![hertz, dampingRatio, maxSpeed].every((v) => Number.isFinite(v) && v >= 0) ||
    !Number.isSafeInteger(restitutionIterations) ||
    restitutionIterations < 0 ||
    restitutionIterations > 63 ||
    typeof propagate !== 'boolean' ||
    (response.frictionAfterMotion !== undefined &&
      typeof response.frictionAfterMotion !== 'boolean')
  )
    throw new RangeError('invalid contact response');
}

/** Implicit damped spring relative to the effective normal mass. Resolve the
 * velocity bias while advancing positions, then remove it from momentum. */
export class NormalResponse {
  private rows: {
    row: Row;
    mass: number;
    gapSpeed: number;
    bounce: number;
    passive: boolean;
    restitution: number;
    previous: number;
  }[] = [];
  constructor(
    private readonly dt: number,
    private readonly settings: ContactResponse,
    private readonly dims: number
  ) {}

  prepare(
    row: Row,
    depth: number,
    restitution: number,
    approach: number,
    threshold: number,
    fixed = !takesImpulse(row.a) || !takesImpulse(row.b),
    previous = 0
  ): Row {
    const { dt, settings } = this;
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
      restitution,
      previous,
      passive: !restitution && !settings.propagate,
    });
    return normal;
  }

  relax(
    afterCompression?: () => void,
    patches?: {
      speed(index: number): number | undefined;
      afterNormal(index: number): void;
    },
    ordered?: { contactOrder: number[]; run(normal: (index: number) => void): void }
  ) {
    function project(row: Row, mass: number, target: number) {
      const impulse = Math.max(0, row.impulse + mass * (target - rowSpeed(row)));
      applyImpulse(row, impulse - row.impulse);
      row.impulse = impulse;
    }
    // Live patches can measure integrated anchor displacement directly.
    // Capture all other speeds before modifying either shared endpoint.
    let rebound = false;
    for (let i = 0; i < this.rows.length; i++) {
      const p = this.rows[i]!;
      p.gapSpeed = Math.min(0, p.gapSpeed - (patches?.speed(i) ?? rowSpeed(p.row)));
      if ((!ordered || this.dims === 3) && !p.row.impulse && !p.previous) p.bounce = 0;
      if (p.bounce) rebound = true;
    }
    const normal = (i: number) => {
      const p = this.rows[i]!;
      project(p.row, p.mass, p.gapSpeed);
      patches?.afterNormal(i);
    };
    if (ordered) ordered.run(normal);
    else for (let i = 0; i < this.rows.length; i++) normal(i);
    afterCompression?.();
    if (ordered && this.dims === 2) {
      // Box2D uses Poisson restitution. An approaching contact can gain
      // compression during propagation, but cannot return more rebound
      // impulse than its coefficient times the compression paid to date.
      if (!this.rows.some((p) => p.restitution > 0)) return;
      const returned = new Float64Array(this.rows.length);
      for (let pass = 0; pass < this.settings.restitutionIterations; pass++) {
        for (const i of ordered.contactOrder) {
          const { row, mass, passive, bounce, gapSpeed, restitution } = this.rows[i]!;
          if (passive) continue;
          const compression = this.rows[i]!.previous + row.impulse - returned[i]!;
          const armed = bounce > 0 && compression > 0;
          const v = rowSpeed(row);
          let delta = Math.max(-row.impulse, mass * ((armed ? bounce : gapSpeed) - v));
          const incident = Math.max(0, Math.min(-mass * v, delta));
          if (armed)
            delta = Math.min(
              delta,
              incident + Math.max(0, restitution * (compression + incident) - returned[i]!)
            );
          returned[i] = returned[i]! + delta - incident;
          row.impulse += delta;
          applyImpulse(row, delta);
        }
      }
      return;
    }
    if (rebound)
      for (let i = 0; i < this.settings.restitutionIterations; i++) {
        const bounce = (p: (typeof this.rows)[number]) => {
          if (!p.passive) {
            project(p.row, p.mass, p.bounce || p.gapSpeed);
            if (p.row.planar?.scatter) scatterContact(p.row);
          }
        };
        if (ordered) for (const index of ordered.contactOrder) bounce(this.rows[index]!);
        else for (const p of this.rows) bounce(p);
      }
  }
}
