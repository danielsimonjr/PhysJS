/** Re-evaluate conditional voxel patches against live poses before submitting
 * a contact pair to the narrowphase, including worker and captured-scene paths. */
import type { BodyHandle, ColliderHandle, ColliderRecord, World } from '@danielsimonjr/physjs-core';
import { jointExcludes } from '../joints/joints';
import { originPose } from '../world/mass-frame';
import { pointToWorld, type Pose } from './pose';

/** Compare the orientations of two voxel grids through their rotation matrices. */
export function parallelFrames(a: Pose, b: Pose) {
  // Comparing the matrices treats opposite quaternion signs identically.
  return a.matrix.every((row, i) =>
    row.every((x, j) => Math.abs(x - b.matrix[i]![j]!) <= 64 * Number.EPSILON)
  );
}

export type VoxelPoseAtImpact = (body: BodyHandle) => Pose | undefined;

function aligned(A: Pose, B: Pose, offset: readonly number[]) {
  if (!parallelFrames(A, B)) return false;
  const expected = pointToWorld(A, [offset[0]!, offset[1]!, offset[2] ?? 0]);
  const scale = Math.max(
    1,
    ...A.position.map(Math.abs),
    ...B.position.map(Math.abs),
    ...offset.map(Math.abs)
  );
  return expected.every((x, i) => Math.abs(x - B.position[i]!) <= 64 * Number.EPSILON * scale);
}

/** Never suppress contact between the owners themselves. These links do
 * not exert forces or constrain their relative motion. */
export function voxelFaces(
  world: World,
  c: ColliderRecord,
  other?: BodyHandle,
  atImpact?: VoxelPoseAtImpact,
  selected?: ReadonlyMap<ColliderHandle, ColliderRecord>
): ColliderRecord {
  const v = c.voxel;
  if (!v?.adjacent) return c;
  const owner = atImpact ? atImpact(c.body) : originPose(world, c.body);
  if (!owner) return c;
  const hidden = [...v.hidden];
  for (const link of v.adjacent) {
    if (
      link.body === other ||
      world.bodies.disabled?.has(link.body) ||
      (selected && !selected.has(link.collider))
    )
      continue;
    if (other !== undefined && jointExcludes(world, link.body, other)) continue;
    const neighbor = atImpact ? atImpact(link.body) : originPose(world, link.body);
    if (neighbor && aligned(owner, neighbor, link.offset)) hidden.push(link.patch);
  }
  return hidden.length === v.hidden.length ? c : { ...c, voxel: { ...v, hidden } };
}
