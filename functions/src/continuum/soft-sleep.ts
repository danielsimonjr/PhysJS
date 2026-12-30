/** Sleep free lattices as a unit, independent of the rigid island timers. */
import type { BodyHandle, World } from '@danielsimonjr/physjs-core';
import { getBodyType } from '../world/bodies';
import { requireSlot } from '../world/handles';
import { emit } from '../world/events';
import { wakeBody, isSleeping } from '../dynamics/sleep';
import type { SoftBody } from './soft-body';
import { getPendingSoftTears } from './soft-pending';

/** True only when every mobile particle is asleep. */
export function isSoftBodySleeping(s: SoftBody) {
  const free = s.particles.filter((h) => getBodyType(s.world, h) === 'dynamic');
  return free.length > 0 && free.every((h) => isSleeping(s.world, h));
}

/** Wake the complete selection, including neighbors of a loaded particle. */
export function wakeSoftBody(s: SoftBody) {
  for (const h of s.particles) requireSlot(s.world.bodies, h);
  for (const h of s.particles) wakeBody(s.world, h);
}

/** Single precision accumulation preserves the native transition frame at 120 Hz. */
export function softSleep(
  world: World,
  bodies: readonly SoftBody[],
  dt: number,
  paused: ReadonlySet<SoftBody>,
  driven: ReadonlySet<SoftBody>,
  hasSurface: boolean
) {
  const slots = new Set<number>();
  const links: { bodyA: BodyHandle; bodyB: BodyHandle }[] = [];
  const resting = new Set<SoftBody>();
  const { fields: f } = world.bodies;
  for (const s of bodies) {
    if (paused.has(s)) continue;
    if (!s.canSleep || world.solver.options?.sleeping === false) {
      for (const h of s.particles) {
        if (s.canSleep === false) slots.add(requireSlot(world.bodies, h));
        wakeBody(world, h);
      }
      continue;
    }
    const free = s.particles.filter((h) => getBodyType(world, h) === 'dynamic');
    if (!free.length) continue;
    const ids = free.map((h) => requireSlot(world.bodies, h));
    for (const i of ids) slots.add(i);
    const busy =
      driven.has(s) ||
      hasSurface ||
      s.attachments.size > 0 ||
      getPendingSoftTears(s) ||
      s.particles.some((h) => world.targets?.has(h)) ||
      free.some((h) => world.solver.bodyOptions?.get(h)?.canSleep === false);
    const quiet = ids.every((i) => {
      const v = f.linearVelocity;
      return Math.fround(Math.hypot(v[3 * i]!, v[3 * i + 1]!, v[3 * i + 2]!)) < Math.fround(0.1);
    });
    const all = ids.every((i) => f.asleep[i] === 1);
    if (busy || !quiet || (!all && ids.some((i) => f.asleep[i] === 1))) {
      wakeSoftBody(s);
      continue;
    }
    if (!all) {
      let prior = Infinity;
      for (const i of ids) prior = Math.min(prior, f.sleepTimer[i]!);
      const time = Math.fround(prior + Math.fround(dt));
      for (const i of ids) f.sleepTimer[i] = time;
      if (time < 0.5) continue;
      for (const [k, i] of ids.entries()) {
        f.asleep[i] = 1;
        f.linearVelocity.fill(0, 3 * i, 3 * i + 3);
        f.angularVelocity.fill(0, 3 * i, 3 * i + 3);
        emit(world, { type: 'sleep', body: free[k]! });
      }
    }
    resting.add(s);
    // One incoming contact wakes the entire connected lattice before
    // effective masses are prepared. These links add no constraint rows.
    for (let i = 1; i < free.length; i++) links.push({ bodyA: free[0]!, bodyB: free[i]! });
  }
  return { slots, links, resting };
}
