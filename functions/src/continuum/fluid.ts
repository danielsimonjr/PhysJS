import { neighbors } from './neighbors';
import { fields, finite, gravity, scalar, vector } from './common';

/** Spatial limits for fluid particles. */
export interface FluidBounds {
  /** Allowed range of particle centres in metres. */
  readonly min: readonly number[];
  readonly max: readonly number[];
  readonly restitution?: number;
}

/** Initial state and controls for a fluid model. */
export interface FluidOptions {
  readonly positions: readonly (readonly number[])[];
  readonly velocities?: readonly (readonly number[])[];
  /** Uniform particle mass in kg. */
  readonly particleMass: number;
  /** Smoothing support radius h in metres. */
  readonly radius: number;
  readonly restDensity: number;
  /** Equation of state coefficient c² in m²/s². */
  readonly stiffness: number;
  /** Dynamic viscosity in Pa s. */
  readonly viscosity?: number;
  readonly gravity?: readonly number[];
  readonly bounds?: FluidBounds;
}

/** Particle state for the fluid simulation. */
export interface Fluid {
  readonly type: 'fluid';
  readonly particleMass: number;
  readonly radius: number;
  readonly restDensity: number;
  readonly stiffness: number;
  readonly viscosity: number;
  readonly gravity: readonly number[];
  readonly bounds?: Required<FluidBounds>;
  /** Flat xyz triples. */
  readonly position: Float64Array;
  readonly velocity: Float64Array;
  readonly density: Float64Array;
  readonly pressure: Float64Array;
  time: number;
}

/** Poly6 density includes self-contribution. Clamp negative pressure at free surfaces. */
export function sample(
  s: Fluid,
  x: Float64Array
): { density: Float64Array; pressure: Float64Array } {
  const h = s.radius;
  const self = (315 * s.particleMass) / (64 * Math.PI * h ** 3);
  const density = new Float64Array(x.length / 3).fill(scalar('kernel weight', self));
  neighbors(x, h, (i, j, r) => {
    const contribution = self * (1 - (r / h) ** 2) ** 3;
    density[i] = density[i]! + contribution;
    density[j] = density[j]! + contribution;
  });
  const pressure = density.map((rho) => s.stiffness * Math.max(0, rho - s.restDensity));
  return { density: finite(density), pressure: finite(pressure) };
}

/** Validate the fluid options and initialize the particle state. */
export function createFluid(options: FluidOptions): Fluid {
  fields('fluid', options, [
    'positions',
    'velocities',
    'particleMass',
    'radius',
    'restDensity',
    'stiffness',
    'viscosity',
    'gravity',
    'bounds',
  ]);
  const { positions, velocities, bounds } = options;
  if (!Array.isArray(positions) || !positions.length)
    throw new TypeError('Expected non-empty positions');
  if (
    velocities !== undefined &&
    (!Array.isArray(velocities) || velocities.length !== positions.length)
  )
    throw new TypeError('Expected one velocity per particle');
  let walls: Required<FluidBounds> | undefined;
  if (bounds !== undefined) {
    fields('bounds', bounds, ['min', 'max', 'restitution']);
    const min = vector('min', bounds.min),
      max = vector('max', bounds.max);
    for (let d = 0; d < 3; d++) if (min[d]! >= max[d]!) throw new RangeError('Empty fluid bounds');
    walls = {
      min,
      max,
      restitution:
        bounds.restitution === undefined
          ? 0
          : scalar('restitution', bounds.restitution, 'unitInterval'),
    };
  }
  const position = new Float64Array(positions.length * 3);
  const velocity = new Float64Array(position.length);
  for (let i = 0; i < positions.length; i++) {
    const p = vector('position', positions[i]);
    if (walls)
      for (let d = 0; d < 3; d++)
        if (p[d]! < walls.min[d]! || p[d]! > walls.max[d]!)
          throw new RangeError('Particle outside fluid bounds');
    position.set(p, 3 * i);
    if (velocities !== undefined) velocity.set(vector('velocity', velocities[i]), 3 * i);
  }
  const state: Fluid = {
    type: 'fluid',
    position,
    velocity,
    time: 0,
    gravity: gravity(options.gravity),
    particleMass: scalar('particleMass', options.particleMass),
    radius: scalar('radius', options.radius),
    restDensity: scalar('restDensity', options.restDensity),
    stiffness: scalar('stiffness', options.stiffness),
    viscosity:
      options.viscosity === undefined ? 0 : scalar('viscosity', options.viscosity, 'nonNegative'),
    ...(walls ? { bounds: walls } : {}),
    pressure: new Float64Array(positions.length),
    density: new Float64Array(positions.length),
  };
  return Object.assign(state, sample(state, position));
}

