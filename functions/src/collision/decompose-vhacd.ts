/**
 * Volumetric Hierarchical Approximate Convex Decomposition (V-HACD) over a
 * voxelized triangle mesh, producing fitted 3D convex hulls with concavity
 * control, greedy hull merging, and optional vertex-count capping.
 *
 * Follows the Mamou V-HACD volumetric binary-plane splitting objective used by
 * Rapier's `VHACD` (Apache-2.0, dimforge/rapier / Khaled Mamou V-HACD),
 * implemented natively on top of MathTS `convexHull3D`.
 */
import { convexHull3D } from '@danielsimonjr/mathts-functions';
import { EPS } from './decompose-planar';
import { closedMesh, convexCorners, sampleMesh } from './decompose-volume';

type Point = number[];
type ClosedMesh = Pick<ReturnType<typeof closedMesh>, 'faces' | 'stars' | 'measure'>;

/** Largest dense voxel grid (64 x 64 x 64). Split scoring visits every voxel
 * once per candidate plane, so the grid size bounds both time and memory. */
const MAX_CELLS = 1 << 18;

/** Largest volume between a convex mesh and its hull, relative to the hull. It covers the
 * rounding of single-precision vertices, which makes flat faces slightly concave. */
const CONVEX_TOLERANCE = 1e-6;

/** Voxel fill strategy for V-HACD decomposition. `'flood'` fills every enclosed
 * cavity, `'raycast'` keeps the cavities of a closed mesh, and `'surface'` keeps
 * only the voxels that the triangles touch. */
export type VhacdFillMode = 'flood' | 'surface' | 'raycast';

/** Tuning controls matching Rapier's `VHACDParameters`. */
export interface VhacdOptions {
  /** Voxel grid samples across the longest axis (1..512, at most 262144 cells in total). Default 16. */
  readonly resolution: number;
  /** Maximum allowed normalized concavity in [0, 1]. Default 0.01. */
  readonly concavity: number;
  /** Bias toward balanced-volume splits in [0, 1]. Default 0.05. */
  readonly alpha: number;
  /** Bias toward symmetric mid-span splits in [0, 1]. Default 0.05. */
  readonly beta: number;
  /** Granularity step for candidate clipping planes (1..16). Default 4. */
  readonly planeDownsampling: number;
  /** Boundary-voxel subsampling factor during split scoring (1..16). Default 4. */
  readonly convexHullDownsampling: number;
  /** Maximum number of output convex hulls (>= 1). Splitting stops at this budget. */
  readonly maxConvexHulls: number;
  /** Optional vertex budget per output convex hull (>= 4). The reduced hull loses volume. */
  readonly maxVerticesPerHull?: number;
  /** Interior filling strategy: `'flood'` (default, fills cavities), `'surface'` (open soups), or `'raycast'` (keeps cavities). */
  readonly fillMode: VhacdFillMode;
}

const triple = (a: Point, b: Point, c: Point) =>
  a[0]! * (b[1]! * c[2]! - b[2]! * c[1]!) +
  a[1]! * (b[2]! * c[0]! - b[0]! * c[2]!) +
  a[2]! * (b[0]! * c[1]! - b[1]! * c[0]!);

/** Exact SAT triangle-vs-AABB overlap test (Akenine-Möller, 13 separating axes). */
function triangleIntersectsBox(
  p0: Point,
  p1: Point,
  p2: Point,
  cx: number,
  cy: number,
  cz: number,
  hx: number,
  hy: number,
  hz: number
): boolean {
  const v0x = p0[0]! - cx,
    v0y = p0[1]! - cy,
    v0z = p0[2]! - cz;
  const v1x = p1[0]! - cx,
    v1y = p1[1]! - cy,
    v1z = p1[2]! - cz;
  const v2x = p2[0]! - cx,
    v2y = p2[1]! - cy,
    v2z = p2[2]! - cz;

  // 3 box axes
  if (Math.min(v0x, v1x, v2x) > hx || Math.max(v0x, v1x, v2x) < -hx) return false;
  if (Math.min(v0y, v1y, v2y) > hy || Math.max(v0y, v1y, v2y) < -hy) return false;
  if (Math.min(v0z, v1z, v2z) > hz || Math.max(v0z, v1z, v2z) < -hz) return false;

  const e0x = v1x - v0x,
    e0y = v1y - v0y,
    e0z = v1z - v0z;
  const e1x = v2x - v1x,
    e1y = v2y - v1y,
    e1z = v2z - v1z;
  const e2x = v0x - v2x,
    e2y = v0y - v2y,
    e2z = v0z - v2z;

  // Triangle plane normal
  const nx = e0y * e1z - e0z * e1y;
  const ny = e0z * e1x - e0x * e1z;
  const nz = e0x * e1y - e0y * e1x;
  const rN = hx * Math.abs(nx) + hy * Math.abs(ny) + hz * Math.abs(nz);
  const dN = nx * v0x + ny * v0y + nz * v0z;
  if (Math.abs(dN) > rN) return false;

  // 9 edge x box-axis cross products
  const edges: readonly [number, number, number][] = [
    [e0x, e0y, e0z],
    [e1x, e1y, e1z],
    [e2x, e2y, e2z],
  ];
  for (const [ex, ey, ez] of edges) {
    // Axis = (1,0,0) x e = (0, -ez, ey)
    {
      const pA = -ez * v0y + ey * v0z;
      const pB = -ez * v1y + ey * v1z;
      const pC = -ez * v2y + ey * v2z;
      const rad = hy * Math.abs(ez) + hz * Math.abs(ey);
      if (Math.min(pA, pB, pC) > rad || Math.max(pA, pB, pC) < -rad) return false;
    }
    // Axis = (0,1,0) x e = (ez, 0, -ex)
    {
      const pA = ez * v0x - ex * v0z;
      const pB = ez * v1x - ex * v1z;
      const pC = ez * v2x - ex * v2z;
      const rad = hx * Math.abs(ez) + hz * Math.abs(ex);
      if (Math.min(pA, pB, pC) > rad || Math.max(pA, pB, pC) < -rad) return false;
    }
    // Axis = (0,0,1) x e = (-ey, ex, 0)
    {
      const pA = -ey * v0x + ex * v0y;
      const pB = -ey * v1x + ex * v1y;
      const pC = -ey * v2x + ex * v2y;
      const rad = hx * Math.abs(ey) + hy * Math.abs(ex);
      if (Math.min(pA, pB, pC) > rad || Math.max(pA, pB, pC) < -rad) return false;
    }
  }
  return true;
}

