import {
  SOLVER_DEFAULTS,
  type BodyHandle,
  type BodySolverOptions,
  type World,
} from '@danielsimonjr/physjs-core';
import { wakeSlot } from '../dynamics/sleep';
import { getBodyType } from './bodies';
import { clearContactImpulses } from './colliders';
import { requireSlot } from './handles';
import { rejectUnknownKeys, requireRecord } from './validate';

const defaults: Required<BodySolverOptions> = {
  dominanceGroup: 0,
  dominanceMotion: 'moving',
  additionalPgsIterations: 0,
  ccdEnabled: false,
  softCcdPrediction: 0,
};

const fields = new Set(Object.keys(defaults));

/** Return a copy. Bodies without overrides use group zero and the world's sweep count. */
export function getBodySolverOptions(world: World, body: BodyHandle): Required<BodySolverOptions> {
  requireSlot(world.bodies, body);
  return { ...defaults, ...world.solver.bodyOptions?.get(body) };
}

/** Update the supplied options on a dynamic body. Omitted options keep their current values. */
export function setBodySolverOptions(
  world: World,
  body: BodyHandle,
  options: BodySolverOptions
): void {
  const previous = getBodySolverOptions(world, body);
  if (getBodyType(world, body) !== 'dynamic') throw new RangeError('expected dynamic body');
  requireRecord('body solver options', options);
  rejectUnknownKeys('body solver options', options, fields);
  const next = { ...previous, ...options };
  const {
    dominanceGroup,
    dominanceMotion,
    additionalPgsIterations,
    ccdEnabled,
    softCcdPrediction,
  } = next;
  if (typeof ccdEnabled !== 'boolean') throw new TypeError('expected a boolean ccdEnabled');
  if (!(Number.isFinite(softCcdPrediction) && softCcdPrediction >= 0))
    throw new RangeError('expected nonnegative softCcdPrediction');
  if (!Number.isInteger(dominanceGroup) || dominanceGroup < -127 || dominanceGroup > 127)
    throw new RangeError('dominanceGroup must be an integer in [-127, 127]');
  if (dominanceMotion !== 'moving' && dominanceMotion !== 'stationary')
    throw new RangeError('dominanceMotion must be moving or stationary');
  if (
    !Number.isSafeInteger(additionalPgsIterations) ||
    additionalPgsIterations < 0 ||
    !Number.isSafeInteger(
      additionalPgsIterations + (world.solver.options?.iterations ?? SOLVER_DEFAULTS.iterations)
    )
  )
    throw new RangeError('additionalPgsIterations must be a nonnegative safe integer');

  const changed =
    previous.dominanceGroup !== dominanceGroup || previous.dominanceMotion !== dominanceMotion;
  if (
    !changed &&
    additionalPgsIterations === previous.additionalPgsIterations &&
    ccdEnabled === previous.ccdEnabled &&
    softCcdPrediction === previous.softCcdPrediction
  )
    return;
  if (
    !dominanceGroup &&
    !additionalPgsIterations &&
    dominanceMotion === 'moving' &&
    !ccdEnabled &&
    !softCcdPrediction
  ) {
    world.solver.bodyOptions?.delete(body);
  } else (world.solver.bodyOptions ??= new Map()).set(body, next);
  if (changed || softCcdPrediction !== previous.softCcdPrediction)
    clearContactImpulses(world, (h) => world.colliders.byHandle.get(h)?.body === body);
  wakeSlot(world, requireSlot(world.bodies, body));
}
