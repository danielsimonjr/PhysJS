import type { World, InteractionGroups } from '@danielsimonjr/physjs-core';
import { groupsMatch, colliderAabb } from '../collision/broadphase';
import { colliderProxy } from '../collision/contacts';
import { pointProxy } from '../collision/proxy';
import { proximity } from '../collision/narrowphase';
import { bodyPose } from '../collision/pose';
import { applyImpulse, velocityAtPoint } from '../dynamics/actions';
import { worldInverseInertia } from '../dynamics/sample';
import { requireSlot, activeCollider } from '../world/handles';
import { getBodyType } from '../world/bodies';
import { cross, sub, dot, scale, add, neg } from '../collision/vector';
import { scalar } from './common';
import { sample, type Fluid } from './fluid';

/**
 * Resolve discrete no-penetration contact between fluid particles and rigid
 * colliders. Momentum exchange uses the rigid body's full point velocity
 * and its inverse inertia in the world frame. Neither clock is advanced.
 */
export function coupleFluid(
  world: World,
  fluid: Fluid,
  particleRadius: number,
  groups?: InteractionGroups
): number {
  if (world.dims !== 3) throw new RangeError('Fluid coupling requires a 3D world');
  scalar('particleRadius', particleRadius);
  let contacts = 0;
  const { position: x, velocity: v, particleMass: m } = fluid;
  for (const c of world.colliders.byHandle.values()) {
    if (
      !activeCollider(world, c) ||
      c.sensor ||
      !groupsMatch(groups, c.collisionGroups) ||
      !groupsMatch(groups, c.solverGroups)
    )
      continue;
    const box = colliderAabb(world, c);
    const solid = colliderProxy(world, c);
    const body = bodyPose(world, c.body);
    const dynamic = getBodyType(world, c.body) === 'dynamic';
    const slot = requireSlot(world.bodies, c.body);
    const { inverseMass, inverseInertia } = world.bodies.fields;
    const inverse = Array.from(inverseInertia.subarray(3 * slot, 3 * slot + 3));
    const lock = world.locks?.get(c.body);
    for (let offset = 0; offset < x.length; offset += 3) {
      if (
        box.min.some(
          (lo, i) =>
            x[offset + i]! < lo - particleRadius || x[offset + i]! > box.max[i]! + particleRadius
        )
      )
        continue;
      const center = Array.from(x.subarray(offset, offset + 3));
      const { pointA, normal, separation } = proximity(solid, pointProxy(center));
      if (separation > particleRadius) continue;
      contacts++;
      // Separate only the particle. Applying a position impulse to a constrained
      // rigid body here would invalidate its other contacts and joint anchors.
      const projected = add(center, scale(normal, particleRadius - separation));
      if (fluid.bounds) {
        const { min, max } = fluid.bounds;
        for (let i = 0; i < 3; i++)
          projected[i] = Math.min(max[i]!, Math.max(min[i]!, projected[i]!));
      }
      x.set(projected, offset);
      const velocity = Array.from(v.subarray(offset, offset + 3));
      const approach = dot(sub(velocityAtPoint(world, c.body, pointA), velocity), normal);
      if (approach <= 0) continue;
      let effectiveInverse = 1 / m;
      if (dynamic) {
        const arm = cross(sub(pointA, body.position), normal);
        const free = lock
          ? normal.reduce((sum, x, i) => sum + (lock.translation[i] ? 0 : x * x), 0)
          : 1;
        effectiveInverse +=
          free * inverseMass[slot]! +
          dot(arm, worldInverseInertia(body.rotation, inverse, arm, lock?.rotation));
      }
      const impulse = scale(normal, ((1 + c.restitution) * approach) / effectiveInverse);
      applyImpulse(world, c.body, neg(impulse), pointA);
      v.set(add(velocity, scale(impulse, 1 / m)), offset);
    }
  }
  if (contacts) {
    const { density, pressure } = sample(fluid, x);
    fluid.density.set(density);
    fluid.pressure.set(pressure);
  }
  return contacts;
}
