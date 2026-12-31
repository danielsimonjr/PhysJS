import { fields, finite, gravity, scalar, vector } from './common';
import { neighbors } from './neighbors';
import { AXES, add, sub, scale, dot, length, cross, neg } from '../collision/vector';

/** Normal contact law for granular DEM interactions. */
export type GranularContactModel = 'hooke' | 'hertz';

/** Adhesive pull-off model for granular DEM interactions. */
export type GranularCohesionModel = 'none' | 'constant' | 'dmt';

/** Material parameters for a granular species or default granular phase. */
export interface GranularMaterial {
  /** Material density in kg/m^3, used to derive particle mass when `masses`/`particleMass` are omitted. */
  readonly density?: number;
  /** Hooke normal contact stiffness in N/m. */
  readonly stiffness?: number;
  /** Hooke normal dashpot coefficient in N s/m. */
  readonly damping?: number;
  /** Hertz Young's modulus in Pa. */
  readonly young?: number;
  /** Hertz Poisson's ratio in (-1, 0.5). */
  readonly poisson?: number;
  /** Normal coefficient of restitution in [0, 1] for Hertz-Mindlin Tsuji damping. */
  readonly restitution?: number;
  /** Sliding Coulomb friction coefficient. */
  readonly friction?: number;
  /** Rolling resistance coefficient (Chrono constant-torque model). */
  readonly rollingFriction?: number;
  /** Spinning (twisting) resistance coefficient. */
  readonly spinningFriction?: number;
  /** Constant adhesive pull-off force in N (`cohesionModel: 'constant'`). */
  readonly cohesion?: number;
  /** Interfacial surface energy in J/m^2 (`cohesionModel: 'dmt'`, pull-off `2*pi*R*surfaceEnergy`). */
  readonly surfaceEnergy?: number;
  /** Optional non-negative attractive gap range in m. */
  readonly cohesionRange?: number;
}

/** Resolved per-species material parameters. */
export interface ResolvedGranularMaterial {
  readonly stiffness: number;
  readonly damping: number;
  readonly young: number;
  readonly poisson: number;
  readonly restitution: number;
  readonly friction: number;
  readonly rollingFriction: number;
  readonly spinningFriction: number;
  readonly cohesion: number;
  readonly surfaceEnergy: number;
  readonly cohesionRange: number;
  readonly density?: number;
}

/** Initial conditions and controls for granular particles. */
export interface GranularOptions extends GranularMaterial {
  readonly positions: readonly (readonly number[])[];
  readonly velocities?: readonly (readonly number[])[];
  readonly spins?: readonly (readonly number[])[];
  /** Uniform particle radius in m. Required unless `radii` is provided. */
  readonly radius?: number;
  /** Per-particle radii in m for polydisperse DEM. */
  readonly radii?: readonly number[];
  /** Uniform particle mass in kg. Required unless `masses` or `density` is provided. */
  readonly particleMass?: number;
  /** Per-particle masses in kg. */
  readonly masses?: readonly number[];
  /** Normal contact law: `'hooke'` (default) or `'hertz'`. */
  readonly contactModel?: GranularContactModel;
  /** Cohesion model: `'none'` (default), `'constant'` or `'dmt'`. */
  readonly cohesionModel?: GranularCohesionModel;
  /** Optional per-species material palette indexed by `materialIds`. */
  readonly materials?: readonly GranularMaterial[];
  /** Optional material index per particle (length `positions.length`). */
  readonly materialIds?: readonly number[];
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
  /** Uniform radius (or maximum radius for polydisperse systems). */
  readonly radius: number;
  /** Uniform mass (or mass of particle 0 for polydisperse systems). */
  readonly particleMass: number;
  /** Uniform moment of inertia (or inertia of particle 0 for polydisperse systems). */
  readonly inertia: number;
  readonly radii: Float64Array;
  readonly masses: Float64Array;
  readonly inertias: Float64Array;
  readonly maxRadius: number;
  readonly contactModel: GranularContactModel;
  readonly cohesionModel: GranularCohesionModel;
  readonly stiffness: number;
  readonly damping: number;
  readonly young: number;
  readonly poisson: number;
  readonly restitution: number;
  readonly friction: number;
  readonly rollingFriction: number;
  readonly spinningFriction: number;
  readonly cohesion: number;
  readonly surfaceEnergy: number;
  readonly cohesionRange: number;
  readonly materials?: readonly ResolvedGranularMaterial[];
  readonly materialIds?: Uint32Array;
  readonly gravity: readonly number[];
  readonly bounds?: { readonly min: readonly number[]; readonly max: readonly number[] };
  time: number;
}