function rasterizeSurface(
  points: Point[],
  indices: number[],
  counts: readonly [number, number, number],
  widths: readonly [number, number, number]
): Uint8Array {
  const [nx, ny, nz] = counts;
  const [dx, dy, dz] = widths;
  const grid = new Uint8Array(nx * ny * nz);
  const pad = 1e-9;
  const hx = dx * 0.5 + pad,
    hy = dy * 0.5 + pad,
    hz = dz * 0.5 + pad;
  for (let t = 0; t < indices.length; t += 3) {
    const p0 = points[indices[t]!]!,
      p1 = points[indices[t + 1]!]!,
      p2 = points[indices[t + 2]!]!;
    const minI = Math.max(0, Math.floor((Math.min(p0[0]!, p1[0]!, p2[0]!) - pad) / dx));
    const maxI = Math.min(nx - 1, Math.floor((Math.max(p0[0]!, p1[0]!, p2[0]!) + pad) / dx));
    const minJ = Math.max(0, Math.floor((Math.min(p0[1]!, p1[1]!, p2[1]!) - pad) / dy));
    const maxJ = Math.min(ny - 1, Math.floor((Math.max(p0[1]!, p1[1]!, p2[1]!) + pad) / dy));
    const minK = Math.max(0, Math.floor((Math.min(p0[2]!, p1[2]!, p2[2]!) - pad) / dz));
    const maxK = Math.min(nz - 1, Math.floor((Math.max(p0[2]!, p1[2]!, p2[2]!) + pad) / dz));
    for (let k = minK; k <= maxK; k++) {
      const cz = (k + 0.5) * dz;
      const kOff = k * ny;
      for (let j = minJ; j <= maxJ; j++) {
        const cy = (j + 0.5) * dy;
        const rowOff = (kOff + j) * nx;
        for (let i = minI; i <= maxI; i++) {
          if (grid[rowOff + i]) continue;
          if (triangleIntersectsBox(p0, p1, p2, (i + 0.5) * dx, cy, cz, hx, hy, hz)) {
            grid[rowOff + i] = 1;
          }
        }
      }
    }
  }
  return grid;
}

