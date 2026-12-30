/** Re-evaluate conditional voxel patches against live poses before submitting
 * a contact pair to the narrowphase, including worker and captured-scene paths. */
import type {
  BodyHandle,
  ColliderHandle,
  ColliderRecord,
  VoxelBlock,
  VoxelGridRecord,
  World,
} from '@danielsimonjr/physjs-core';
import { voxelBox, voxelBoundary, type VoxelPatch } from './voxel-patch';
import { acceptsBodyTypes } from './interaction';
import { jointExcludes } from '../joints/joints';
import { originPose } from '../world/mass-frame';
import { pointToLocal, type Pose } from './pose';

/** Compare the orientations of two voxel grids through their rotation matrices. */
export function parallelFrames(a: Pose, b: Pose) {
  // Comparing the matrices treats opposite quaternion signs identically.
  return a.matrix.every((row, i) =>
    row.every((x, j) => Math.abs(x - b.matrix[i]![j]!) <= 64 * Number.EPSILON)
  );
}

export type VoxelSurfaces = { readonly voxelPatches?: readonly VoxelPatch[] };
export type VoxelPoseAtImpact = (body: BodyHandle) => Pose | undefined;

/** Older snapshots omit the adjacent array on boxes with no shared face at
 * the rest offset. Consult the grid links without changing their saved bytes. */
export function hasVoxelLinks(world: World, c: ColliderRecord) {
  const v = c.voxel;
  if (!v) return false;
  if (v.adjacent !== undefined) return true;
  const grid = world.colliders.voxels?.byHandle.get(v.grid);
  return !!grid?.neighborShifts?.size || !!grid?.surfaceNeighbors?.length;
}

/** Translation between lattice origins in cells. Never snap an offset that
 * is resolvably fractional, even far from the world origin. */
export function latticeShift(a: VoxelGridRecord, b: VoxelGridRecord, A?: Pose, B?: Pose) {
  const offset = A && B ? pointToLocal(A, B.position) : [0, 0, 0];
  const scale = A && B ? Math.max(...A.position.map(Math.abs), ...B.position.map(Math.abs)) : 0;
  const shift: number[] = [];
  for (const [k, size] of a.voxelSize.entries()) {
    const delta = (offset[k]! + b.origin[k]! - a.origin[k]!) / size;
    const nearest = Math.round(delta);
    const tolerance = Math.min(
      1e-6,
      32 * Number.EPSILON * Math.max(1, Math.abs(delta), scale / size)
    );
    if (!Number.isSafeInteger(nearest) || Math.abs(delta - nearest) > tolerance) return;
    shift.push(nearest);
  }
  return shift;
}

/** A common face has zero thickness along exactly one axis. Work in integer
 * cells until the last conversion, so edge and point touches stay exposed. */
function movingPatch(
  a: VoxelBlock,
  b: VoxelBlock,
  shift: readonly number[],
  size: readonly number[]
): VoxelBlock['hidden'][number] | undefined {
  let axis = -1,
    sign = 0;
  const lo: number[] = [],
    hi: number[] = [];
  for (const [k, s] of size.entries()) {
    const start = Math.max(a.min[k]!, b.min[k]! + shift[k]!);
    const end = Math.min(a.max[k]!, b.max[k]! + shift[k]!);
    if (end < start) return;
    if (start === end) {
      if (axis !== -1) return;
      axis = k;
      sign = start === a.min[k]! ? -1 : 1;
    }
    const center = (a.min[k]! + a.max[k]!) / 2;
    lo.push((start - center) * s);
    hi.push((end - center) * s);
  }
  return axis === -1 ? undefined : [axis, sign, lo, hi];
}

/** Never suppress contact between the owners themselves. These links do
 * not exert forces or constrain their relative motion. */
export function voxelFaces(
  world: World,
  c: ColliderRecord,
  other?: ColliderRecord,
  atImpact?: VoxelPoseAtImpact,
  selected?: ReadonlyMap<ColliderHandle, ColliderRecord>
): ColliderRecord & VoxelSurfaces {
  const v = c.voxel;
  if (!v) return c;
  const grids = world.colliders.voxels?.byHandle;
  const grid = grids?.get(v.grid);
  if (!grid?.neighborShifts?.size && !grid?.surfaceNeighbors?.length) return c;
  const owner = atImpact ? atImpact(c.body) : originPose(world, c.body);
  if (!owner) return c;
  const hidden = [...v.hidden];
  const patches: VoxelPatch[] = [];
  const box = grid.surfaceNeighbors?.length ? voxelBox(owner, grid, v) : undefined;
  for (const id of grid.neighbors) {
    const rest = grid.neighborShifts?.get(id);
    if (!rest && !grid.surfaceNeighbors?.includes(id)) continue;
    const peer = grids!.get(id);
    if (!peer || peer.body === other?.body || world.bodies.disabled?.has(peer.body)) continue;
    if (other) {
      if (jointExcludes(world, peer.body, other.body)) continue;
      // Every packed box has the same grid settings. With mixed owner
      // types one side can be filtered even when the masks match.
      if (
        other.activeCollisionTypes !== undefined ||
        peer.settings.activeCollisionTypes !== undefined
      ) {
        const sample = world.colliders.byHandle.get(peer.handles[0]!);
        if (!sample || !acceptsBodyTypes(world, sample, other)) continue;
      }
    }
    const neighbor = atImpact ? atImpact(peer.body) : originPose(world, peer.body);
    if (!neighbor) continue;
    if (!rest) {
      for (const h of peer.handles) {
        if (selected && !selected.has(h)) continue;
        const block = world.colliders.byHandle.get(h)?.voxel;
        if (!block) continue;
        const patch = voxelBoundary(box!, voxelBox(neighbor, peer, block));
        if (patch && patch !== 'overlap') patches.push(patch);
      }
      continue;
    }
    if (!parallelFrames(owner, neighbor)) continue;
    const shift = latticeShift(grid, peer, owner, neighbor);
    if (!shift) continue;
    if (shift.every((n, k) => n === rest[k])) {
      for (const link of v.adjacent ?? []) {
        if (
          (!selected || selected.has(link.collider)) &&
          world.colliders.byHandle.get(link.collider)?.voxel?.grid === id
        )
          hidden.push(link.patch);
      }
      continue;
    }
    // At another integral offset the contacting box, axis, side and covered
    // rectangle can all change. Recompute against the current packed boxes.
    for (const handle of peer.handles) {
      if (selected && !selected.has(handle)) continue;
      const block = world.colliders.byHandle.get(handle)?.voxel;
      if (!block) continue;
      const patch = movingPatch(v, block, shift, grid.voxelSize);
      if (patch) hidden.push(patch);
    }
  }
  if (!patches.length && hidden.length === v.hidden.length) return c;
  return { ...c, voxel: { ...v, hidden }, ...(patches.length && { voxelPatches: patches }) };
}