const MATERIAL_KEYS: string[] = [
  'density',
  'stiffness',
  'damping',
  'young',
  'poisson',
  'restitution',
  'friction',
  'rollingFriction',
  'spinningFriction',
  'cohesion',
  'surfaceEnergy',
  'cohesionRange',
];

const GRANULAR_KEYS: string[] = [
  'positions',
  'velocities',
  'spins',
  'radius',
  'radii',
  'particleMass',
  'masses',
  'contactModel',
  'cohesionModel',
  'materials',
  'materialIds',
  'gravity',
  'bounds',
  ...MATERIAL_KEYS,
];

function readPoisson(value: number | undefined, fallback: number): number {
  if (value === undefined) return fallback;
  if (typeof value !== 'number' || !Number.isFinite(value) || value <= -1 || value >= 0.5)
    throw new RangeError('Expected poisson in (-1, 0.5)');
  return value;
}

function readRestitution(value: number | undefined, fallback: number): number {
  if (value === undefined) return fallback;
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0 || value > 1)
    throw new RangeError('Expected restitution in [0, 1]');
  return value;
}

function resolveBaseMaterial(input: GranularMaterial): Partial<ResolvedGranularMaterial> {
  const density = input.density !== undefined ? scalar('density', input.density) : undefined;
  return {
    ...(input.stiffness !== undefined ? { stiffness: scalar('stiffness', input.stiffness) } : {}),
    ...(input.young !== undefined ? { young: scalar('young', input.young) } : {}),
    damping: input.damping !== undefined ? scalar('damping', input.damping, 'nonNegative') : 0,
    poisson: readPoisson(input.poisson, 0.3),
    restitution: readRestitution(input.restitution, 1),
    friction: input.friction !== undefined ? scalar('friction', input.friction, 'nonNegative') : 0,
    rollingFriction:
      input.rollingFriction !== undefined
        ? scalar('rollingFriction', input.rollingFriction, 'nonNegative')
        : 0,
    spinningFriction:
      input.spinningFriction !== undefined
        ? scalar('spinningFriction', input.spinningFriction, 'nonNegative')
        : 0,
    cohesion: input.cohesion !== undefined ? scalar('cohesion', input.cohesion, 'nonNegative') : 0,
    surfaceEnergy:
      input.surfaceEnergy !== undefined
        ? scalar('surfaceEnergy', input.surfaceEnergy, 'nonNegative')
        : 0,
    cohesionRange:
      input.cohesionRange !== undefined
        ? scalar('cohesionRange', input.cohesionRange, 'nonNegative')
        : 0,
    ...(density !== undefined ? { density } : {}),
  };
}