function floodFillExterior(
  surface: Uint8Array,
  counts: readonly [number, number, number]
): Uint8Array {
  const [nx, ny, nz] = counts;
  const px = nx + 2,
    py = ny + 2,
    pz = nz + 2;
  const padded = new Uint8Array(px * py * pz);
  for (let k = 0; k < nz; k++) {
    for (let j = 0; j < ny; j++) {
      const srcOff = (k * ny + j) * nx;
      const dstOff = ((k + 1) * py + (j + 1)) * px + 1;
      for (let i = 0; i < nx; i++) padded[dstOff + i] = surface[srcOff + i]!;
    }
  }
  const queue = new Int32Array(px * py * pz);
  let head = 0,
    tail = 0;
  padded[0] = 2;
  queue[tail++] = 0;
  const strideY = px,
    strideZ = px * py;
  while (head < tail) {
    const idx = queue[head++]!;
    const i = idx % px;
    const rem = (idx - i) / px;
    const j = rem % py;
    const k = (rem - j) / py;
    if (i > 0 && padded[idx - 1] === 0) {
      padded[idx - 1] = 2;
      queue[tail++] = idx - 1;
    }
    if (i + 1 < px && padded[idx + 1] === 0) {
      padded[idx + 1] = 2;
      queue[tail++] = idx + 1;
    }
    if (j > 0 && padded[idx - strideY] === 0) {
      padded[idx - strideY] = 2;
      queue[tail++] = idx - strideY;
    }
    if (j + 1 < py && padded[idx + strideY] === 0) {
      padded[idx + strideY] = 2;
      queue[tail++] = idx + strideY;
    }
    if (k > 0 && padded[idx - strideZ] === 0) {
      padded[idx - strideZ] = 2;
      queue[tail++] = idx - strideZ;
    }
    if (k + 1 < pz && padded[idx + strideZ] === 0) {
      padded[idx + strideZ] = 2;
      queue[tail++] = idx + strideZ;
    }
  }
  const filled = new Uint8Array(nx * ny * nz);
  for (let k = 0; k < nz; k++) {
    for (let j = 0; j < ny; j++) {
      const dstOff = (k * ny + j) * nx;
      const srcOff = ((k + 1) * py + (j + 1)) * px + 1;
      for (let i = 0; i < nx; i++) {
        if (padded[srcOff + i] !== 2) filled[dstOff + i] = 1;
      }
    }
  }
  return filled;
}

/** Run a check that rejects unsuitable meshes with a `RangeError`. Other errors propagate. */
function ifValid<T>(run: () => T): T | undefined {
  try {
    return run();
  } catch (error) {
    if (error instanceof RangeError) return undefined;
    throw error;
  }
}

function voxelize(
  points: Point[],
  indices: number[],
  mesh: ClosedMesh | undefined,
  max: Point,
  resolution: number,
  fillMode: VhacdFillMode
) {
  const counts = max.map((x) => Math.max(1, Math.ceil(x * resolution - EPS))) as [
    number,
    number,
    number,
  ];
  const widths = max.map((x, k) => x / counts[k]!) as [number, number, number];
  const [nx, ny, nz] = counts;
  const cells = nx * ny * nz;
  if (cells > MAX_CELLS)
    throw new RangeError(
      `resolution needs ${cells} voxel cells, more than the V-HACD limit of ${MAX_CELLS}`
    );
  let grid: Uint8Array;
  const fillFromBlocks = (blocks: readonly { min: Point; max: Point }[]) => {
    const out = new Uint8Array(nx * ny * nz);
    for (const b of blocks) {
      for (let k = b.min[2]!; k < b.max[2]!; k++) {
        for (let j = b.min[1]!; j < b.max[1]!; j++) {
          const row = (k * ny + j) * nx;
          for (let i = b.min[0]!; i < b.max[0]!; i++) out[row + i] = 1;
        }
      }
    }
    return out;
  };
  const sample = (closed: ClosedMesh) =>
    fillFromBlocks(sampleMesh(closed, max, resolution, cells).blocks);
  if (fillMode === 'raycast') {
    grid = sample(mesh!);
  } else if (fillMode === 'surface') {
    grid = rasterizeSurface(points, indices, counts, widths);
  } else {
    // 'flood': prefer centre-sampled occupancy on a closed mesh because it does not
    // dilate the boundary. The caller removed its cavities. For any other mesh, use
    // conservative rasterization and fill all cells that the exterior cannot reach.
    grid =
      (mesh && ifValid(() => sample(mesh))) ??
      floodFillExterior(rasterizeSurface(points, indices, counts, widths), counts);
  }
  const voxels: number[] = [];
  for (let k = 0; k < nz; k++) {
    for (let j = 0; j < ny; j++) {
      const row = (k * ny + j) * nx;
      for (let i = 0; i < nx; i++) {
        if (grid[row + i]) voxels.push(row + i);
      }
    }
  }
  if (!voxels.length) throw new RangeError('no occupied voxels, increase resolution');
  return { voxels: Int32Array.from(voxels), counts, widths };
}

