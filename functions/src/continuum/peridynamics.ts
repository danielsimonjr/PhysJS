import { fields, finite, gravity, scalar, vector } from './common';
import { neighbors } from './neighbors';

/** Node of a nonlocal bond model. */
export interface PeridynamicNode {
  /** Reference position in m and represented volume in m³. */
  readonly position: readonly number[];
  readonly volume: number;
  readonly velocity?: readonly number[];
  /** Persistent force in N. */
  readonly load?: readonly number[];
  /** Pin selected Cartesian components at their current positions. */
  readonly fixed?: readonly boolean[];
}

/** Parameters and initial geometry for the bond network. */
export interface PeridynamicsOptions {
  readonly nodes: readonly PeridynamicNode[];
  /** Radius of the reference neighborhood in m. */
  readonly horizon: number;
  readonly density: number;
  /** Bulk modulus K in Pa. */
  readonly bulkModulus: number;
  /** Tensile stretch for brittle failure. Omit both failure parameters for elastic bonds. */
  readonly criticalStretch?: number;
  /** Alternative input for the 3D critical stretch, in J/m². */
  readonly fractureEnergy?: number;
  /** Initially severed node pairs. */
  readonly cracks?: readonly (readonly number[])[];
  readonly gravity?: readonly number[];
  /** Mass-proportional damping in 1/s. */
  readonly damping?: number;
}

/** Interaction between two peridynamic nodes. */
export interface PeridynamicBond {
  readonly a: number;
  readonly b: number;
  readonly length: number;
  /** Pair stiffness c V_a V_b / length, in N/m. */
  readonly stiffness: number;
}

/** State of the peridynamic bond network. */
export interface Peridynamics {
  readonly type: 'peridynamics';
  readonly horizon: number;
  readonly micromodulus: number;
  readonly criticalStretch: number;
  readonly damping: number;
  readonly rest: Float64Array;
  readonly position: Float64Array;
  readonly velocity: Float64Array;
  readonly load: Float64Array;
  readonly reaction: Float64Array;
  readonly fixed: Uint8Array;
  readonly volume: Float64Array;
  readonly mass: Float64Array;
  readonly bonds: readonly PeridynamicBond[];
  /** One flag per bond, retained even after the nodes separate beyond the horizon. */
  readonly broken: Uint8Array;
  /** Fraction of each node's original family volume lost through bond failure. */
  readonly damage: Float64Array;
  /** Total strain energy released by broken bonds, excluding initial cracks. */
  fractureWork: number;
  time: number;
}

function updateDamage(s: Peridynamics): void {
  const total = new Float64Array(s.volume.length);
  s.damage.fill(0);
  for (const [k, { a, b }] of s.bonds.entries()) {
    total[a]! += s.volume[b]!;
    total[b]! += s.volume[a]!;
    if (s.broken[k]) {
      s.damage[a]! += s.volume[b]!;
      s.damage[b]! += s.volume[a]!;
    }
  }
  finite(total);
  for (let i = 0; i < total.length; i++) if (total[i]) s.damage[i]! /= total[i]!;
}

/**
 * Three-dimensional prototype microelastic brittle material with constant influence.
 * Silling & Askari, Computers & Structures 83 (2005), doi:10.1016/j.compstruc.2004.11.026.
 */