/** Symmetric pressure and viscous forces, followed by semi-implicit Euler. */
export function advanceFluidParticles(
  s: Fluid,
  dt: number,
  count = s.position.length / 3
): Float64Array {
  const {
    position: x,
    velocity: v,
    radius: h,
    particleMass: m,
    bounds,
    pressure: p,
    density: rho,
  } = s;
  const acceleration = new Float64Array(x.length);
  for (let i = 0; i < 3 * count; i += 3) acceleration.set(s.gravity, i);
  neighbors(x, h, (i, j, r) => {
    // Boundary markers are appended after the fluid particles. Only
    // fluid-fluid and fluid-boundary pairs exchange momentum.
    if (i >= count && j >= count) return;
    const q = 1 - r / h;
    // Spiky pressure gradient and viscosity Laplacian, both with compact support h.
    const pressure =
      r === 0
        ? 0
        : ((p[i]! / rho[i]! ** 2 + p[j]! / rho[j]! ** 2) * 45 * m * q * q) / (Math.PI * h ** 4 * r);
    const viscosity = (45 * s.viscosity * m * q) / (Math.PI * h ** 5 * rho[i]! * rho[j]!);
    for (let d = 0; d < 3; d++) {
      const a = 3 * i + d,
        b = 3 * j + d;
      const value = pressure * (x[a]! - x[b]!) + viscosity * (v[b]! - v[a]!);
      acceleration[a] = acceleration[a]! + value;
      acceleration[b] = acceleration[b]! - value;
    }
  });
  finite(acceleration);
  for (let a = 0; a < 3 * count; a++) {
    v[a] = v[a]! + dt * acceleration[a]!;
    x[a] = x[a]! + dt * v[a]!;
    if (bounds) {
      const min = bounds.min[a % 3]!,
        max = bounds.max[a % 3]!;
      if (x[a]! < min || x[a]! > max) {
        x[a] = Math.max(min, Math.min(max, x[a]!));
        v[a] = -bounds.restitution * v[a]!;
      }
    }
  }
  finite(v);
  finite(x);
  return acceleration;
}

/** Advance equal substeps and publish pressure and density at the final positions. */
export function stepFluid(s: Fluid, dt: number, substeps = 1): void {
  scalar('dt', dt);
  scalar('time', s.time + dt);
  if (!Number.isSafeInteger(substeps) || substeps < 1)
    throw new RangeError('Expected a positive integer substep count');
  const h = scalar('substep dt', dt / substeps);
  const work = { ...s, position: s.position.slice(), velocity: s.velocity.slice() };
  for (let i = 0; i < substeps; i++) {
    Object.assign(work, sample(work, work.position));
    advanceFluidParticles(work, h);
  }
  const { density, pressure } = sample(work, work.position);
  s.position.set(work.position);
  s.velocity.set(work.velocity);
  s.density.set(density);
  s.pressure.set(pressure);
  s.time += dt;
}

/** Acoustic and viscous timestep estimate. Strong external forces may require a shorter step. */
export function fluidTimeStep(s: Fluid): number {
  let speed = 0;
  for (let i = 0; i < s.velocity.length; i += 3)
    speed = Math.max(speed, Math.hypot(s.velocity[i]!, s.velocity[i + 1]!, s.velocity[i + 2]!));
  const acoustic = (0.25 * s.radius) / (speed + Math.sqrt(s.stiffness));
  const viscous =
    s.viscosity === 0 ? Infinity : (0.125 * s.radius ** 2 * s.restDensity) / s.viscosity;
  return scalar('estimated dt', Math.min(acoustic, viscous));
}