function hullFromPoints(pts: Point[]): { vertices: Point[]; volume: number } {
  const faces = convexHull3D(pts);
  const star = new Map<number, Point[]>();
  let signed6 = 0;
  const origin = pts[faces[0]![0]!]!;
  const rel = (idx: number) => {
    const p = pts[idx]!;
    return [p[0]! - origin[0]!, p[1]! - origin[1]!, p[2]! - origin[2]!];
  };
  for (const [a, b, c] of faces) {
    const pa = pts[a!]!,
      pb = pts[b!]!,
      pc = pts[c!]!;
    signed6 += triple(rel(a!), rel(b!), rel(c!));
    const ux = pb[0]! - pa[0]!,
      uy = pb[1]! - pa[1]!,
      uz = pb[2]! - pa[2]!;
    const vx = pc[0]! - pa[0]!,
      vy = pc[1]! - pa[1]!,
      vz = pc[2]! - pa[2]!;
    const nx = uy * vz - uz * vy,
      ny = uz * vx - ux * vz,
      nz = ux * vy - uy * vx;
    const len = Math.hypot(nx, ny, nz);
    if (!(len > 1e-12)) continue;
    const n: Point = [nx / len, ny / len, nz / len];
    for (const idx of [a!, b!, c!]) {
      let list = star.get(idx);
      if (!list) {
        list = [];
        star.set(idx, list);
      }
      list.push(n);
    }
  }
  // Keep only true extreme vertices whose incident hull face normals span 3D
  // (removes any coplanar vertices retained on flat faces by Quickhull).
  const vertices: Point[] = [];
  for (const [idx, normals] of star) {
    // Compare with the least parallel normal. Rounding tilts the slivers of a flat face, so the
    // first normal that differs can hide a corner.
    const n0 = normals[0]!;
    let n1: Point | undefined;
    let widest = 1e-5;
    for (const n of normals) {
      const sine = Math.hypot(
        n0[1]! * n[2]! - n0[2]! * n[1]!,
        n0[2]! * n[0]! - n0[0]! * n[2]!,
        n0[0]! * n[1]! - n0[1]! * n[0]!
      );
      if (sine > widest) {
        widest = sine;
        n1 = n;
      }
    }
    const second = n1;
    if (second && normals.some((n) => Math.abs(triple(n0, second, n)) > 1e-5))
      vertices.push(pts[idx]!);
  }
  // Fallback to all referenced vertices if numerical tolerance dropped below 4.
  if (vertices.length < 4) {
    vertices.length = 0;
    for (const idx of star.keys()) vertices.push(pts[idx]!);
  }
  return { vertices, volume: Math.abs(signed6) / 6 };
}

function reduceHullVertices(vertices: Point[], limit: number): Point[] {
  if (vertices.length <= limit) return vertices;
  const picked: number[] = [];
  const chosen = new Uint8Array(vertices.length);
  const take = (idx: number) => {
    if (!chosen[idx]) {
      chosen[idx] = 1;
      picked.push(idx);
    }
  };
  // Seed with an extremal tetrahedron so volume stays strictly positive for any limit >= 4.
  let minX = 0,
    maxX = 0;
  for (let i = 1; i < vertices.length; i++) {
    if (vertices[i]![0]! < vertices[minX]![0]!) minX = i;
    if (vertices[i]![0]! > vertices[maxX]![0]!) maxX = i;
  }
  take(minX);
  take(maxX);
  // Pick farthest from line (minX, maxX)
  const p0 = vertices[minX]!,
    p1 = vertices[maxX]!;
  const ux = p1[0]! - p0[0]!,
    uy = p1[1]! - p0[1]!,
    uz = p1[2]! - p0[2]!;
  let bestLine = -1,
    bestLineD = -1;
  for (let i = 0; i < vertices.length; i++) {
    if (chosen[i]) continue;
    const vx = vertices[i]![0]! - p0[0]!,
      vy = vertices[i]![1]! - p0[1]!,
      vz = vertices[i]![2]! - p0[2]!;
    const cx = uy * vz - uz * vy,
      cy = uz * vx - ux * vz,
      cz = ux * vy - uy * vx;
    const d2 = cx * cx + cy * cy + cz * cz;
    if (d2 > bestLineD) {
      bestLineD = d2;
      bestLine = i;
    }
  }
  if (bestLine >= 0) take(bestLine);
  // Pick farthest from plane (p0, p1, p2)
  if (picked.length === 3) {
    const p2 = vertices[picked[2]!]!;
    const wx = p2[0]! - p0[0]!,
      wy = p2[1]! - p0[1]!,
      wz = p2[2]! - p0[2]!;
    const nx = uy * wz - uz * wy,
      ny = uz * wx - ux * wz,
      nz = ux * wy - uy * wx;
    let bestPlane = -1,
      bestPlaneD = -1;
    for (let i = 0; i < vertices.length; i++) {
      if (chosen[i]) continue;
      const d = Math.abs(
        nx * (vertices[i]![0]! - p0[0]!) +
          ny * (vertices[i]![1]! - p0[1]!) +
          nz * (vertices[i]![2]! - p0[2]!)
      );
      if (d > bestPlaneD) {
        bestPlaneD = d;
        bestPlane = i;
      }
    }
    if (bestPlane >= 0) take(bestPlane);
  }
  // Farthest-point sampling for the remaining vertex budget.
  while (picked.length < limit) {
    let best = -1,
      bestD2 = -1;
    for (let i = 0; i < vertices.length; i++) {
      if (chosen[i]) continue;
      const q = vertices[i]!;
      let minD2 = Infinity;
      for (const j of picked) {
        const p = vertices[j]!;
        const dx = q[0]! - p[0]!,
          dy = q[1]! - p[1]!,
          dz = q[2]! - p[2]!;
        const d2 = dx * dx + dy * dy + dz * dz;
        if (d2 < minD2) minD2 = d2;
      }
      if (minD2 > bestD2) {
        bestD2 = minD2;
        best = i;
      }
    }
    if (best < 0) break;
    take(best);
  }
  return hullFromPoints(picked.map((i) => vertices[i]!)).vertices;
}