export function createPeridynamics(options: PeridynamicsOptions): Peridynamics {
  fields('peridynamics', options, [
    'nodes',
    'horizon',
    'density',
    'bulkModulus',
    'criticalStretch',
    'fractureEnergy',
    'cracks',
    'gravity',
    'damping',
  ]);
  const { nodes, cracks = [] } = options;
  if (!Array.isArray(nodes) || nodes.length < 2)
    throw new RangeError('Expected at least two material points');
  const density = scalar('density', options.density);
  const bulk = scalar('bulkModulus', options.bulkModulus);
  const horizon = scalar('horizon', options.horizon);
  const micromodulus = scalar('micromodulus', (18 * bulk) / (Math.PI * horizon ** 4));
  if (options.criticalStretch !== undefined && options.fractureEnergy !== undefined)
    throw new RangeError('Provide only one fracture criterion');
  let criticalStretch = Infinity;
  if (options.criticalStretch !== undefined)
    criticalStretch = scalar('criticalStretch', options.criticalStretch);
  if (options.fractureEnergy !== undefined) {
    const gc = scalar('fractureEnergy', options.fractureEnergy);
    criticalStretch = scalar('criticalStretch', Math.sqrt((5 * gc) / (9 * bulk * horizon)));
  }
  const g = options.gravity === undefined ? [0, 0, 0] : gravity(options.gravity);
  const n = nodes.length;
  const rest = new Float64Array(3 * n),
    velocity = new Float64Array(3 * n);
  const fixed = new Uint8Array(3 * n),
    load = new Float64Array(3 * n);
  const volume = new Float64Array(n),
    mass = new Float64Array(n);
  for (const [i, node] of nodes.entries()) {
    fields('material point', node, ['position', 'volume', 'velocity', 'load', 'fixed']);
    rest.set(vector('position', node.position), 3 * i);
    volume[i] = scalar('volume', node.volume);
    mass[i] = scalar('mass', density * volume[i]!);
    if (node.velocity !== undefined) velocity.set(vector('velocity', node.velocity), 3 * i);
    if (node.load !== undefined) load.set(vector('load', node.load), 3 * i);
    if (node.fixed !== undefined && (!Array.isArray(node.fixed) || node.fixed.length !== 3))
      throw new TypeError('Expected three fixed flags');
    for (let d = 0; d < 3; d++) {
      const k = 3 * i + d;
      load[k]! += mass[i]! * g[d]!;
      if (node.fixed !== undefined && typeof node.fixed[d] !== 'boolean')
        throw new TypeError('Expected three fixed flags');
      if (node.fixed?.[d]) {
        if (velocity[k] !== 0) throw new RangeError('Pinned components require zero velocity');
        fixed[k] = 1;
      }
    }
  }
  const cut = new Set<string>();
  if (!Array.isArray(cracks)) throw new TypeError('Expected crack node pairs');
  for (const pair of cracks) {
    if (!Array.isArray(pair) || pair.length !== 2) throw new RangeError('Expected crack node pair');
    const [a, b] = pair;
    if (
      !Number.isInteger(a) ||
      !Number.isInteger(b) ||
      a < 0 ||
      b < 0 ||
      a >= n ||
      b >= n ||
      a === b
    )
      throw new RangeError('Invalid crack node pair');
    const key = Math.min(a, b) + ',' + Math.max(a, b);
    if (cut.has(key)) throw new RangeError('Duplicate crack');
    cut.add(key);
  }
  const bonds: PeridynamicBond[] = [];
  const initial: number[] = [];
  neighbors(
    rest,
    horizon,
    (b, a, length) => {
      if (length === 0) throw new RangeError('Coincident reference points');
      const stiffness = scalar('bond stiffness', (micromodulus * volume[a]! * volume[b]!) / length);
      bonds.push({ a, b, length, stiffness });
      if (cut.size && cut.delete(a + ',' + b)) initial.push(bonds.length - 1);
    },
    true
  );
  if (cut.size) throw new RangeError('Crack outside horizon');
  if (!bonds.length) throw new RangeError('Horizon contains no bonds');
  const broken = new Uint8Array(bonds.length);
  for (const k of initial) broken[k] = 1;
  const state: Peridynamics = {
    type: 'peridynamics',
    horizon,
    micromodulus,
    criticalStretch,
    damping: options.damping === undefined ? 0 : scalar('damping', options.damping, 'nonNegative'),
    rest,
    position: rest.slice(),
    velocity,
    fixed,
    volume,
    mass,
    load: finite(load),
    reaction: new Float64Array(3 * n),
    bonds,
    broken,
    damage: new Float64Array(n),
    fractureWork: 0,
    time: 0,
  };
  updateDamage(state);
  return state;
}

