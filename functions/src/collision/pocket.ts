/** Single-pin track engagement in the transverse section of each sprocket disk. */
import type { ColliderRecord, ContactManifold } from '@danielsimonjr/physjs-core';
import type { ContactPair } from './contacts';
import { directionToLocal, directionToWorld, pointToLocal, pointToWorld } from './pose';
import { pairSkin } from './skin';
import { neg } from './vector';

/** Roller cylinders are section markers for a specific rim, and only those
 * rollers engage its tooth flanks. External obstacles still see the rim. */
export function trackPair(a: ColliderRecord, b: ColliderRecord) {
  if (a.trackShoe?.roller)
    return b.trackPocket && a.trackShoe.sprocket === b.body ? 'pocket' : 'skip';
  if (b.trackShoe?.roller)
    return a.trackPocket && b.trackShoe.sprocket === a.body ? 'pocket' : 'skip';
  if (
    (a.trackPocket && b.trackShoe?.sprocket === a.body) ||
    (b.trackPocket && a.trackShoe?.sprocket === b.body)
  )
    return 'skip';
  return 'ordinary';
}

/** Both proxies are cylinders with local Y along the axle. Intersect the roller
 * axis with the disk midplane before testing the nearest concave tooth flank. */
export function pocketContact([a, b]: ContactPair, margin: number): ContactManifold | undefined {
  const gear = a.record.trackPocket ? a : b;
  const pin = gear === a ? b : a;
  const profile = gear.record.trackPocket;
  const roller = pin.record.trackShoe;
  const wheel = gear.record.shape,
    cylinder = pin.record.shape;
  if (
    !profile ||
    !roller?.roller ||
    roller.sprocket !== gear.record.body ||
    wheel.type !== 'cylinder' ||
    cylinder.type !== 'cylinder'
  )
    return;
  const q = pointToLocal(gear.pose, pin.pose.position);
  const axis = directionToLocal(gear.pose, directionToWorld(pin.pose, [0, 1, 0]));
  if (Math.abs(axis[1]!) < 1e-8) return;
  const t = -q[1]! / axis[1]!;
  if (Math.abs(t) > cylinder.halfHeight) return;
  const x = q[0]! + t * axis[0]!,
    z = q[2]! + t * axis[2]!;
  const { teeth, phase, orbit, radius } = profile;
  const pitch = (2 * Math.PI) / teeth;
  const offset = phase % pitch;
  const angle = offset + pitch * Math.round((Math.atan2(z, x) - offset) / pitch);
  const cx = orbit * Math.cos(angle),
    cz = orbit * Math.sin(angle);
  const dx = cx - x,
    dz = cz - z;
  const distance = Math.hypot(dx, dz);
  const depth = distance + cylinder.radius - radius;
  const skin = pairSkin(a.record, b.record);
  if (distance === 0 || depth + skin < -margin) return;
  const nx = dx / distance,
    nz = dz / distance;
  // Truncate the pocket at its addendum. The exterior of the same circle
  // past either tip is empty space.
  const px = cx - radius * nx,
    pz = cz - radius * nz;
  if (Math.hypot(px, pz) > wheel.radius) return;
  const position = pointToWorld(gear.pose, [px - depth * 0.5 * nx, 0, pz - depth * 0.5 * nz]);
  const n = directionToWorld(gear.pose, [nx, 0, nz]);
  const normal = gear === a ? n : neg(n);
  return {
    colliderA: a.handle,
    colliderB: b.handle,
    bodyA: a.record.body,
    bodyB: b.record.body,
    normal: [normal[0]!, normal[1]!, normal[2]!],
    points: [{ position: [position[0]!, position[1]!, position[2]!], depth: depth + skin }],
  };
}