/** A face plane that clearly cuts the mesh rules out convexity without the cost of a hull.
 * Rounding tilts a face in inverse proportion to its height, so slivers get more tolerance. */
function clearlyConcave({ faces, stars }: ClosedMesh) {
  const vertices = [...stars.keys()];
  return faces.some(({ p, n, h }) => {
    const [a, b, c] = p as [Point, Point, Point];
    const edge = (u: Point, v: Point) => [v[0]! - u[0]!, v[1]! - u[1]!, v[2]! - u[2]!];
    const ab = edge(a, b),
      ac = edge(a, c);
    const longest = Math.max(Math.hypot(...ab), Math.hypot(...ac), Math.hypot(...edge(b, c)));
    const tolerance = (CONVEX_TOLERANCE * longest) / Math.abs(triple(ab, ac, n));
    const side = (q: Point) => q[0]! * n[0]! + q[1]! * n[1]! + q[2]! * n[2]! - h;
    return vertices.some((q) => side(q) > tolerance) && vertices.some((q) => side(q) < -tolerance);
  });
}

interface VhacdPart {
  voxels: Int32Array;
  min: [number, number, number];
  max: [number, number, number];
  voxelVolume: number;
  hullVertices: Point[];
  hullVolume: number;
  concavity: number;
  depth: number;
  done: boolean;
}

