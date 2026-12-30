/** A freshly empty ball pair still has a reference transform in Box.
 * Only hold it across translations. A rotated or unsupported support
 * always gets a fresh clip, including after an older checkpoint. */
import type { ColliderHandle, World } from '@danielsimonjr/physjs-core';
import { bodyPose, type Pose } from './collision/pose';
import { sub, type Vec } from './collision/vector';

type Pair = { readonly colliderA: ColliderHandle; readonly colliderB: ColliderHandle };

export function roundPair(world: World, pair: Pair) {
  const a = world.colliders.byHandle.get(pair.colliderA)!;
  const b = world.colliders.byHandle.get(pair.colliderB)!;
  if (
    a.sensor ||
    b.sensor ||
    a.contactSkin ||
    b.contactSkin ||
    a.oneSided ||
    b.oneSided ||
    a.voxel ||
    b.voxel ||
    a.fixInternalEdges ||
    b.fixInternalEdges
  )
    return false;
  const ball = world.dims === 2 ? 'circle' : 'sphere';
  const capsule = world.dims === 2 ? 'capsule2d' : 'capsule';
  return (
    (a.shape.type === ball && (b.shape.type === ball || b.shape.type === capsule)) ||
    (a.shape.type === capsule && b.shape.type === ball)
  );
}

/** Translation of B's centre from A and both unit rotations, in world axes. */
export type EmptyRoundPose = readonly number[];

export function checkedEmptyRoundPose(p: EmptyRoundPose) {
  if (
    !Array.isArray(p) ||
    p.length !== 11 ||
    !Array.from(p).every(Number.isFinite) ||
    Math.abs(Math.hypot(...p.slice(3, 7)) - 1) > 1e-7 ||
    Math.abs(Math.hypot(...p.slice(7)) - 1) > 1e-7
  )
    throw new RangeError('invalid Box empty round pose');
  return Object.freeze([...p]);
}

export function emptyRoundPoseAt(delta: Vec, a: Pose, b: Pose): EmptyRoundPose {
  return Object.freeze([...delta, ...a.rotation, ...b.rotation]);
}
export function currentRoundPose(world: World, p: Pair) {
  const a = bodyPose(world, world.colliders.byHandle.get(p.colliderA)!.body);
  const b = bodyPose(world, world.colliders.byHandle.get(p.colliderB)!.body);
  return emptyRoundPoseAt(sub(b.position, a.position), a, b);
}

export function withinRoundTolerance(p: EmptyRoundPose, q: EmptyRoundPose, limit: number) {
  const travel = Math.hypot(p[0]! - q[0]!, p[1]! - q[1]!, p[2]! - q[2]!);
  if (travel >= Math.min(limit, 0.02)) return false;
  for (const start of [3, 7]) {
    let dot = 0;
    for (let i = start; i < start + 4; i++) dot += p[i]! * q[i]!;
    const sign = dot < 0 ? -1 : 1;
    for (let i = start; i < start + 4; i++) if (Math.abs(p[i]! - sign * q[i]!) > 1e-7) return false;
  }
  return true;
}
