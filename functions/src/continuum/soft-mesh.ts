/** Lattice generators. Particle indices run fastest along the last grid axis. */
import type { NumericInput } from '@danielsimonjr/physjs-core';
import { MAX_BODIES } from '../world/handles';
import { readValue } from '../world/validate';
import { scalar } from './common';

/** Particle positions and connectivity of a soft body. */
export interface SoftMesh {
  /** Particle positions in world coordinates. */
  readonly positions: readonly NumericInput[];
  /** Endpoints of structural springs. Cell edges are included automatically. */
  readonly edges?: readonly NumericInput[];
  /** Additional springs between second neighbours. */
  readonly bendEdges?: readonly NumericInput[];
  /** Triangles in 2D or tetrahedra in 3D. */
  readonly cells?: readonly NumericInput[];
  /** Oriented segments in 2D or triangles in 3D, for bodies without cells. */
  readonly surface?: readonly NumericInput[];
  /** Collision radius in metres. Zero disables particle colliders. */
  readonly particleRadius?: number;
}

function count(n: number, min = 2) {
  if (!Number.isSafeInteger(n) || n < min || n > MAX_BODIES)
    throw new RangeError('invalid lattice size');
  return n;
}

function dimension(p: NumericInput) {
  if (p.length !== 2 && p.length !== 3) throw new RangeError('expected 2D or 3D points');
  return p.length;
}

function point(p: NumericInput, dims: number) {
  return readValue('point', p, { components: dims, rule: 'finite' });
}

/** Generate a rope between two endpoints with the given particle count. */
export function softRope(start: NumericInput, end: NumericInput, particles: number): SoftMesh {
  const dims = dimension(start);
  const a = point(start, dims),
    b = point(end, dims);
  const n = count(particles);
  const length = scalar('rope length', Math.hypot(...a.map((x, i) => b[i]! - x)));
  const edges = Array.from({ length: n - 1 }, (_, i) => [i, i + 1]);
  return {
    positions: Array.from({ length: n }, (_, i) =>
      a.map((x, k) => x + (b[k]! - x) * (i / (n - 1)))
    ),
    edges,
    bendEdges: Array.from({ length: n - 2 }, (_, i) => [i, i + 2]),
    ...(dims === 2 && { surface: edges }),
    particleRadius: length / (2 * (n - 1)),
  };
}

/** Structural warp, weft, both diagonals, plus second-neighbour bending springs. */
export function softCloth(
  origin: NumericInput,
  du: NumericInput,
  dv: NumericInput,
  nu: number,
  nv: number
): SoftMesh {
  const a = point(origin, 3),
    u = point(du, 3),
    v = point(dv, 3);
  count(nu);
  count(nv);
  count(nu * nv);
  const normal = u.map(
    (_, i) => u[(i + 1) % 3]! * v[(i + 2) % 3]! - u[(i + 2) % 3]! * v[(i + 1) % 3]!
  );
  if (!Math.hypot(...normal)) throw new RangeError('cloth axes must be independent');
  const positions: number[][] = [],
    edges: number[][] = [],
    bendEdges: number[][] = [],
    surface: number[][] = [];
  for (let i = 0; i < nu; i++)
    for (let j = 0; j < nv; j++) {
      const k = i * nv + j;
      positions.push(a.map((x, c) => x + i * u[c]! + j * v[c]!));
      if (i + 1 < nu) edges.push([k, k + nv]);
      if (j + 1 < nv) edges.push([k, k + 1]);
      if (i + 1 < nu && j + 1 < nv) {
        edges.push([k, k + nv + 1], [k + nv, k + 1]);
        if ((i + j) % 2) surface.push([k, k + nv, k + 1], [k + nv, k + nv + 1, k + 1]);
        else surface.push([k, k + nv, k + nv + 1], [k, k + nv + 1, k + 1]);
      }
      if (i + 2 < nu) bendEdges.push([k, k + 2 * nv]);
      if (j + 2 < nv) bendEdges.push([k, k + 2]);
    }
  return {
    positions,
    edges,
    bendEdges,
    surface,
    particleRadius: Math.min(Math.hypot(...u), Math.hypot(...v)) / 2,
  };
}

// Alternating the central simplex keeps the diagonals on shared faces conforming.
const triangles = [
  [
    [0, 2, 3],
    [0, 3, 1],
  ],
  [
    [0, 2, 1],
    [2, 3, 1],
  ],
];
const tetrahedra = [
  [
    [0, 5, 6, 3],
    [4, 6, 0, 5],
    [2, 0, 6, 3],
    [1, 5, 0, 3],
    [7, 6, 5, 3],
  ],
  [
    [4, 2, 1, 7],
    [0, 4, 2, 1],
    [6, 2, 4, 7],
    [5, 4, 1, 7],
    [3, 1, 2, 7],
  ],
];

/** Filled rectangle or cuboid. Counts specify particles along each axis. */
export function softGrid(
  center: NumericInput,
  halfExtents: NumericInput,
  counts: NumericInput
): SoftMesh {
  const dims = dimension(center);
  const origin = point(center, dims);
  const half = readValue('half extents', halfExtents, { components: dims, rule: 'positive' });
  const n = point(counts, dims).map((x) => count(x));
  const spacing = half.map((x, i) => (2 * x) / (n[i]! - 1));
  const positions: number[][] = [],
    cells: number[][] = [];
  const nx = n[0]!,
    ny = n[1]!,
    nz = n[2] ?? 1;
  count(nx * ny * nz);
  const offsets =
    dims === 2
      ? [0, 1, ny, ny + 1]
      : [0, 1, nz, nz + 1, ny * nz, ny * nz + 1, (ny + 1) * nz, (ny + 1) * nz + 1];
  for (let x = 0; x < nx; x++)
    for (let y = 0; y < ny; y++)
      for (let z = 0; z < nz; z++) {
        const idx = [x, y, z];
        const base = positions.length;
        positions.push(origin.map((p, k) => p - half[k]! + idx[k]! * spacing[k]!));
        if (x + 1 === nx || y + 1 === ny || (dims === 3 && z + 1 === nz)) continue;
        const pattern = (dims === 2 ? triangles : tetrahedra)[(x + y + z) % 2]!;
        for (const cell of pattern) cells.push(cell.map((i) => base + offsets[i]!));
      }
  return { positions, cells, particleRadius: Math.min(...spacing) / 2 };
}

/** Closed 2D ring. The enclosed area is held by one global constraint. */
export function softDisk(
  center: NumericInput,
  radius: number,
  particles: number
): SoftMesh & { volumeFactor: number } {
  const c = point(center, 2);
  scalar('radius', radius);
  const n = count(particles, 3);
  const angle = (2 * Math.PI) / n;
  const positions = Array.from({ length: n }, (_, i) => [
    c[0]! + radius * Math.cos(angle * i),
    c[1]! + radius * Math.sin(angle * i),
  ]);
  const edges = positions.map((_, i) => [i, (i + 1) % n]);
  const bendEdges =
    n < 4 ? [] : positions.slice(0, n === 4 ? 2 : n).map((_, i) => [i, (i + 2) % n]);
  return {
    positions,
    edges,
    bendEdges,
    surface: edges,
    volumeFactor: 1,
    particleRadius: radius * Math.sin(angle / 2),
  };
}
