/** Internal selection of a common detection interval for the Box steppers.
 * Spatial joint ordering is selected independently of substep count. */
import type { World } from '@danielsimonjr/physjs-core';
import type { BoxFrame } from '../world/box-frame';
import type { ContactResponse } from './contact-response';

export const ordered = Symbol('ordered mixed response');
export const lateLocks = Symbol('project motion locks before position integration');
export const pendingTorque = Symbol('Box3D pending inertia torque');
export const spatial = Symbol('spatial contact substeps');
const frame = Symbol('contact frame');
export type BoxSettings = ContactResponse & {
  readonly [ordered]?: number;
  readonly [lateLocks]?: true;
  readonly [spatial]?: number;
  readonly [frame]?: BoxFrame;
  readonly [pendingTorque]?: (world: World, dt: number) => void;
};
export function boxSubsteps(response?: BoxSettings) {
  return response?.[ordered] ?? response?.[spatial] ?? 1;
}
export function projectAfterSolve(response?: BoxSettings) {
  return !!response?.[lateLocks];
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
  return response?.[spatial] === undefined && isOrdered(response);
}
export function isOrdered(response?: BoxSettings) {
  return response?.[ordered] !== undefined;
}

export function validateSpatial(world: World, response: BoxSettings) {
  const n = response[spatial];
  if (n === undefined) return;
  if (!Number.isSafeInteger(n) || n < 1) throw new RangeError('invalid Box3D substep count');
  if (n === 1 && !isOrdered(response)) return;
  if (isOrdered(response)) {
    if (
      world.joints.planetaries?.size ||
      world.joints.clutches?.size ||
      world.joints.torqueConverters?.size
    )
      throw new RangeError('Box3D contact ordering does not support shaft couplings');
    for (const j of world.joints.byHandle.values())
      if (
        ![
          'distance',
          'fixed',
          'filter',
          'parallel',
          'motor',
          'prismatic',
          'hinge',
          'spherical',
          'wheel',
          'spring',
        ].includes(j.type) ||
        j.mimic
      )
        throw new RangeError('unsupported joint for Box3D contact ordering: ' + j.type);
  }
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