function resolveMaterial(
  input: GranularMaterial,
  contactModel: GranularContactModel,
  base?: Partial<ResolvedGranularMaterial>
): ResolvedGranularMaterial {
  const stiffness =
    input.stiffness !== undefined
      ? scalar('stiffness', input.stiffness)
      : base?.stiffness !== undefined
        ? base.stiffness
        : contactModel === 'hooke'
          ? scalar('stiffness', input.stiffness)
          : 0;
  const young =
    input.young !== undefined
      ? scalar('young', input.young)
      : base?.young !== undefined
        ? base.young
        : contactModel === 'hertz'
          ? scalar('young', input.young)
          : 0;
  const density = input.density !== undefined ? scalar('density', input.density) : base?.density;
  return {
    stiffness,
    damping:
      input.damping !== undefined
        ? scalar('damping', input.damping, 'nonNegative')
        : (base?.damping ?? 0),
    young,
    poisson: readPoisson(input.poisson, base?.poisson ?? 0.3),
    restitution: readRestitution(input.restitution, base?.restitution ?? 1),
    friction:
      input.friction !== undefined
        ? scalar('friction', input.friction, 'nonNegative')
        : (base?.friction ?? 0),
    rollingFriction:
      input.rollingFriction !== undefined
        ? scalar('rollingFriction', input.rollingFriction, 'nonNegative')
        : (base?.rollingFriction ?? 0),
    spinningFriction:
      input.spinningFriction !== undefined
        ? scalar('spinningFriction', input.spinningFriction, 'nonNegative')
        : (base?.spinningFriction ?? 0),
    cohesion:
      input.cohesion !== undefined
        ? scalar('cohesion', input.cohesion, 'nonNegative')
        : (base?.cohesion ?? 0),
    surfaceEnergy:
      input.surfaceEnergy !== undefined
        ? scalar('surfaceEnergy', input.surfaceEnergy, 'nonNegative')
        : (base?.surfaceEnergy ?? 0),
    cohesionRange:
      input.cohesionRange !== undefined
        ? scalar('cohesionRange', input.cohesionRange, 'nonNegative')
        : (base?.cohesionRange ?? 0),
    ...(density !== undefined ? { density } : {}),
  };
}

