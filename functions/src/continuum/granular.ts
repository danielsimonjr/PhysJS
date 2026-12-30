import { fields, finite, gravity, scalar, vector } from './common';
import { neighbors } from './neighbors';
import { AXES, add, sub, scale, dot, length, cross, neg } from '../collision/vector';

/** Initial conditions and controls for granular particles. */
export interface GranularOptions {
  readonly positions: readonly (readonly number[])[];
  readonly velocities?: readonly (readonly number[])[];
  readonly spins?: readonly (readonly number[])[];
  readonly radius: number;
  readonly particleMass: number;
  /** Normal contact stiffness in N/m. */
  readonly stiffness: number;
  /** Normal dashpot coefficient in N s/m. */
  readonly damping?: number;
  readonly friction?: number;
  readonly gravity?: readonly number[];
  /** Physical wall planes. */
  readonly bounds?: { readonly min: readonly number[]; readonly max: readonly number[] };
}

/** State of a granular particle system. */
export interface Granular {
  readonly type: 'granular';
  readonly position: Float64Array;
  readonly velocity: Float64Array;
  readonly spin: Float64Array;
  readonly radius: number;
  readonly particleMass: number;
  readonly inertia: number;
  readonly stiffness: number;
  readonly damping: number;
  readonly friction: number;
  readonly gravity: readonly number[];
  readonly bounds?: { readonly min: readonly number[]; readonly max: readonly number[] };
  time: number;
}

/** Validate the granular model and initialize the particles. */
export function createGranular(options: GranularOptions): Granular {
  fields('granular', options, [
    'positions',
    'velocities',
    'spins',
    'radius',
    'particleMass',
    'stiffness',
    'damping',
    'friction',
    'gravity',
    'bounds',
  ]);
  const { positions, velocities, spins, bounds } = options;
  if (!Array.isArray(positions) || !positions.length)
    throw new TypeError('Expected non-empty positions');
  const radius = scalar('radius', options.radius);
  const particleMass = scalar('particleMass', options.particleMass);
  function vectors(name: string, values?: readonly (readonly number[])[]): Float64Array {
    const array = new Float64Array(3 * positions.length);
    if (values === undefined) return array;
    if (!Array.isArray(values) || values.length !== positions.length)
      throw new TypeError('Expected one ' + name + ' per particle');
    for (let i = 0; i < values.length; i++) array.set(vector(name, values[i]), 3 * i);
    return array;
  }
  const position = vectors('position', positions);
  let walls: Granular['bounds'];
  if (bounds !== undefined) {
    fields('bounds', bounds, ['min', 'max']);
    const min = vector('min', bounds.min),
      max = vector('max', bounds.max);
    for (let i = 0; i < position.length; i++) {
      const d = i % 3;
      if (max[d]! - min[d]! < 2 * radius || position[i]! < min[d]! || position[i]! > max[d]!)
        throw new RangeError('Invalid granular bounds');
    }
    walls = { min, max };
  }
  return {
    type: 'granular',
    time: 0,
    position,
    velocity: vectors('velocity', velocities),
    spin: vectors('spin', spins),
    gravity: gravity(options.gravity),
    radius,
    particleMass,
    inertia: scalar('inertia', 0.4 * particleMass * radius ** 2),
    stiffness: scalar('stiffness', options.stiffness),
    damping: options.damping === undefined ? 0 : scalar('damping', options.damping, 'nonNegative'),
    friction:
      options.friction === undefined ? 0 : scalar('friction', options.friction, 'nonNegative'),
    ...(walls ? { bounds: walls } : {}),
  };
}

const triple = (x: Float64Array, i: number) => Array.from(x.subarray(3 * i, 3 * i + 3));

/** Soft-sphere DEM. Use a shared contact point so friction preserves angular momentum. */
function advance(s: Granular, dt: number): void {
  const { particleMass: m, position: x, velocity: v, spin: w, radius: r, inertia, bounds } = s;
  const forces = new Float64Array(x.length),
    moments = new Float64Array(x.length);
  function contact(i: number, j: number | undefined, normal: number[], penetration: number) {
    const pair = j !== undefined;
    const arm = r - penetration / (pair ? 2 : 1);
    const lever = scale(normal, -arm);
    const surface = add(triple(v, i), cross(triple(w, i), lever));
    const relative = pair
      ? sub(surface, add(triple(v, j), cross(triple(w, j), neg(lever))))
      : surface;
    const speed = dot(normal, relative);
    const pressure = Math.max(0, s.stiffness * penetration - s.damping * speed);
    const slip = sub(relative, scale(normal, speed));
    const tangent = length(slip);
    // Coulomb cap with a one-step sticking impulse for small relative speeds.
    const inverse = (pair ? 2 : 1) * (1 / m + (arm * arm) / inertia);
    const drag =
      tangent === 0 ? 0 : Math.min((s.friction * pressure) / tangent, 1 / (dt * inverse));
    const force = sub(scale(normal, pressure), scale(slip, drag));
    const torque = cross(lever, force);
    forces.set(add(triple(forces, i), force), 3 * i);
    moments.set(add(triple(moments, i), torque), 3 * i);
    if (pair) {
      forces.set(sub(triple(forces, j), force), 3 * j);
      moments.set(add(triple(moments, j), torque), 3 * j);
    }
  }
  neighbors(x, 2 * r, (i, j, distance) => {
    if (distance === 0) throw new RangeError('Coincident grain centres');
    contact(i, j, scale(sub(triple(x, i), triple(x, j)), 1 / distance), 2 * r - distance);
  });
  if (bounds)
    for (let k = 0; k < x.length; k++) {
      const d = k % 3,
        axis = AXES[d]!;
      const low = bounds.min[d]! + r - x[k]!,
        high = x[k]! + r - bounds.max[d]!;
      if (low > 0) contact(Math.floor(k / 3), undefined, [...axis], low);
      if (high > 0) contact(Math.floor(k / 3), undefined, neg(axis), high);
    }
  for (let i = 0; i < x.length; i++) {
    v[i] = v[i]! + dt * (forces[i]! / m + s.gravity[i % 3]!);
    w[i] = w[i]! + (dt * moments[i]!) / inertia;
    x[i] = x[i]! + dt * v[i]!;
  }
  finite(v);
  finite(w);
  finite(x);
}

/** Advance the granular state over the requested substeps. */
export function stepGranular(s: Granular, dt: number, substeps = 1): void {
  scalar('dt', dt);
  scalar('time', s.time + dt);
  if (!Number.isSafeInteger(substeps) || substeps < 1)
    throw new RangeError('Expected a positive integer substep count');
  const h = scalar('substep dt', dt / substeps);
  const work = {
    ...s,
    position: s.position.slice(),
    velocity: s.velocity.slice(),
    spin: s.spin.slice(),
  };
  for (let i = 0; i < substeps; i++) advance(work, h);
  s.position.set(work.position);
  s.velocity.set(work.velocity);
  s.spin.set(work.spin);
  s.time += dt;
}
