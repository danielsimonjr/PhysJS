/** Loads on a lattice. No rigid fit or additional proxy is needed. */
import type { BodyHandle, NumericInput } from '@danielsimonjr/physjs-core';
import { getBodyType, getMass, getPosition, getLinearVelocity } from '../world/bodies';
import { readWorldVector } from '../world/planar';
import { applyImpulse } from '../dynamics/actions';
import {
  addPersistentLoad,
  clearPersistentLoad,
  getPersistentLoad,
} from '../dynamics/persistent-loads';
import { scalar } from './common';
import type { SoftBody } from './soft-body';

interface Mobile {
  h: BodyHandle;
  m: number;
}
type Load = (node: Mobile, mass: number) => number[] | undefined;

function mobile(s: SoftBody, index?: number) {
  const { world, particles } = s;
  if (
    index !== undefined &&
    (!Number.isSafeInteger(index) || index < 0 || index >= particles.length)
  )
    throw new RangeError('invalid particle index');
  return (index === undefined ? particles : [particles[index]!]).flatMap((h) => {
    const type = getBodyType(world, h);
    if (type === 'kinematic-position') return [];
    if (type !== 'dynamic' || world.locks?.get(h)?.translation.some(Boolean))
      throw new RangeError('expected a free soft particle');
    const m = getMass(world, h);
    if (!(m > 0 && Number.isFinite(m))) throw new RangeError('expected positive particle mass');
    return [{ h, m }];
  });
}

// Stage the complete operation. An invalid last particle or an overflow
// must leave both the earlier particles and their activation unchanged.
function scatter(s: SoftBody, load: Load, force = false, index?: number) {
  const { world } = s;
  const nodes = mobile(s, index);
  const total = nodes.reduce((sum, n) => sum + n.m, 0);
  if (!Number.isFinite(total)) throw new RangeError('soft mass overflow');
  const edits = nodes.flatMap((node) => {
    const { h, m } = node;
    const amount = load(node, total)?.slice(0, world.dims);
    if (!amount?.some((x) => x !== 0)) return [];
    const before = force ? getPersistentLoad(world, h).force : getLinearVelocity(world, h);
    if (
      amount.some(
        (x, i) => !Number.isFinite(x) || !Number.isFinite(before[i]! + (force ? x : x / m))
      )
    )
      throw new RangeError('particle load overflow');
    return [{ h, amount }];
  });
  for (const { h, amount } of edits) {
    if (force) addPersistentLoad(world, h, { force: amount });
    else applyImpulse(world, h, amount);
  }
}

/** Apply a total impulse in N s, divided by mobile mass fraction. */
export function applySoftBodyImpulse(s: SoftBody, impulse: NumericInput) {
  const j = readWorldVector(s.world, 'impulse', impulse);
  scatter(s, ({ m }, mass) => j.map((x) => x * (m / mass)));
}

/** Give each mobile particle the same change of velocity in m/s. */
export function applySoftVelocityChange(s: SoftBody, delta: NumericInput) {
  const dv = readWorldVector(s.world, 'velocity change', delta);
  scatter(s, ({ m }) => dv.map((x) => x * m));
}

/** Apply an impulse in N s to a single free particle. */
export function applySoftParticleImpulse(s: SoftBody, index: number, impulse: NumericInput) {
  if (!Number.isSafeInteger(index)) throw new RangeError('invalid particle index');
  const j = readWorldVector(s.world, 'impulse', impulse);
  scatter(s, () => j, false, index);
}

function spatial(s: SoftBody, origin: NumericInput, radius: number, vector: number[] | number) {
  const p = readWorldVector(s.world, 'point', origin);
  scalar('falloff radius', radius, 'finite');
  scatter(s, ({ h }) => {
    const r = Array.from(getPosition(s.world, h), (x, i) => x - p[i]!);
    const d = Math.hypot(...r);
    if (!Number.isFinite(d)) throw new RangeError('particle distance overflow');
    if (radius > 0 && d >= radius) return;
    const scale = radius > 0 ? 1 - d / radius : 1;
    if (typeof vector !== 'number') return vector.map((x) => x * scale);
    if (d === 0) return;
    return r.map((x) => (x / d) * vector * scale);
  });
}

/** Per-particle impulse in N s with linear distance falloff. A nonpositive radius is unbounded. */
export function applySoftImpulseAtPoint(
  s: SoftBody,
  impulse: NumericInput,
  point: NumericInput,
  radius: number
) {
  spatial(s, point, radius, readWorldVector(s.world, 'impulse', impulse));
}

/** Radial impulse in N s. Negative magnitudes attract. A particle at the center receives none. */
export function applySoftRadialImpulse(
  s: SoftBody,
  center: NumericInput,
  magnitude: number,
  radius: number
) {
  spatial(s, center, radius, scalar('impulse', magnitude, 'finite'));
}

/** Add a persistent force in N, either total over mobile mass or per mobile particle. */
export function addSoftBodyForce(
  s: SoftBody,
  force: NumericInput,
  distribution: 'total' | 'per-particle' = 'total'
) {
  if (distribution !== 'total' && distribution !== 'per-particle')
    throw new RangeError('invalid soft force distribution');
  const f = readWorldVector(s.world, 'force', force);
  scatter(s, ({ m }, mass) => (distribution === 'total' ? f.map((x) => x * (m / mass)) : f), true);
}

/** Add a persistent force in N to a free particle. */
export function addSoftParticleForce(s: SoftBody, index: number, force: NumericInput) {
  if (!Number.isSafeInteger(index)) throw new RangeError('invalid particle index');
  const f = readWorldVector(s.world, 'force', force);
  scatter(s, () => f, true, index);
}

/** Clear the persistent force on free particles, leaving torque and one-step loads intact. */
export function resetSoftForces(s: SoftBody) {
  for (const { h } of mobile(s)) clearPersistentLoad(s.world, h, 'force');
}