/** Validate the granular model and initialize the particles. */
export function createGranular(options: GranularOptions): Granular {
  fields('granular', options, GRANULAR_KEYS);
  const { positions, velocities, spins, bounds } = options;
  if (!Array.isArray(positions) || !positions.length)
    throw new TypeError('Expected non-empty positions');
  const count = positions.length;

  const contactModel = options.contactModel ?? 'hooke';
  if (contactModel !== 'hooke' && contactModel !== 'hertz')
    throw new RangeError("Expected contactModel 'hooke' or 'hertz'");
  const cohesionModel = options.cohesionModel ?? 'none';
  if (cohesionModel !== 'none' && cohesionModel !== 'constant' && cohesionModel !== 'dmt')
    throw new RangeError("Expected cohesionModel 'none', 'constant' or 'dmt'");

  if (options.radius !== undefined && options.radii !== undefined)
    throw new TypeError('Specify either radius or radii, not both');
  if (options.radius === undefined && options.radii === undefined)
    throw new TypeError('Expected radius or radii');
  if (options.particleMass !== undefined && options.masses !== undefined)
    throw new TypeError('Specify either particleMass or masses, not both');
  if ((options.materials === undefined) !== (options.materialIds === undefined))
    throw new TypeError('materials and materialIds must be provided together');

  let materials: ResolvedGranularMaterial[] | undefined;
  let materialIds: Uint32Array | undefined;
  let defaultMat: ResolvedGranularMaterial;
  if (options.materials !== undefined) {
    if (!Array.isArray(options.materials) || !options.materials.length)
      throw new TypeError('Expected non-empty materials array');
    const hasTopRequired =
      contactModel === 'hooke' ? options.stiffness !== undefined : options.young !== undefined;
    const fallbackBase = resolveBaseMaterial(options);
    materials = options.materials.map((m) => {
      fields('granular material', m, MATERIAL_KEYS);
      return resolveMaterial(m, contactModel, fallbackBase);
    });
    if (!Array.isArray(options.materialIds) || options.materialIds.length !== count)
      throw new TypeError('Expected one materialId per particle');
    materialIds = new Uint32Array(count);
    for (let i = 0; i < count; i++) {
      const id = options.materialIds[i]!;
      if (!Number.isInteger(id) || id < 0 || id >= materials.length)
        throw new RangeError(`Invalid materialIds[${i}]`);
      materialIds[i] = id;
    }
    defaultMat = hasTopRequired ? resolveMaterial(options, contactModel) : materials[0]!;
  } else {
    defaultMat = resolveMaterial(options, contactModel);
  }

  const radii = new Float64Array(count);
  let maxRadius = 0;
  if (options.radii !== undefined) {
    if (!Array.isArray(options.radii) || options.radii.length !== count)
      throw new TypeError('Expected one radius per particle');
    for (let i = 0; i < count; i++) {
      const r = scalar(`radii[${i}]`, options.radii[i]);
      radii[i] = r;
      if (r > maxRadius) maxRadius = r;
    }
  } else {
    const r = scalar('radius', options.radius);
    radii.fill(r);
    maxRadius = r;
  }

  const masses = new Float64Array(count);
  const inertias = new Float64Array(count);
  if (options.masses !== undefined) {
    if (!Array.isArray(options.masses) || options.masses.length !== count)
      throw new TypeError('Expected one mass per particle');
    for (let i = 0; i < count; i++) {
      const m = scalar(`masses[${i}]`, options.masses[i]);
      masses[i] = m;
      inertias[i] = scalar('inertia', 0.4 * m * radii[i]! ** 2);
    }
  } else if (options.particleMass !== undefined) {
    const m = scalar('particleMass', options.particleMass);
    for (let i = 0; i < count; i++) {
      masses[i] = m;
      inertias[i] = scalar('inertia', 0.4 * m * radii[i]! ** 2);
    }
  } else {
    for (let i = 0; i < count; i++) {
      const mat = materials ? materials[materialIds![i]!]! : defaultMat;
      if (mat.density === undefined)
        throw new TypeError('Expected particleMass, masses, or density');
      const m = scalar('particleMass', (4 / 3) * Math.PI * radii[i]! ** 3 * mat.density);
      masses[i] = m;
      inertias[i] = scalar('inertia', 0.4 * m * radii[i]! ** 2);
    }
  }

  function vectors(name: string, values?: readonly (readonly number[])[]): Float64Array {
    const array = new Float64Array(3 * count);
    if (values === undefined) return array;
    if (!Array.isArray(values) || values.length !== count)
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
    for (let d = 0; d < 3; d++) {
      if (max[d]! - min[d]! < 2 * maxRadius) throw new RangeError('Invalid granular bounds');
    }
    for (let i = 0; i < position.length; i++) {
      const d = i % 3;
      if (position[i]! < min[d]! || position[i]! > max[d]!)
        throw new RangeError('Invalid granular bounds');
    }
    walls = { min, max };
  }

  const radius = options.radius !== undefined ? radii[0]! : maxRadius;
  const particleMass = masses[0]!;
  return {
    type: 'granular',
    time: 0,
    position,
    velocity: vectors('velocity', velocities),
    spin: vectors('spin', spins),
    gravity: gravity(options.gravity),
    radius,
    particleMass,
    inertia: inertias[0]!,
    radii,
    masses,
    inertias,
    maxRadius,
    contactModel,
    cohesionModel,
    stiffness: defaultMat.stiffness,
    damping: defaultMat.damping,
    young: defaultMat.young,
    poisson: defaultMat.poisson,
    restitution: defaultMat.restitution,
    friction: defaultMat.friction,
    rollingFriction: defaultMat.rollingFriction,
    spinningFriction: defaultMat.spinningFriction,
    cohesion: defaultMat.cohesion,
    surfaceEnergy: defaultMat.surfaceEnergy,
    cohesionRange: defaultMat.cohesionRange,
    ...(materials && materialIds ? { materials, materialIds } : {}),
    ...(walls ? { bounds: walls } : {}),
  };
}

/** Return the material parameters of grain `i`. */
export function grainMaterial(s: Granular, i: number): ResolvedGranularMaterial {
  if (s.materials && s.materialIds) return s.materials[s.materialIds[i]!]!;
  return s;
}

/** Effective pair material parameters between two grains, or a grain and a rigid wall (`b === undefined`). */
export interface EffectiveGranularContact {
  readonly stiffness: number;
  readonly damping: number;
  readonly youngStar: number;
  readonly restitution: number;
  readonly friction: number;
  readonly rollingFriction: number;
  readonly spinningFriction: number;
  readonly cohesion: number;
  readonly surfaceEnergy: number;
  readonly cohesionRange: number;
}

