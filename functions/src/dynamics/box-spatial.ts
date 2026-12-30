/** Contact admission, solve order and free rotation for spatial Box frames. */
import {
  mat3Inverse,
  mat3MulVec,
  quaternionConjugate,
  quaternionRotate,
} from '@danielsimonjr/mathts-functions';
import { BODY_TYPES, type ContactManifold, type World } from '@danielsimonjr/physjs-core';
import { requireSlot } from '../world/handles';
import { locksAt } from '../world/mobility';
import { retainedContactPatch, type ContactMaterial } from './solver';

/** Box3D uses its speculative distance for most convex pairs. Its
 * sphere/sphere and capsule/sphere tests require actual contact. */
export function admitSpatial(world: World, contact: ContactManifold, tolerance = 0) {
  if (contact.points.some((p) => p.depth >= -tolerance)) return true;
  const a = world.colliders.byHandle.get(contact.colliderA)!.shape.type;
  const b = world.colliders.byHandle.get(contact.colliderB)!.shape.type;
  return !(
    (a === 'sphere' && (b === 'sphere' || b === 'capsule')) ||
    (a === 'capsule' && b === 'sphere')
  );
}

/** The Box3D graph schedules dynamic/dynamic pairs before supported
 * contacts. Keep detection order within each group. */
export function orderSpatial(
  world: World,
  contacts: ContactManifold[],
  overrides: ReadonlyMap<ContactManifold, ContactMaterial>
) {
  const fixed = (h: ContactManifold['bodyA']) =>
    !BODY_TYPES[world.bodies.typeIndex[requireSlot(world.bodies, h)]!]!.dynamic;
  const moving: ContactManifold[] = [],
    supported: ContactManifold[] = [];
  for (const contact of contacts) {
    // Fresh sphere pairs need actual contact. An already held pair can
    // bridge a small speculative gap while both bodies stay in bounds.
    if (!admitSpatial(world, contact)) {
      const patch = overrides.get(contact)?.[retainedContactPatch];
      if (!patch || !patch.moving) continue;
    }
    (fixed(contact.bodyA) || fixed(contact.bodyB) ? supported : moving).push(contact);
  }
  return moving.concat(supported);
}

/** One Newton update of the implicit Euler rigid-body equation in principal
 * coordinates. Divide each row by the corresponding principal inertia.
 * Prescribed rotations, locked axes and momentum integration keep their own
 * angular updates. */
export function spatialGyro(world: World, slot: number, h: number) {
  const { angularVelocity: w, inertia, rotation } = world.bodies.fields;
  const i = 3 * slot;
  if (!w[i] && !w[i + 1] && !w[i + 2]) return;
  const u = inertia[i]!,
    v = inertia[i + 1]!,
    t = inertia[i + 2]!;
  if (
    (u === v && v === t) ||
    !(u > 0 && v > 0 && t > 0) ||
    ![u, v, t].every(Number.isFinite) ||
    locksAt(world, slot)?.rotation
  )
    return;
  const q = Array.from(rotation.subarray(4 * slot, 4 * slot + 4));
  const local = quaternionRotate(quaternionConjugate(q), Array.from(w.subarray(i, i + 3)));
  const x = local[0]!,
    y = local[1]!,
    z = local[2]!;
  const a = h * ((t - v) / u),
    b = h * ((u - t) / v),
    c = h * ((v - u) / t);
  // Columns of the Jacobian of omega + h I^-1 (omega x I omega).
  const matrix = [1, b * z, c * y, a * z, 1, c * x, a * y, b * x, 1];
  const residual = [a * y * z, b * z * x, c * x * y];
  if (!residual.some(Boolean) || !residual.every(Number.isFinite) || !matrix.every(Number.isFinite))
    return;
  const inverse = new Array<number>(9);
  mat3Inverse(inverse, matrix);
  if (!inverse.every(Number.isFinite)) return;
  const delta = mat3MulVec(new Array<number>(3), inverse, residual);
  const next = quaternionRotate(q, [x - delta[0]!, y - delta[1]!, z - delta[2]!]);
  if (next.every(Number.isFinite)) w.set(next, i);
}
