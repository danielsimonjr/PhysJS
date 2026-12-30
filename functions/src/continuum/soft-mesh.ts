/** Lattice generators. Particle indices run fastest along the last grid axis. */
import type { NumericInput } from '@danielsimonjr/physjs-core';
import { MAX_BODIES } from '../world/handles';
import { readValue } from '../world/validate';
import { cross, length, sub, add, unit } from '../collision/vector';
import { softPair } from './soft-volume';
import { fields, scalar } from './common';

/** Coefficients for a single yarn direction, in Hz and dimensionless units. */
export interface SoftSpring {
  readonly hertz: number;
  readonly dampingRatio: number;
}

/** Apply coefficients to a spring by its zero-based index after deduplication. */
export interface SoftEdgeOverride {
  readonly edge: number;
  readonly hertz?: number;
  readonly dampingRatio?: number;
  readonly tearResistance?: number;
}

/** Particle positions and connectivity of a soft body. */
export interface SoftMesh {
  /** Particle positions in world coordinates. */
  readonly positions: readonly NumericInput[];
  /** Endpoints of structural springs. Cell edges are included automatically. */
  readonly edges?: readonly NumericInput[];
  /** Individual spring coefficients and strength multipliers. */
  readonly edgeOverrides?: readonly SoftEdgeOverride[];
  /** Additional springs between second neighbours. */
  readonly bendEdges?: readonly NumericInput[];
  /** Shared edge, then the opposite particle of each incident triangle. */
  readonly dihedrals?: readonly NumericInput[];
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

/** Give warp (du), weft (dv) and both diagonal directions distinct
 * spring coefficients. The material still controls the bending links. */
export function softClothAnisotropic(
  origin: NumericInput,
  du: NumericInput,
  dv: NumericInput,
  nu: number,
  nv: number,
  warp: SoftSpring,
  weft: SoftSpring,
  shear: SoftSpring
): SoftMesh {
  for (const direction of [warp, weft, shear]) {
    fields('cloth spring', direction, ['hertz', 'dampingRatio']);
    scalar('hertz', direction.hertz, 'nonNegative');
    scalar('dampingRatio', direction.dampingRatio, 'nonNegative');
  }
  const mesh = softCloth(origin, du, dv, nu, nv);
  const edgeOverrides = mesh.edges!.map((pair, edge) => {
    const a = pair[0]!,
      b = pair[1]!;
    const spring =
      a % nv === b % nv ? warp : Math.floor(a / nv) === Math.floor(b / nv) ? weft : shear;
    return { edge, hertz: spring.hertz, dampingRatio: spring.dampingRatio };
  });
  return { ...mesh, edgeOverrides };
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

/** Open cloth tube, indexed ring first, then angle. The supplied axis
 * is the displacement from the centre of the first ring to the last. */
export function softClothTube(
  origin: NumericInput,
  axis: NumericInput,
  radiusStart: number,
  radiusEnd: number,
  numAround: number,
  numAlong: number
): SoftMesh {
  const a = point(origin, 3),
    d = point(axis, 3);
  const l = scalar('axis length', Math.hypot(...d));
  const r = scalar('start radius', radiusStart),
    s = scalar('end radius', radiusEnd);
  const n = count(numAround, 3),
    m = count(numAlong);
  count(n * m);
  const [x, y, z] = d.map((t) => t / l) as [number, number, number];
  // Stable right-handed orthonormal frame, including either pole.
  const sign = z < 0 ? -1 : 1,
    b = -1 / (sign + z);
  const u = [1 + sign * x * x * b, sign * x * y * b, -sign * x],
    v = [x * y * b, sign + y * y * b, -y];
  const positions: number[][] = [],
    edges: number[][] = [],
    bendEdges: number[][] = [],
    surface: number[][] = [];
  for (let i = 0; i < m; i++) {
    const t = i / (m - 1),
      radius = r * (1 - t) + s * t;
    for (let j = 0; j < n; j++) {
      const angle = (2 * Math.PI * j) / n,
        c = radius * Math.cos(angle),
        q = radius * Math.sin(angle);
      positions.push(a.map((p, k) => p + d[k]! * t + c * u[k]! + q * v[k]!));
      const k = i * n + j,
        next = i * n + ((j + 1) % n);
      edges.push([k, next]);
      if (i + 1 < m) {
        edges.push([k, k + n], [k, next + n], [next, k + n]);
        if ((i + j) % 2) surface.push([k, k + n, next], [k + n, next + n, next]);
        else surface.push([k, k + n, next + n], [k, next + n, next]);
      }
      // In a 3-ring a second neighbour is already a first neighbour.
      // In a 4-ring each opposite pair occurs twice.
      if (n > 4 || (n === 4 && j < 2)) bendEdges.push([k, i * n + ((j + 2) % n)]);
      if (i + 2 < m) bendEdges.push([k, k + 2 * n]);
    }
  }
  return {
    positions,
    edges,
    bendEdges,
    surface,
    particleRadius: Math.min(l / (2 * (m - 1)), (Math.PI * Math.min(r, s)) / n),
  };
}

/** Build structural edges and bending hinges of a triangular surface.
 * Boundary edges get a spring only. More than two incident triangles
 * make the choice of a bending pair ambiguous. */
export function softTriMesh(
  vertices: readonly NumericInput[],
  triangles: readonly NumericInput[]
): SoftMesh & { shapeMatching: SoftSpring } {
  count(vertices.length, 3);
  if (!triangles.length) throw new RangeError('expected a nonempty soft surface');
  const positions = vertices.map((p) => point(p, 3));
  const surface: number[][] = [],
    edges: number[][] = [],
    dihedrals: number[][] = [];
  const adjacent = new Map<string, number[]>();
  const seen = new Set<string>();
  let perimeter = 0;
  for (const t of triangles) {
    const ids = readValue('triangle', t, { components: 3, rule: 'finite' });
    if (
      ids.some((i) => !Number.isInteger(i) || i < 0 || i >= positions.length) ||
      new Set(ids).size !== 3
    )
      throw new RangeError('invalid triangle indices');
    const key = ids
      .slice()
      .sort((i, j) => i - j)
      .join(',');
    if (seen.has(key)) throw new RangeError('duplicate triangle');
    seen.add(key);
    const [a, b, c] = ids.map((i) => positions[i]!) as [number[], number[], number[]];
    scalar('triangle area', length(cross(sub(b, a), sub(c, a))));
    surface.push(ids);
    for (let j = 0; j < 3; j++) {
      const i = ids[j]!,
        k = ids[(j + 1) % 3]!,
        other = ids[(j + 2) % 3]!;
      const key = softPair(i, k),
        hinge = adjacent.get(key);
      if (!hinge) {
        const pair = [Math.min(i, k), Math.max(i, k)];
        edges.push(pair);
        adjacent.set(key, [...pair, other]);
        perimeter += length(sub(positions[i]!, positions[k]!));
      } else if (hinge.length === 3) hinge.push(other);
      else throw new RangeError('nonmanifold soft surface');
    }
  }
  for (const h of adjacent.values()) if (h.length === 4) dihedrals.push(h);
  return {
    positions,
    edges,
    dihedrals,
    surface,
    shapeMatching: { hertz: 10, dampingRatio: 1 },
    particleRadius: perimeter / (2 * edges.length),
  };
}

/** Closed, volume-preserving icosphere. Each level quarters every face,
 * sharing projected midpoints across adjacent triangles. */
export function softSphere(
  center: NumericInput,
  radius: number,
  subdivisions: number
): SoftMesh & { volumeFactor: number } {
  const p = point(center, 3),
    r = scalar('radius', radius);
  count(subdivisions, 0);
  count(10 * 4 ** subdivisions + 2);
  const g = (1 + Math.sqrt(5)) / 2;
  const directions = [
    [-1, g, 0],
    [1, g, 0],
    [-1, -g, 0],
    [1, -g, 0],
    [0, -1, g],
    [0, 1, g],
    [0, -1, -g],
    [0, 1, -g],
    [g, 0, -1],
    [g, 0, 1],
    [-g, 0, -1],
    [-g, 0, 1],
  ].map((v) => unit(v)!);
  let faces: [number, number, number][] = [
    [0, 11, 5],
    [0, 5, 1],
    [0, 1, 7],
    [0, 7, 10],
    [0, 10, 11],
    [1, 5, 9],
    [5, 11, 4],
    [11, 10, 2],
    [10, 7, 6],
    [7, 1, 8],
    [3, 9, 4],
    [3, 4, 2],
    [3, 2, 6],
    [3, 6, 8],
    [3, 8, 9],
    [4, 9, 5],
    [2, 4, 11],
    [6, 2, 10],
    [8, 6, 7],
    [9, 8, 1],
  ];
  for (let level = 0; level < subdivisions; level++) {
    const cache = new Map<string, number>();
    const middle = (i: number, j: number) => {
      const key = softPair(i, j);
      let index = cache.get(key);
      if (index === undefined) {
        index = directions.length;
        directions.push(unit(add(directions[i]!, directions[j]!))!);
        cache.set(key, index);
      }
      return index;
    };
    const next: typeof faces = [];
    for (const [a, b, c] of faces) {
      const i = middle(a, b),
        j = middle(b, c),
        k = middle(c, a);
      next.push([a, i, k], [b, j, i], [c, k, j], [i, j, k]);
    }
    faces = next;
  }
  const positions = directions.map((v) => v.map((x, i) => p[i]! + x * r));
  const { shapeMatching: _, ...mesh } = softTriMesh(positions, faces);
  return { ...mesh, volumeFactor: 1 };
}