/** Combine two granular materials (or one granular material against a rigid surface). */
export function pairGranularMaterial(
  a: ResolvedGranularMaterial,
  b?: ResolvedGranularMaterial
): EffectiveGranularContact {
  if (!b) {
    const invE = a.young > 0 ? (1 - a.poisson * a.poisson) / a.young : 0;
    return {
      stiffness: a.stiffness,
      damping: a.damping,
      youngStar: invE > 0 ? 1 / invE : 0,
      restitution: a.restitution,
      friction: a.friction,
      rollingFriction: a.rollingFriction,
      spinningFriction: a.spinningFriction,
      cohesion: a.cohesion,
      surfaceEnergy: a.surfaceEnergy,
      cohesionRange: a.cohesionRange,
    };
  }
  const stiffness =
    a.stiffness > 0 && b.stiffness > 0
      ? (2 * a.stiffness * b.stiffness) / (a.stiffness + b.stiffness)
      : 0;
  const damping = 0.5 * (a.damping + b.damping);
  const invE =
    (a.young > 0 ? (1 - a.poisson * a.poisson) / a.young : 0) +
    (b.young > 0 ? (1 - b.poisson * b.poisson) / b.young : 0);
  return {
    stiffness,
    damping,
    youngStar: invE > 0 ? 1 / invE : 0,
    restitution: Math.sqrt(a.restitution * b.restitution),
    friction: Math.sqrt(a.friction * b.friction),
    rollingFriction: Math.sqrt(a.rollingFriction * b.rollingFriction),
    spinningFriction: Math.sqrt(a.spinningFriction * b.spinningFriction),
    cohesion: Math.sqrt(a.cohesion * b.cohesion),
    surfaceEnergy: Math.sqrt(a.surfaceEnergy * b.surfaceEnergy),
    cohesionRange: Math.max(a.cohesionRange, b.cohesionRange),
  };
}

/**
 * Evaluate normal repulsive + adhesive forces (N) for a granular contact.
 * `penetration > 0` indicates overlap; `-cohesionRange < penetration <= 0`
 * yields purely attractive cohesion with zero repulsive load.
 */
export function granularNormalForce(
  contactModel: GranularContactModel,
  cohesionModel: GranularCohesionModel,
  eff: EffectiveGranularContact,
  penetration: number,
  normalSpeed: number,
  effectiveRadius: number,
  effectiveMass: number
): { readonly normalForce: number; readonly load: number } {
  let repulsive = 0;
  if (penetration > 0) {
    if (contactModel === 'hertz') {
      const rootR = Math.sqrt(effectiveRadius);
      const rootDelta = Math.sqrt(penetration);
      const sn = 2 * eff.youngStar * rootR * rootDelta;
      const elastic = (4 / 3) * eff.youngStar * rootR * penetration * rootDelta;
      const e = eff.restitution;
      let cn = 0;
      if (e < 1) {
        const lnE = e === 0 ? -1 : Math.log(e);
        const beta = e === 0 ? -1 : lnE / Math.hypot(lnE, Math.PI);
        cn = -2 * Math.sqrt(5 / 6) * beta * Math.sqrt(sn * effectiveMass);
      }
      repulsive = Math.max(0, elastic - cn * normalSpeed);
    } else {
      repulsive = Math.max(0, eff.stiffness * penetration - eff.damping * normalSpeed);
    }
  }
  const activeAdhesion =
    cohesionModel !== 'none' &&
    (eff.cohesionRange > 0 ? penetration > -eff.cohesionRange : penetration > 0);
  const adhesive = !activeAdhesion
    ? 0
    : cohesionModel === 'constant'
      ? eff.cohesion
      : 2 * Math.PI * effectiveRadius * eff.surfaceEnergy;
  return { normalForce: repulsive - adhesive, load: repulsive };
}

/**
 * Evaluate rolling and spinning resistance torque (N m) opposing `relativeSpin`
 * (capped by the one-step stopping torque for `inverseInertia`).
 */
