import { cross, dot, scale, sub, unit } from '../collision/vector';
import type { SoftBody } from './soft-body';
import { softPieces } from './soft-cut';

const axes = [
  [1, 0, 0],
  [0, 1, 0],
  [0, 0, 1],
];
const pad = (x: number[]) => [x[0]!, x[1]!, x[2] ?? 0];

// Construct an orthonormal basis for rigid velocities compatible with
// stationary pins. Translation survives only on an unpinned component.
// One pivot admits rotation, two admit spin along their common axis.
export function deformationFilter(
  s: SoftBody,
  x: number[][],
  map: number[],
  rate: number,
  dt: number
) {
  const d = s.world.dims;
  const amount = -Math.expm1(-dt * rate);
  const filters = softPieces(s).flatMap((ids) => {
    const pinned = ids.filter((i) => map[i] === -1);
    const free = ids.filter((i) => map[i] !== -1);
    if (!free.length || ids.length < 2) return [];
    const origin = pad(x[pinned[0] ?? free[0]!]!);
    const positions = free.map((i) => sub(pad(x[i]!), origin));
    const weights = free.flatMap((i) => new Array<number>(d).fill(s.masses[i]!));
    const indices = free.flatMap((i) => Array.from({ length: d }, (_, a) => map[i]! + a));
    const basis: number[][] = [];
    function add(v: number[]) {
      const inner = (a: number[]) => a.reduce((sum, z, j) => sum + weights[j]! * z * v[j]!, 0);
      const initial = inner(v);
      for (const u of basis) {
        const q = inner(u);
        for (let i = 0; i < v.length; i++) v[i]! -= u[i]! * q;
      }
      const size = inner(v);
      if (size > initial * 1e-24) basis.push(scale(v, 1 / Math.sqrt(size)));
    }
    if (!pinned.length) for (const a of axes.slice(0, d)) add(free.flatMap(() => a.slice(0, d)));
    const directions = pinned.slice(1).flatMap((i) => {
      const u = unit(sub(pad(x[i]!), origin));
      return u ? [u] : [];
    });
    const line = directions[0];
    const rotations = !line
      ? axes.slice(d === 2 ? 2 : 0)
      : d === 2 || directions.some((u) => Math.abs(dot(u, line)) < 1 - 1e-12)
        ? []
        : [line];
    for (const axis of rotations) add(positions.flatMap((r) => cross(axis, r).slice(0, d)));
    return [
      (v: number[]) => {
        const deform = indices.map((i) => v[i]!);
        for (const a of basis) {
          const q = a.reduce((sum, z, i) => sum + z * weights[i]! * deform[i]!, 0);
          for (let i = 0; i < a.length; i++) deform[i]! -= a[i]! * q;
        }
        for (const [j, k] of indices.entries()) v[k]! -= amount * deform[j]!;
      },
    ];
  });
  return (v: number[]) => {
    for (const filter of filters) filter(v);
  };
}
