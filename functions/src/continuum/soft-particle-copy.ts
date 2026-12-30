import type { ColliderHandle } from '@danielsimonjr/physjs-core';
import { addBody, getLinearVelocity, getPosition } from '../world/bodies';
import { addCollider, getCollider } from '../world/colliders';
import { setAxisLocks, setMassProperties } from '../world/mobility';
import { requireSlot } from '../world/handles';
import type { SoftBody } from './soft-body';
// Validate all seam colliders before allocating any new handles. Read the
// fields at commit time because adding particles can grow the body store.
export function prepareParticleCopy(s: SoftBody, source: number, mass: number, retained: number) {
  const { world } = s;
  const original = s.particles[source]!,
    slot = requireSlot(world.bodies, original);
  const record = s.colliders.length ? getCollider(world, s.colliders[source]!) : undefined;
  if (
    s.colliders.length &&
    (!record ||
      record.body !== original ||
      record.contributesMass !== false ||
      (record.shape.type !== 'circle' && record.shape.type !== 'sphere') ||
      record.offset ||
      record.rotation ||
      record.surfaceVelocity)
  )
    throw new RangeError('expected an unmodified particle collider');
  return () => {
    const body = addBody(world, {
      type: 'dynamic',
      enabled: !world.bodies.disabled?.has(original),
      mass,
      position: getPosition(world, original),
      linearVelocity: getLinearVelocity(world, original),
      linearDamping: world.bodies.fields.linearDamping[slot]!,
      gravityScale: world.bodies.fields.gravityScale[slot]!,
    });
    setAxisLocks(world, body, { rotation: true });
    let collider: ColliderHandle | undefined;
    if (record) {
      const { body: _body, mass: _mass, inertia: _inertia, ...descriptor } = record;
      collider = addCollider(world, body, descriptor);
    }
    setMassProperties(world, original, retained, world.dims === 2 ? [1] : [1, 1, 1]);
    const next = requireSlot(world.bodies, body);
    const { force } = world.bodies.fields;
    for (let axis = 0; axis < world.dims; axis++) {
      const old = 3 * slot + axis;
      const share = force[old]! * (mass / (mass + retained));
      force[old] = force[old]! - share;
      force[3 * next + axis] = share;
    }
    return { body, collider };
  };
}