/** Evaluate each unordered pair once. Irreversible fracture is enabled only during integration. */
function interactions(
  s: Peridynamics,
  fracture: boolean
): { force: Float64Array; elastic: number } {
  const { bonds, position: x, broken, criticalStretch } = s;
  const force = new Float64Array(x.length);
  let elastic = 0;
  for (const [k, bond] of bonds.entries()) {
    if (broken[k]) continue;
    const a = 3 * bond.a,
      b = 3 * bond.b;
    const dx = x[b]! - x[a]!,
      dy = x[b + 1]! - x[a + 1]!,
      dz = x[b + 2]! - x[a + 2]!;
    const current = Math.hypot(dx, dy, dz);
    if (!(current > 0)) throw new RangeError('Collapsed peridynamic bond');
    const extension = current - bond.length;
    const tension = bond.stiffness * extension;
    const energy = 0.5 * tension * extension;
    if (fracture && extension > criticalStretch * bond.length) {
      broken[k] = 1;
      s.fractureWork += energy;
      continue;
    }
    elastic += energy;
    const factor = tension / current;
    for (let d = 0; d < 3; d++) {
      const component = factor * (x[b + d]! - x[a + d]!);
      force[a + d]! += component;
      force[b + d]! -= component;
    }
  }
  return { force: finite(force), elastic: scalar('elastic energy', elastic, 'nonNegative') };
}

/** Current internal forces in N and energy in J, holding damage fixed. */
export function peridynamicResponse(s: Peridynamics): {
  force: Float64Array;
  elastic: number;
  kinetic: number;
  fractureWork: number;
} {
  const { force, elastic } = interactions(s, false);
  const kinetic = s.velocity.reduce(
    (sum, v, i) => sum + 0.5 * s.mass[Math.floor(i / 3)]! * v * v,
    0
  );
  return {
    force,
    elastic,
    kinetic: scalar('kinetic energy', kinetic, 'nonNegative'),
    fractureWork: s.fractureWork,
  };
}

/** Conservative linearized velocity Verlet step from a bound on the largest frequency. */
export function peridynamicTimeStep(s: Peridynamics): number {
  const stiffness = new Float64Array(s.mass.length);
  for (const [k, bond] of s.bonds.entries()) {
    if (s.broken[k]) continue;
    stiffness[bond.a]! += bond.stiffness;
    stiffness[bond.b]! += bond.stiffness;
  }
  let largest = 0;
  for (let i = 0; i < stiffness.length; i++)
    largest = Math.max(largest, stiffness[i]! / s.mass[i]!);
  return largest === 0 ? Infinity : 0.8 * Math.sqrt(2 / largest);
}

/** Velocity Verlet with split exponential damping and irreversible tensile failure. */
export function stepPeridynamics(s: Peridynamics, dt: number, substeps = 1): void {
  scalar('dt', dt);
  const time = scalar('time', s.time + dt);
  if (!Number.isSafeInteger(substeps) || substeps < 1) throw new RangeError('Invalid substeps');
  const h = scalar('time increment', dt / substeps);
  const attenuation = Math.exp(-0.5 * h * s.damping);
  // Keep fracture history and kinematics together if a substep is rejected.
  const next = {
    ...s,
    position: s.position.slice(),
    velocity: s.velocity.slice(),
    broken: s.broken.slice(),
    damage: s.damage.slice(),
    reaction: new Float64Array(s.load.length),
  };
  const { position, velocity, fixed, load, mass, reaction } = next;
  let { force } = interactions(next, true);
  for (let step = 0; step < substeps; step++) {
    for (let i = 0; i < velocity.length; i++) {
      if (fixed[i]) {
        velocity[i] = 0;
        continue;
      }
      const halfKick = (0.5 * h * (load[i]! + force[i]!)) / mass[Math.floor(i / 3)]!;
      velocity[i] = attenuation * velocity[i]! + halfKick;
      position[i]! += h * velocity[i]!;
    }
    force = interactions(next, true).force;
    for (let i = 0; i < velocity.length; i++) {
      const applied = load[i]! + force[i]!;
      if (fixed[i]) reaction[i] = -applied;
      else
        velocity[i] = attenuation * (velocity[i]! + (0.5 * h * applied) / mass[Math.floor(i / 3)]!);
    }
  }
  if (next.broken.some((flag, i) => flag !== s.broken[i])) updateDamage(next);
  finite(position);
  finite(velocity);
  finite(reaction);
  scalar('fracture work', next.fractureWork, 'nonNegative');
  s.position.set(position);
  s.velocity.set(velocity);
  s.reaction.set(reaction);
  s.damage.set(next.damage);
  s.broken.set(next.broken);
  s.fractureWork = next.fractureWork;
  s.time = time;
}