export function granularResistanceTorque(
  normal: readonly number[],
  relativeSpin: readonly number[],
  load: number,
  effectiveRadius: number,
  rollingFriction: number,
  spinningFriction: number,
  dt: number,
  inverseInertia: number,
  spinInverseInertia = inverseInertia
): number[] {
  if (
    load <= 0 ||
    (inverseInertia <= 0 && spinInverseInertia <= 0) ||
    (rollingFriction <= 0 && spinningFriction <= 0)
  )
    return [0, 0, 0];
  const spinRate = dot(relativeSpin, normal);
  const twistVec = scale(normal, spinRate);
  const rollVec = sub(relativeSpin, twistVec);
  const rollMag = length(rollVec);
  const spinMag = Math.abs(spinRate);
  let tx = 0,
    ty = 0,
    tz = 0;
  if (rollingFriction > 0 && rollMag > 0 && inverseInertia > 0) {
    const cap = Math.min(rollingFriction * effectiveRadius * load, rollMag / (dt * inverseInertia));
    const factor = -cap / rollMag;
    tx += rollVec[0]! * factor;
    ty += rollVec[1]! * factor;
    tz += rollVec[2]! * factor;
  }
  if (spinningFriction > 0 && spinMag > 0 && spinInverseInertia > 0) {
    const cap = Math.min(
      spinningFriction * effectiveRadius * load,
      spinMag / (dt * spinInverseInertia)
    );
    const factor = -cap * Math.sign(spinRate);
    tx += normal[0]! * factor;
    ty += normal[1]! * factor;
    tz += normal[2]! * factor;
  }
  return [tx, ty, tz];
}

/** Conservative explicit time step estimate (s) for a granular system. */
export function granularTimeStep(s: Granular): number {
  const count = s.position.length / 3;
  let dt = Infinity;
  for (let i = 0; i < count; i++) {
    const mat = grainMaterial(s, i);
    const r = s.radii[i]!;
    const m = s.masses[i]!;
    if (s.contactModel === 'hertz') {
      const rho = m / ((4 / 3) * Math.PI * r ** 3);
      const shear = mat.young / (2 * (1 + mat.poisson));
      const rayleigh =
        (0.2 * Math.PI * r * Math.sqrt(rho / shear)) / (0.1631 * mat.poisson + 0.8766);
      if (rayleigh < dt) dt = rayleigh;
    } else {
      const hooke = 0.1 * Math.PI * Math.sqrt(m / (2 * mat.stiffness));
      if (hooke < dt) dt = hooke;
    }
  }
  return dt;
}

/** Whether the granular system uses only uniform Hooke parameters supported by the WebGPU kernel. */
export function isUniformHookeGranular(s: Granular): boolean {
  if (
    s.contactModel !== 'hooke' ||
    s.cohesionModel !== 'none' ||
    s.rollingFriction > 0 ||
    s.spinningFriction > 0 ||
    s.cohesion > 0 ||
    s.surfaceEnergy > 0 ||
    s.cohesionRange > 0 ||
    s.materials !== undefined
  )
    return false;
  const r0 = s.radius;
  const m0 = s.particleMass;
  for (let i = 0; i < s.radii.length; i++) {
    if (s.radii[i] !== r0 || s.masses[i] !== m0) return false;
  }
  return true;
}

const triple = (x: Float64Array, i: number) => Array.from(x.subarray(3 * i, 3 * i + 3));

