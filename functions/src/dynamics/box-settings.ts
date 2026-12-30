/** Internal selection of a common detection interval for the Box steppers.
 * Only the planar schedule opts into ordered joint rows. */
import type { World } from '@danielsimonjr/physjs-core';
import type { BoxFrame } from '../world/box-frame';
import type { ContactResponse } from './contact-response';

export const ordered = Symbol('ordered planar response');
export const spatial = Symbol('spatial contact substeps');
const frame = Symbol('contact frame');
export type BoxSettings = ContactResponse & {
  readonly [ordered]?: number;
  readonly [spatial]?: number;
  readonly [frame]?: BoxFrame;
};
export function boxSubsteps(response?: BoxSettings) {
  return response?.[ordered] ?? response?.[spatial] ?? 1;
}
export function currentFrame(response?: BoxSettings) {
  return response?.[frame];
}
export function framedResponse(response: ContactResponse, active: BoxFrame): BoxSettings {
  return {
    ...response,
    [frame]: active,
    restitutionIterations: active.index + 1 === active.count ? response.restitutionIterations : 0,
  };
}
export function isPlanar(response?: BoxSettings) {
  return response?.[ordered] !== undefined;
}

export function validateSpatial(world: World, response: BoxSettings) {
  const n = response[spatial];
  if (n === undefined) return;
  if (!Number.isSafeInteger(n) || n < 1) throw new RangeError('invalid Box3D substep count');
  if (n === 1) return;
  if (
    world.dims !== 3 ||
    !response.frictionAfterMotion ||
    world.solver.options?.frictionModel === 'cone'
  )
    throw new RangeError('Box3D substeps require a 3D sequential friction solver');
  for (const settings of world.solver.bodyOptions?.values() ?? [])
    if (settings.additionalPgsIterations || settings.additionalSolverIterations)
      throw new RangeError('Box3D contact substeps require one common sweep and step size');
}
