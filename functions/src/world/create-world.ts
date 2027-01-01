/** `createWorld`: resolves world options against the defaults and MathTS gravity. */

import { gravity as standardGravity } from '@danielsimonjr/mathts-functions';
import {
  INTEGRATOR_CATALOG,
  SOLVER_DEFAULTS,
  SUPPORTED_DIMS,
  WORLD_DEFAULTS,
  type World,
  type WorldOptions,
} from '@danielsimonjr/physjs-core';
import { MAX_BODIES } from './handles';
import { createBodyStore } from './storage';
import { PLANAR_VIEWS } from './planar';
import { registerWorld } from './user-data';
import { readValue, rejectUnknownKeys, requireRecord } from './validate';

const OPTION_KEYS: ReadonlySet<string> = new Set([
  'dims',
  'gravity',
  'integrator',
  'initialBodyCapacity',
  'solver',
]);

const SOLVER_KEYS = new Set([
  ...Object.keys(SOLVER_DEFAULTS),
  'warmStart',
  'recycleContacts',
  'cacheContactSimplices',
  'contactRecycleDistance',
  'broadphase',
  'frictionModel',
  'sleeping',
  'contactStiffness',
  'contactDamping',
  'contactForceModel',
  'tangentialDisplacementModel',
  'adhesionModel',
  'characteristicImpactVelocity',
  'characteristicRadius',
  'maxLinearSpeed',
  'hitSpeedThreshold',
]);

/** Validate and resolve world solver options against `SOLVER_DEFAULTS`. */
export function resolveSolverOptions(input: WorldOptions['solver'] = {}) {
  const raw: unknown = input;
  requireRecord('solver', raw);
  rejectUnknownKeys('solver', raw, SOLVER_KEYS);
  const cleaned: Record<string, unknown> = {};
  for (const [name, value] of Object.entries(input)) {
    if (value !== undefined) cleaned[name] = value;
  }
  if (cleaned.contactDamping !== undefined && cleaned.contactStiffness === undefined)
    throw new RangeError('contactDamping requires contactStiffness');
  for (const [name, value] of Object.entries(cleaned)) {
    if (
      name === 'warmStart' ||
      name === 'sleeping' ||
      name === 'recycleContacts' ||
      name === 'cacheContactSimplices'
    ) {
      if (typeof value !== 'boolean') throw new TypeError(`solver.${name} must be a boolean`);
      continue;
    }
    if (name === 'frictionModel') {
      if (value !== 'coulomb' && value !== 'compression' && value !== 'cone')
        throw new RangeError('expected coulomb, compression or cone friction');
      continue;
    }
    if (name === 'broadphase') {
      if (value !== 'sweep' && value !== 'tree')
        throw new RangeError('expected sweep or tree broadphase');
      continue;
    }
    if (name === 'contactForceModel') {
      if (value !== 'hertz' && value !== 'hooke' && value !== 'flores')
        throw new RangeError('expected hertz, hooke or flores contactForceModel');
      continue;
    }
    if (name === 'tangentialDisplacementModel') {
      if (value !== 'none' && value !== 'oneStep' && value !== 'multiStep')
        throw new RangeError('expected none, oneStep or multiStep tangentialDisplacementModel');
      continue;
    }
    if (name === 'adhesionModel') {
      if (value !== 'constant' && value !== 'dmt')
        throw new RangeError('expected constant or dmt adhesionModel');
      continue;
    }
    if (name === 'characteristicImpactVelocity' || name === 'characteristicRadius') {
      readValue('solver.' + name, value, { components: 1, scalar: true, rule: 'positive' });
      continue;
    }
    if (name === 'contactStiffness' || name === 'maxLinearSpeed') {
      readValue(name, value, { components: 1, scalar: true, rule: 'positive' });
      continue;
    }
    if (name === 'iterations') {
      if (!Number.isSafeInteger(value) || Number(value) < 1)
        throw new RangeError('solver.iterations must be a positive safe integer');
      continue;
    }
    const rule = name === 'baumgarte' || name === 'jointBaumgarte' ? 'unitInterval' : 'nonNegative';
    readValue('solver.' + name, value, { components: 1, scalar: true, rule });
  }
  return {
    ...SOLVER_DEFAULTS,
    warmStart: true,
    sleeping: true,
    ...(cleaned as WorldOptions['solver']),
  };
}

/** MathTS standard gravity along `-WORLD_DEFAULTS.up`, m/s^2. */
function defaultGravity(): number[] {
  const g = standardGravity.toNumeric('m/s^2');
  if (typeof g !== 'number') throw new TypeError('MathTS gravity did not convert to a number');
  // `+ 0` turns the -0 of a zero component into 0.
  return WORLD_DEFAULTS.up.map((u) => -g * u + 0);
}

/**
 * Creates an empty world.
 *
 * ```ts
 * const world = createWorld({ dims: 3 }); // gravity [0, -9.80665, 0] from MathTS
 * ```
 *
 * Throws a `TypeError` for an unknown option or a malformed value and a
 * `RangeError` for an unsupported dimension, integrator or capacity.
 */
export function createWorld(options: WorldOptions): World {
  requireRecord('createWorld options', options);
  rejectUnknownKeys('createWorld options', options, OPTION_KEYS);
  const { dims } = options;
  if (!(SUPPORTED_DIMS as readonly unknown[]).includes(dims)) {
    throw new RangeError(`dims must be one of ${SUPPORTED_DIMS.join(', ')}; got ${String(dims)}`);
  }
  const integrator = options.integrator ?? WORLD_DEFAULTS.integrator;
  if (!INTEGRATOR_CATALOG.some((record) => record.name === integrator)) {
    const known = INTEGRATOR_CATALOG.map((record) => record.name).join(', ');
    throw new RangeError(`integrator must be one of ${known}; got ${String(integrator)}`);
  }
  const gravity =
    options.gravity === undefined
      ? defaultGravity()
      : PLANAR_VIEWS[dims === 2 ? 'vector' : 'same'].lift(
          readValue('gravity', options.gravity, { components: dims, rule: 'finite' })
        );
  const capacity = options.initialBodyCapacity ?? WORLD_DEFAULTS.initialBodyCapacity;
  if (!Number.isInteger(capacity) || capacity < 1 || capacity > MAX_BODIES) {
    throw new RangeError(
      `initialBodyCapacity must be an integer from 1 to ${MAX_BODIES}; got ${capacity}`
    );
  }
  const settings = resolveSolverOptions(options.solver);
  const world: World = {
    dims,
    gravity: Float64Array.from(gravity),
    integrator,
    time: 0,
    steps: 0,
    bodies: createBodyStore(capacity),
    colliders: { next: 1, byHandle: new Map() },
    broadphase: { order: [] },
    joints: { next: 1, byHandle: new Map() },
    solver: { options: settings, cache: new Map(), touching: new Map() },
    events: [],
  };
  registerWorld(world);
  return world;
}
