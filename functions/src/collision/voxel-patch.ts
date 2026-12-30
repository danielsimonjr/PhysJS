/** Pose-based contact between independently packed chunks. The integer
 * lattice path does not enter this module. */
import type { VoxelBlock, VoxelGridRecord } from '@danielsimonjr/physjs-core';
import { directionToLocal, pointToWorld, type Pose } from './pose';
import { cross, dot, sub, unit, type Vec } from './vector';

type Block = Pick<VoxelBlock, 'min' | 'max'>;
type Box = { center: Vec; axes: Vec[]; half: number[]; frame: Pose };

export function voxelBox(frame: Pose, grid: VoxelGridRecord, b: Block): Box {
  const offset = [0, 0, 0];
  const half = grid.voxelSize.map((s, i) => {
    offset[i] = grid.origin[i]! + (s * (b.min[i]! + b.max[i]!)) / 2;
    return (s * (b.max[i]! - b.min[i]!)) / 2;
  });
  return {
    frame,
    center: pointToWorld(frame, offset),
    half,
    axes: half.map((_, i) => frame.matrix.map((row) => row[i]!)),
  };
}

function radius(axes: Vec[], half: number[], direction: Vec) {
  let result = 0;
  for (let i = 0; i < axes.length; i++) result += Math.abs(dot(axes[i]!, direction)) * half[i]!;
  return result;
}

/** One side of a coplanar patch. Testing the opposing box in its own
 * coordinates retains the exact clipped footprint, even for a tilted edge. */
export type VoxelPatch = {
  axis: number;
  sign: number;
  distance: number;
  center: Vec;
  axes: Vec[];
  half: number[];
  tol: number;
};

/** Box SAT shared by edits and moving coverage. A planar patch exists
 * only when the projections touch along one unique direction, and both
 * boxes have a face perpendicular to that direction. */
export function voxelBoundary(a: Box, b: Box): VoxelPatch | 'overlap' | undefined {
  const delta = sub(b.center, a.center);
  const tol = Math.min(
    1e-6 * Math.min(...a.half, ...b.half),
    64 *
      Number.EPSILON *
      Math.max(1, ...a.half, ...b.half, ...a.center.map(Math.abs), ...b.center.map(Math.abs))
  );
  // Cheap broad rejection before the fifteen possible 3D axes.
  if (Math.hypot(...delta) > Math.hypot(...a.half) + Math.hypot(...b.half) + tol) return;
  const axes = [...a.axes, ...b.axes];
  if (a.axes.length === 3)
    for (const u of a.axes)
      for (const v of b.axes) {
        const n = unit(cross(u, v), 1e-12);
        if (n) axes.push(n);
      }
  let face: Vec | undefined;
  for (const n of axes) {
    const gap = Math.abs(dot(delta, n)) - radius(a.axes, a.half, n) - radius(b.axes, b.half, n);
    if (gap > tol) return;
    if (gap >= -tol) {
      if (face && unit(cross(face, n), 1e-12)) return;
      face ??= n;
    }
  }
  if (!face) return 'overlap';
  const parallel = (axis: Vec) => !unit(cross(axis, face!), 1e-12);
  const axis = a.axes.findIndex(parallel);
  if (axis < 0 || !b.axes.some(parallel)) return;
  const sign = dot(delta, a.axes[axis]!) > 0 ? 1 : -1;
  return {
    axis,
    sign,
    distance: sign * a.half[axis]!,
    tol,
    center: directionToLocal(a.frame, delta),
    axes: b.axes.map((n) => directionToLocal(a.frame, n)),
    half: b.half,
  };
}

export function coversVoxelPatch(patch: VoxelPatch, point: Vec, normal: Vec, roundoff: number) {
  const { axis, sign, distance, center, axes, half } = patch;
  const tol = Math.max(roundoff, patch.tol);
  if (sign * normal[axis]! <= 1e-9 || Math.abs(point[axis]! - distance) > tol) return false;
  const delta = sub(point, center);
  if (axes.some((n, i) => Math.abs(dot(n, delta)) > half[i]! + tol)) return false;
  // A normal that also supports the neighbor is a real exterior normal.
  return radius(axes, half, normal) > dot(delta, normal) + tol;
}