/** Soft-sphere DEM. Use a shared contact point so friction and rolling preserve angular momentum. */
function advance(s: Granular, dt: number): void {
  const { position: x, velocity: v, spin: w, radii, masses, inertias, bounds } = s;
  const count = x.length / 3;
  const forces = new Float64Array(x.length),
    moments = new Float64Array(x.length);

  let maxRange = s.cohesionRange;
  if (s.materials) {
    for (const mat of s.materials) {
      if (mat.cohesionRange > maxRange) maxRange = mat.cohesionRange;
    }
  }

  function contact(i: number, j: number | undefined, normal: number[], penetration: number) {
    const pair = j !== undefined;
    const ri = radii[i]!;
    const mi = masses[i]!;
    const Ii = inertias[i]!;
    const matI = grainMaterial(s, i);
    const matJ = pair ? grainMaterial(s, j) : undefined;
    const eff = pairGranularMaterial(matI, matJ);

    const activeGap = s.cohesionModel !== 'none' ? -eff.cohesionRange : 0;
    if (!(penetration > activeGap)) return;

    const rj = pair ? radii[j]! : 0;
    const mj = pair ? masses[j]! : 0;
    const Ij = pair ? inertias[j]! : 0;

    // Shared contact point on the line of centres: x_i - arm_i * n = x_j + arm_j * n.
    const armI = ri - penetration / (pair ? 2 : 1);
    const armJ = pair ? rj - penetration / 2 : 0;
    const leverI = scale(normal, -armI);
    const leverJ = pair ? scale(normal, armJ) : undefined;

    const wi = triple(w, i);
    const wj = pair ? triple(w, j) : undefined;
    const surfaceI = add(triple(v, i), cross(wi, leverI));
    const relative = pair ? sub(surfaceI, add(triple(v, j), cross(wj!, leverJ!))) : surfaceI;
    const speed = dot(normal, relative);

    const effectiveRadius = pair ? (ri * rj) / (ri + rj) : ri;
    const effectiveMass = pair ? (mi * mj) / (mi + mj) : mi;
    const { normalForce, load } = granularNormalForce(
      s.contactModel,
      s.cohesionModel,
      eff,
      penetration,
      speed,
      effectiveRadius,
      effectiveMass
    );

    const slip = sub(relative, scale(normal, speed));
    const tangent = length(slip);
    // Coulomb cap with a one-step sticking impulse for small relative speeds.
    const inverse = 1 / mi + (armI * armI) / Ii + (pair ? 1 / mj + (armJ * armJ) / Ij : 0);
    const drag =
      tangent === 0 || load <= 0
        ? 0
        : Math.min((eff.friction * load) / tangent, 1 / (dt * inverse));
    const force = sub(scale(normal, normalForce), scale(slip, drag));

    const relSpin = pair ? sub(wi, wj!) : wi;
    const invRot = 1 / Ii + (pair ? 1 / Ij : 0);
    const resTorque = granularResistanceTorque(
      normal,
      relSpin,
      load,
      effectiveRadius,
      eff.rollingFriction,
      eff.spinningFriction,
      dt,
      invRot
    );

    const torqueI = add(cross(leverI, force), resTorque);
    forces.set(add(triple(forces, i), force), 3 * i);
    moments.set(add(triple(moments, i), torqueI), 3 * i);
    if (pair) {
      const torqueJ = sub(cross(leverJ!, neg(force)), resTorque);
      forces.set(sub(triple(forces, j), force), 3 * j);
      moments.set(add(triple(moments, j), torqueJ), 3 * j);
    }
  }

  const support = 2 * s.maxRadius + (s.cohesionModel !== 'none' ? maxRange : 0);
  neighbors(x, support, (i, j, distance) => {
    if (distance === 0) throw new RangeError('Coincident grain centres');
    const penetration = radii[i]! + radii[j]! - distance;
    contact(i, j, scale(sub(triple(x, i), triple(x, j)), 1 / distance), penetration);
  });

  if (bounds) {
    for (let i = 0; i < count; i++) {
      const r = radii[i]!;
      const mat = grainMaterial(s, i);
      const gap = s.cohesionModel !== 'none' ? -mat.cohesionRange : 0;
      for (let d = 0; d < 3; d++) {
        const k = 3 * i + d;
        const axis = AXES[d]!;
        const low = bounds.min[d]! + r - x[k]!;
        const high = x[k]! + r - bounds.max[d]!;
        if (low > gap) contact(i, undefined, [...axis], low);
        if (high > gap) contact(i, undefined, neg(axis), high);
      }
    }
  }

  for (let i = 0; i < count; i++) {
    const invM = 1 / masses[i]!;
    const invI = 1 / inertias[i]!;
    const base = 3 * i;
    for (let d = 0; d < 3; d++) {
      const k = base + d;
      v[k] = v[k]! + dt * (forces[k]! * invM + s.gravity[d]!);
      w[k] = w[k]! + dt * moments[k]! * invI;
      x[k] = x[k]! + dt * v[k]!;
    }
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