/** Run V-HACD volumetric convex hull decomposition in normalized `[0, max]` space. */
export function vhacdMesh(
  points: Point[],
  indices: number[],
  max: Point,
  options: VhacdOptions
): { parts: Point[][]; measure: number } {
  const { fillMode, maxVerticesPerHull } = options;
  const capped = (hull: Point[]) =>
    maxVerticesPerHull === undefined ? hull : reduceHullVertices(hull, maxVerticesPerHull);
  let mesh: ClosedMesh | undefined;
  if (fillMode === 'raycast') mesh = closedMesh(points, indices);
  else if (fillMode === 'flood') {
    const closed = ifValid(() => closedMesh(points, indices));
    if (closed) {
      const faces = new Set(closed.outer.faces);
      const stars = new Map([...closed.stars].filter(([, star]) => faces.has(star[0]!)));
      mesh = { ...closed.outer, stars };
    }
  }
  // Voxel stair-steps on oblique faces read as concavity, so a convex solid must not reach them.
  if (mesh) {
    const corners = convexCorners(mesh);
    if (corners) return { parts: [capped(corners)], measure: mesh.measure };
    // The hull library can return an open hull for nearly coplanar points. Its volume is then
    // wrong, so compare both ways and let the voxel path handle that mesh.
    if (!clearlyConcave(mesh)) {
      const hull = hullFromPoints([...mesh.stars.keys()]);
      if (Math.abs(hull.volume - mesh.measure) <= CONVEX_TOLERANCE * hull.volume)
        return { parts: [capped(hull.vertices)], measure: mesh.measure };
    }
  }
  const {
    voxels: allVoxels,
    counts,
    widths,
  } = voxelize(points, indices, mesh, max, options.resolution, fillMode);
  const [nx, ny, nz] = counts;
  const [dx, dy, dz] = widths;
  const cellVolume = dx * dy * dz;
  const totalCells = nx * ny * nz;
  const cxStride = nx + 1,
    cyStride = ny + 1;
  const stamp = new Uint32Array(totalCells);
  const cornerStamp = new Uint32Array((nx + 1) * (ny + 1) * (nz + 1));
  let tag = 0;
  let cTag = 0;

  const decode = (idx: number): [number, number, number] => {
    const i = idx % nx;
    const rem = (idx - i) / nx;
    const j = rem % ny;
    const k = (rem - j) / ny;
    return [i, j, k];
  };

  const boundsOf = (
    list: Int32Array
  ): { min: [number, number, number]; max: [number, number, number] } => {
    let minX = nx,
      minY = ny,
      minZ = nz;
    let maxX = -1,
      maxY = -1,
      maxZ = -1;
    for (let m = 0; m < list.length; m++) {
      const [i, j, k] = decode(list[m]!);
      if (i < minX) minX = i;
      if (i > maxX) maxX = i;
      if (j < minY) minY = j;
      if (j > maxY) maxY = j;
      if (k < minZ) minZ = k;
      if (k > maxZ) maxZ = k;
    }
    return { min: [minX, minY, minZ], max: [maxX, maxY, maxZ] };
  };

  const hullOfVoxels = (list: Int32Array, downsample: number) => {
    const myTag = ++tag;
    for (let m = 0; m < list.length; m++) stamp[list[m]!] = myTag;
    // Exact voxel-hull theorem: a grid corner (ci, cj, ck) can only be an extreme
    // vertex of conv(voxels) if exactly ONE of its 8 incident octant voxels is occupied
    // (any corner shared by >= 2 occupied voxels lies on a segment/face/interior of the union).
    const myCTag = ++cTag;
    const cornerPts: Point[] = [];
    const strideY = nx,
      strideZ = nx * ny;
    const isOccupied = (vi: number, vj: number, vk: number) =>
      vi >= 0 &&
      vi < nx &&
      vj >= 0 &&
      vj < ny &&
      vk >= 0 &&
      vk < nz &&
      stamp[(vk * ny + vj) * nx + vi] === myTag;

    for (let m = 0; m < list.length; m++) {
      const idx = list[m]!;
      const [i, j, k] = decode(idx);
      const interior =
        i > 0 &&
        i + 1 < nx &&
        j > 0 &&
        j + 1 < ny &&
        k > 0 &&
        k + 1 < nz &&
        stamp[idx - 1] === myTag &&
        stamp[idx + 1] === myTag &&
        stamp[idx - strideY] === myTag &&
        stamp[idx + strideY] === myTag &&
        stamp[idx - strideZ] === myTag &&
        stamp[idx + strideZ] === myTag;
      if (interior) continue;
      for (let dk = 0; dk <= 1; dk++) {
        const ck = k + dk;
        const kOff = ck * cyStride;
        for (let dj = 0; dj <= 1; dj++) {
          const cj = j + dj;
          const row = (kOff + cj) * cxStride;
          for (let di = 0; di <= 1; di++) {
            const ci = i + di;
            const cIdx = row + ci;
            if (cornerStamp[cIdx] === myCTag) continue;
            cornerStamp[cIdx] = myCTag;
            // Count how many of the 8 voxels around (ci, cj, ck) are occupied.
            let occ = 0;
            for (let oz = -1; oz <= 0; oz++)
              for (let oy = -1; oy <= 0; oy++)
                for (let ox = -1; ox <= 0; ox++) if (isOccupied(ci + ox, cj + oy, ck + oz)) occ++;
            if (occ === 1) cornerPts.push([ci * dx, cj * dy, ck * dz]);
          }
        }
      }
    }
    if (downsample > 1 && cornerPts.length > 64) {
      // Keep extremal points along +/-X, +/-Y, +/-Z plus strided corners.
      const keep = new Set<number>();
      let iMinX = 0,
        iMaxX = 0,
        iMinY = 0,
        iMaxY = 0,
        iMinZ = 0,
        iMaxZ = 0;
      for (let m = 0; m < cornerPts.length; m++) {
        const p = cornerPts[m]!;
        if (p[0]! < cornerPts[iMinX]![0]!) iMinX = m;
        if (p[0]! > cornerPts[iMaxX]![0]!) iMaxX = m;
        if (p[1]! < cornerPts[iMinY]![1]!) iMinY = m;
        if (p[1]! > cornerPts[iMaxY]![1]!) iMaxY = m;
        if (p[2]! < cornerPts[iMinZ]![2]!) iMinZ = m;
        if (p[2]! > cornerPts[iMaxZ]![2]!) iMaxZ = m;
        if (m % downsample === 0) keep.add(m);
      }
      for (const e of [iMinX, iMaxX, iMinY, iMaxY, iMinZ, iMaxZ]) keep.add(e);
      return hullFromPoints([...keep].map((m) => cornerPts[m]!));
    }
    return hullFromPoints(cornerPts);
  };

  /** Separate a voxel list at an integer plane without allocating per voxel. */
  const cutVoxels = (list: Int32Array, axis: number, cut: number) => {
    const stride = axis === 0 ? 1 : axis === 1 ? nx : nx * ny;
    const count = counts[axis]!;
    const left = new Int32Array(list.length),
      right = new Int32Array(list.length);
    let l = 0,
      r = 0;
    for (let m = 0; m < list.length; m++) {
      const idx = list[m]!;
      if (Math.floor(idx / stride) % count < cut) left[l++] = idx;
      else right[r++] = idx;
    }
    return [left.slice(0, l), right.slice(0, r)] as const;
  };

  const splitConnected = (list: Int32Array): Int32Array[] => {
    const myTag = ++tag;
    for (let m = 0; m < list.length; m++) stamp[list[m]!] = myTag;
    const seenTag = ++tag;
    const components: Int32Array[] = [];
    const queue = new Int32Array(list.length);
    const strideY = nx,
      strideZ = nx * ny;
    for (let m = 0; m < list.length; m++) {
      const seed = list[m]!;
      if (stamp[seed] !== myTag) continue;
      let head = 0,
        tail = 0;
      stamp[seed] = seenTag;
      queue[tail++] = seed;
      while (head < tail) {
        const idx = queue[head++]!;
        const [i, j, k] = decode(idx);
        if (i > 0 && stamp[idx - 1] === myTag) {
          stamp[idx - 1] = seenTag;
          queue[tail++] = idx - 1;
        }
        if (i + 1 < nx && stamp[idx + 1] === myTag) {
          stamp[idx + 1] = seenTag;
          queue[tail++] = idx + 1;
        }
        if (j > 0 && stamp[idx - strideY] === myTag) {
          stamp[idx - strideY] = seenTag;
          queue[tail++] = idx - strideY;
        }
        if (j + 1 < ny && stamp[idx + strideY] === myTag) {
          stamp[idx + strideY] = seenTag;
          queue[tail++] = idx + strideY;
        }
        if (k > 0 && stamp[idx - strideZ] === myTag) {
          stamp[idx - strideZ] = seenTag;
          queue[tail++] = idx - strideZ;
        }
        if (k + 1 < nz && stamp[idx + strideZ] === myTag) {
          stamp[idx + strideZ] = seenTag;
          queue[tail++] = idx + strideZ;
        }
      }
      components.push(queue.slice(0, tail));
    }
    return components;
  };

  const rootComponents = splitConnected(allVoxels);
  if (rootComponents.length > options.maxConvexHulls)
    throw new RangeError(
      `maxConvexHulls exceeded: the voxel grid has ${rootComponents.length} separate components, increase maxConvexHulls or resolution`
    );
  const rawRootParts = rootComponents.map((comp) => {
    const hull = hullOfVoxels(comp, 1);
    const { min, max: bMax } = boundsOf(comp);
    return {
      voxels: comp,
      min,
      max: bMax,
      voxelVolume: comp.length * cellVolume,
      hullVertices: hull.vertices,
      hullVolume: hull.volume,
    };
  });
  const rootHullVolume = Math.max(
    EPS,
    rawRootParts.reduce((sum, p) => sum + p.hullVolume, 0)
  );
  const makePart = (list: Int32Array, depth: number): VhacdPart => {
    const hull = hullOfVoxels(list, 1);
    const { min, max: bMax } = boundsOf(list);
    const voxelVolume = list.length * cellVolume;
    const concavity = Math.max(0, hull.volume - voxelVolume) / rootHullVolume;
    return {
      voxels: list,
      min,
      max: bMax,
      voxelVolume,
      hullVertices: hull.vertices,
      hullVolume: hull.volume,
      concavity,
      depth,
      done: false,
    };
  };

  const parts: VhacdPart[] = rawRootParts.map((p) => ({
    ...p,
    concavity: Math.max(0, p.hullVolume - p.voxelVolume) / rootHullVolume,
    depth: 0,
    done: false,
  }));

  // Hierarchical binary splitting on the most concave remaining part.
  while (parts.length < options.maxConvexHulls) {
    let bestIdx = -1;
    let maxConc = options.concavity;
    for (let i = 0; i < parts.length; i++) {
      const p = parts[i]!;
      if (!p.done && p.depth < 24 && p.voxels.length > 1 && p.concavity > maxConc) {
        maxConc = p.concavity;
        bestIdx = i;
      }
    }
    if (bestIdx < 0) break;
    const target = parts[bestIdx]!;
    let bestAxis = -1,
      bestCut = -1,
      bestCost = Infinity;

    const evaluateCut = (axis: number, cut: number, hullDownsample: number) => {
      const lo = target.min[axis]!,
        hi = target.max[axis]!;
      const span = hi - lo + 1;
      const [left, right] = cutVoxels(target.voxels, axis, cut);
      if (!left.length || !right.length) return Infinity;
      const hL = hullOfVoxels(left, hullDownsample);
      const hR = hullOfVoxels(right, hullDownsample);
      const vL = left.length * cellVolume;
      const vR = right.length * cellVolume;
      const concTerm = (Math.max(0, hL.volume - vL) + Math.max(0, hR.volume - vR)) / rootHullVolume;
      const balTerm = (options.alpha * Math.abs(vL - vR)) / rootHullVolume;
      const symTerm = (options.beta * Math.abs(cut - (lo + hi + 1) * 0.5)) / span;
      return concTerm + balTerm + symTerm;
    };

    for (let axis = 0; axis < 3; axis++) {
      const lo = target.min[axis]!,
        hi = target.max[axis]!;
      if (lo >= hi) continue;
      const span = hi - lo + 1;
      const mid = lo + Math.floor(span / 2);
      const cuts = new Set<number>();
      for (let c = lo + 1; c <= hi; c += options.planeDownsampling) cuts.add(c);
      cuts.add(mid);
      const sortedCuts = [...cuts].sort((a, b) => a - b);
      for (const cut of sortedCuts) {
        const cost = evaluateCut(axis, cut, options.convexHullDownsampling);
        if (cost < bestCost) {
          bestCost = cost;
          bestAxis = axis;
          bestCut = cut;
        }
      }
    }

    // Mamou V-HACD local refinement: search every integer plane within +/- planeDownsampling
    // around the winning coarse cut using exact (undownsampled) convex hulls.
    if (bestAxis >= 0 && (options.planeDownsampling > 1 || options.convexHullDownsampling > 1)) {
      const lo = Math.max(target.min[bestAxis]! + 1, bestCut - options.planeDownsampling);
      const hi = Math.min(target.max[bestAxis]!, bestCut + options.planeDownsampling);
      let refinedCut = bestCut;
      let refinedCost = Infinity;
      for (let cut = lo; cut <= hi; cut++) {
        const cost = evaluateCut(bestAxis, cut, 1);
        if (cost < refinedCost) {
          refinedCost = cost;
          refinedCut = cut;
        }
      }
      bestCut = refinedCut;
    }

    if (bestAxis < 0) {
      target.done = true;
      continue;
    }

    const halves = cutVoxels(target.voxels, bestAxis, bestCut);
    const components = halves.flatMap(splitConnected);
    const splitLists =
      parts.length - 1 + components.length <= options.maxConvexHulls ? components : halves;
    const children = splitLists.map((list) => makePart(list, target.depth + 1));
    parts.splice(bestIdx, 1, ...children);
  }

  // Greedy convex hull merging: merge pairs that share a voxel face while their combined
  // concavity stays within budget. One scan over the voxel faces finds the neighbors, so
  // separate components never merge and distant parts cost nothing. The cost of a pair does
  // not change, so a merge only evaluates the pairs of the merged part.
  const neighbors = new Map<VhacdPart, Set<VhacdPart>>(parts.map((p) => [p, new Set()]));
  const owner = new Int32Array(nx * ny * nz);
  for (const [i, p] of parts.entries()) for (const idx of p.voxels) owner[idx] = i + 1;
  const link = (i: number, j: number) => {
    if (!j || i === j) return;
    const a = parts[i - 1]!,
      b = parts[j - 1]!;
    neighbors.get(a)!.add(b);
    neighbors.get(b)!.add(a);
  };
  for (const idx of allVoxels) {
    const [i, j, k] = decode(idx);
    const id = owner[idx]!;
    if (i + 1 < nx) link(id, owner[idx + 1]!);
    if (j + 1 < ny) link(id, owner[idx + nx]!);
    if (k + 1 < nz) link(id, owner[idx + nx * ny]!);
  }
  interface MergePair {
    a: VhacdPart;
    b: VhacdPart;
    concavity: number;
    hull: { vertices: Point[]; volume: number };
  }
  let pairs: MergePair[] = [];
  const addPair = (a: VhacdPart, b: VhacdPart) => {
    const hull = hullFromPoints([...a.hullVertices, ...b.hullVertices]);
    const concavity = Math.max(0, hull.volume - (a.voxelVolume + b.voxelVolume)) / rootHullVolume;
    if (concavity <= options.concavity) pairs.push({ a, b, concavity, hull });
  };
  for (const [i, p] of parts.entries())
    for (const q of neighbors.get(p)!) if (owner[q.voxels[0]!]! > i + 1) addPair(p, q);

  while (pairs.length) {
    // Lowest concavity first. The latest pair in part order wins a tie.
    const order = new Map(parts.map((p, i) => [p, i]));
    let best = pairs[0]!;
    for (const pair of pairs) {
      const rank =
        best.concavity - pair.concavity ||
        order.get(pair.a)! - order.get(best.a)! ||
        order.get(pair.b)! - order.get(best.b)!;
      if (rank > 0) best = pair;
    }
    const { a, b, hull } = best;
    const mergedVoxels = new Int32Array(a.voxels.length + b.voxels.length);
    mergedVoxels.set(a.voxels, 0);
    mergedVoxels.set(b.voxels, a.voxels.length);
    const merged: VhacdPart = {
      voxels: mergedVoxels,
      min: [
        Math.min(a.min[0], b.min[0]),
        Math.min(a.min[1], b.min[1]),
        Math.min(a.min[2], b.min[2]),
      ],
      max: [
        Math.max(a.max[0], b.max[0]),
        Math.max(a.max[1], b.max[1]),
        Math.max(a.max[2], b.max[2]),
      ],
      voxelVolume: a.voxelVolume + b.voxelVolume,
      hullVertices: hull.vertices,
      hullVolume: hull.volume,
      concavity: best.concavity,
      depth: Math.min(a.depth, b.depth),
      done: true,
    };
    const at = order.get(a)!;
    parts[at] = merged;
    parts.splice(order.get(b)!, 1);
    pairs = pairs.filter((p) => p.a !== a && p.a !== b && p.b !== a && p.b !== b);
    const around = new Set([...neighbors.get(a)!, ...neighbors.get(b)!]);
    around.delete(a);
    around.delete(b);
    neighbors.delete(a);
    neighbors.delete(b);
    neighbors.set(merged, around);
    for (const p of around) {
      const own = neighbors.get(p)!;
      own.delete(a);
      own.delete(b);
      own.add(merged);
      if (order.get(p)! < at) addPair(p, merged);
      else addPair(merged, p);
    }
  }

  const measure = allVoxels.length * cellVolume;
  return { parts: parts.map((p) => capped(p.hullVertices)), measure };
}
