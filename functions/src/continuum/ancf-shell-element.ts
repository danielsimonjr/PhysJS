/** Four- and eight-node ANCF solid shell reference maps. */
import { bilinear } from './ancf-shell-bilinear';
import type { AssumedPanel } from './ancf-shell-3423';
import { brickInterpolation, brickShape, type AncfBrickBoundary } from './ancf-brick-shape';
import { serendipity } from './ancf-shell-3833';
import { inv } from '@danielsimonjr/mathts-functions';
import { shape } from './ancf-shape';
import { blend, cross, unit } from './ancf-beam-kinematics';
import type { AncfBeamLayerState } from './ancf-beam-material';
import type { GaussPoint, Station } from './ancf-beam-element';
import { inner } from './shell-distance';
import { InvalidDeformation } from './nonlinear';
import { positiveBernstein } from './bernstein';

const axes = [0, 1, 2];
const corners = [
  [0, 0],
  [1, 0],
  [1, 1],
  [0, 1],
] as const;
type V = number[];
export interface ShellGeometry {
  readonly family: '3423' | '3443' | '3833' | '3843';
  readonly boundary?: AncfBrickBoundary;
  readonly lengthX: number;
  readonly lengthY: number;
  readonly thickness: number;
  readonly midsurfaceOffset: number;
  readonly formulation: 'section' | 'chrono-10';
  readonly integration: 'standard' | 'full';
}
export interface AncfShellPanel extends ShellGeometry {
  readonly nodes: readonly number[];
  readonly dofs: readonly number[];
  readonly initial: V[];
  readonly layers: readonly AncfBeamLayerState[];
  readonly points: GaussPoint[];
  readonly assumed?: AssumedPanel;
  /** Through-thickness range for the positive-Jacobian test. */
  readonly depth: readonly [number, number];
  readonly determinant: readonly number[];
}

export function shellCoordinates(source: Float64Array, dofs: readonly number[]) {
  const stride = dofs.length === 24 ? 2 : dofs.length === 72 ? 3 : 4;
  return Array.from({ length: dofs.length / 3 }, (_, i) =>
    axes.map((k) => source[dofs[3 * i + k]!]! - (i % stride === 0 ? source[dofs[k]!]! : 0))
  );
}

// Blend the two cubic Hermite edge interpolants using the opposite
// linear weights. Both contain the bilinear position field, so remove
// one copy. The transverse gradient is bilinear in the surface.
export function interpolation(g: ShellGeometry, u: number, v: number, z: number) {
  if (g.family === '3423') return bilinear(g, u, v, z);
  if (g.family === '3843') return brickInterpolation(g, u, v, z);
  if (g.family === '3833') return serendipity(g, u, v, z);
  const { lengthX: L, lengthY: W } = g;
  const h = shape(u, L),
    b = shape(v, W);
  const N: V = [],
    dx: V = [],
    dy: V = [],
    dz: V = [];
  for (const [i, j] of corners) {
    const x = i ? u : 1 - u,
      y = j ? v : 1 - v;
    const sx = (i ? 1 : -1) / L,
      sy = (j ? 1 : -1) / W;
    const a = 2 * i,
      c = 2 * j;
    N.push(h.N[a]! * y + b.N[c]! * x - x * y, h.N[a + 1]! * y, b.N[c + 1]! * x, z * x * y);
    dx.push(h.T[a]! * y + (b.N[c]! - y) * sx, h.T[a + 1]! * y, b.N[c + 1]! * sx, z * sx * y);
    dy.push(b.T[c]! * x + (h.N[a]! - x) * sy, h.N[a + 1]! * sy, b.T[c + 1]! * x, z * x * sy);
    dz.push(0, 0, 0, x * y);
  }
  return { N, dx, dy, dz };
}
function jacobian(q: V[], s: ReturnType<typeof interpolation>) {
  return inner(blend(q, s.dx), cross(blend(q, s.dy), blend(q, s.dz)));
}

// det(J) has degree at most six in each surface coordinate and two in z.
// Recover its tensor Bernstein coefficients from the exact unisolvent
// grid, then bound the entire polynomial, including between Gauss points.
// With eight nodes the map is biquadratic on the surface and quadratic
// through the thickness. The determinant is at most quintic in each axis.
// For the fully parameterized brick at most 2 + 3 + 3 = 8 degrees
// remain along any one axis in the triple product of shape derivatives.
function evaluateGrid(order: 2 | 4 | 8 | 9 = 4) {
  const size =
    order === 2 ? [3, 3, 3] : order === 9 ? [9, 9, 9] : order === 8 ? [6, 6, 6] : [7, 7, 3];
  const grid = size.map((n) => Array.from({ length: n }, (_, i) => i / (n - 1)));
  const points = grid[2]!.flatMap((z) =>
    grid[1]!.flatMap((y) => grid[0]!.map((x) => [x, y, z] as const))
  );
  const vertices = points.flatMap((p, i) => (p.every((v) => v === 0 || v === 1) ? [i] : []));
  const directions = grid.map((t, k) => {
    const n = t.length - 1,
      stride = size[0]! ** k;
    const binomial =
      n === 8
        ? [1, 8, 28, 56, 70, 56, 28, 8, 1]
        : n === 2
          ? [1, 2, 1]
          : n === 5
            ? [1, 5, 10, 10, 5, 1]
            : [1, 6, 15, 20, 15, 6, 1];
    const conversion = inv(
      t.map((x) => t.map((_, i) => binomial[i]! * x ** i * (1 - x) ** (n - i)))
    ) as number[][];
    const lines = points.flatMap((_, i) =>
      Math.floor(i / stride) % t.length === 0 ? [t.map((_, j) => i + j * stride)] : []
    );
    return { conversion, lines };
  });
  // Cache unit-cube derivatives once for the 729 volume checks.
  const brick = order === 9 ? points.map((t) => brickShape([1, 1, 1], [...t])) : undefined;
  return { directions, lines: directions.map((a) => a.lines), points, vertices, brick };
}
let grid: ReturnType<typeof evaluateGrid> | undefined,
  quadraticGrid: typeof grid,
  bilinearGrid: typeof grid,
  brickGrid: typeof grid;
export function shellJacobian(
  g: ShellGeometry,
  q: V[],
  depth: readonly [number, number],
  reference?: readonly number[]
) {
  const table =
    g.family === '3423'
      ? (bilinearGrid ??= evaluateGrid(2))
      : g.family === '3843'
        ? (brickGrid ??= evaluateGrid(9))
        : g.family === '3833'
          ? (quadraticGrid ??= evaluateGrid(8))
          : (grid ??= evaluateGrid());
  let c: number[];
  if (table.brick) {
    const dims = g.boundary?.dimensions ?? [g.lengthX, g.lengthY, g.thickness];
    const size = dims[0] * dims[1] * dims[2];
    // Unit-cube derivatives multiply gradients scaled to edge length.
    const scaled = q.map((v, i) => (i % 4 === 0 ? v : v.map((x) => x * dims[(i % 4) - 1]!)));
    c = table.brick.map((b) => jacobian(scaled, b) / size);
  } else
    c = table.points.map(([x, y, t]) =>
      jacobian(q, interpolation(g, x, y, (1 - t) * depth[0] + t * depth[1]))
    );
  for (const { conversion, lines } of table.directions)
    for (const line of lines) {
      const v = line.map((i) => c[i]!);
      for (const [j, i] of line.entries()) {
        let sum = 0;
        for (const [l, w] of conversion[j]!.entries()) sum += w * v[l]!;
        c[i] = sum;
      }
    }
  const tol = 1e-12 * Math.max(1, ...c.map(Math.abs));
  if (
    !positiveBernstein(
      c.map((v, i) => v - (reference ? 1e-12 * reference[i]! : tol)),
      table
    )
  )
    throw new InvalidDeformation('Inverted, singular or unresolved ANCF shell');
  return c;
}

export function shellStation(
  g: ShellGeometry,
  q: V[],
  u: number,
  v: number,
  z: number,
  layer: AncfBeamLayerState
): Station {
  const { N, dx, dy, dz } = interpolation(g, u, v, z);
  const J = [dx, dy, dz].map((row) => blend(q, row));
  const adj = axes.map((i) => cross(J[(i + 1) % 3]!, J[(i + 2) % 3]!));
  const det = inner(J[0]!, adj[0]!);
  if (!(det > 0)) throw new InvalidDeformation('Invalid ANCF shell reference map');
  const ex = unit(J[0]!),
    ez = unit(adj[2]!);
  const frame =
    g.family !== '3423' && g.formulation === 'chrono-10'
      ? [
          [1, 0, 0],
          [0, 1, 0],
          [0, 0, 1],
        ]
      : [ex, cross(ez, ex), ez];
  const basis = layer.materialAxes ? layer.materialAxes.map((axis) => blend(frame, axis)) : frame;
  const gradients = N.map((_, i) => {
    const global = blend(adj, [dx[i]!, dy[i]!, dz[i]!]);
    return basis.map((axis) => inner(global, axis) / det);
  });
  return { N, gradients, basis, jacobian: det };
}

const g2 = [
  [-1 / Math.sqrt(3), 1],
  [1 / Math.sqrt(3), 1],
] as const;
const g3 = [
  [-Math.sqrt(0.6), 5 / 9],
  [0, 8 / 9],
  [Math.sqrt(0.6), 5 / 9],
] as const;
const g4 = [
  [-0.8611363115940526, 0.34785484513745385],
  [-0.33998104358485626, 0.6521451548625461],
  [0.33998104358485626, 0.6521451548625461],
  [0.8611363115940526, 0.34785484513745385],
] as const;
const g7 = [
  [-0.9491079123427585, 0.1294849661688697],
  [-0.7415311855993945, 0.27970539148927664],
  [-0.4058451513773972, 0.3818300505051189],
  [0, 0.4179591836734694],
  [0.4058451513773972, 0.3818300505051189],
  [0.7415311855993945, 0.27970539148927664],
  [0.9491079123427585, 0.1294849661688697],
] as const;

const g5 = [
  [-0.906179845938664, 0.23692688505618908],
  [-0.5384693101056831, 0.47862867049936647],
  [0, 128 / 225],
  [0.5384693101056831, 0.47862867049936647],
  [0.906179845938664, 0.23692688505618908],
] as const;
// N_i N_j det J on a 3843 brick is of degree at most 3+3+8 = 14.
const g8 = [
  [-0.9602898564975363, 0.10122853629037626],
  [-0.7966664774136267, 0.22238103445337448],
  [-0.525532409916329, 0.31370664587788727],
  [-0.1834346424956498, 0.362683783378362],
  [0.1834346424956498, 0.362683783378362],
  [0.525532409916329, 0.31370664587788727],
  [0.7966664774136267, 0.22238103445337448],
  [0.9602898564975363, 0.10122853629037626],
] as const;
export const surfaceQuadrature = { 1: [[0, 2]], 2: g2, 3: g3, 4: g4, 5: g5, 7: g7 } as const;

/** Physical ply coordinate or Chrono 10's shifted argument to the 3443
 * shape function, whose offset parameter is measured from the bottom. */
export function layerCoordinate(g: ShellGeometry, layer: AncfBeamLayerState, zeta: number) {
  const delta =
    g.family !== '3423' && g.formulation === 'chrono-10' ? (layer.thickness - g.thickness) / 2 : 0;
  return layer.offset + g.midsurfaceOffset + delta + (zeta * layer.thickness) / 2;
}
/** Include both the physical material and the range sampled by native replay. */
export function shellDepth(
  g: ShellGeometry,
  layers: readonly AncfBeamLayerState[]
): [number, number] {
  let lo = g.midsurfaceOffset - g.thickness / 2,
    hi = g.midsurfaceOffset + g.thickness / 2;
  if (g.family !== '3423' && g.formulation === 'chrono-10') {
    lo = Math.min(lo, -g.thickness / 2);
    hi = Math.max(hi, g.thickness / 2);
    for (const layer of layers) lo = Math.min(lo, layerCoordinate(g, layer, -1));
  }
  return [lo, hi];
}

export function shellPoints(g: ShellGeometry, q: V[], layer: AncfBeamLayerState) {
  const points: GaussPoint[] = [];
  const quadratic = g.family === '3833',
    full = g.integration === 'full';
  const plane =
      g.family === '3423' ? (full ? g3 : g2) : quadratic ? (full ? g5 : g3) : full ? g7 : g4,
    through = g.family === '3843' ? plane : full ? (quadratic ? g5 : g3) : g2;
  const volume = g.lengthX * g.lengthY * layer.thickness;
  for (const [xi, a] of plane)
    for (const [eta, b] of plane)
      for (const [zeta, c] of through) {
        const p = shellStation(
          g,
          q,
          (xi + 1) / 2,
          (eta + 1) / 2,
          layerCoordinate(g, layer, zeta),
          layer
        );
        points.push({ ...p, layer, weight: (p.jacobian * volume * a * b * c) / 8, poisson: false });
      }
  return points;
}

/** The consistent mass integrand has tensor degree at most (12,12,4)
 * for the cubic shell, or (9,9,9) for the quadratic shell. */
export function shellInertia(e: AncfShellPanel) {
  const n = e.initial.length,
    quadratic = e.family === '3833';
  const rule = e.family === '3423' ? (e.formulation === 'chrono-10' ? g2 : g3) : undefined;
  const plane =
      rule ??
      (e.family === '3843' ? (e.formulation === 'chrono-10' ? g4 : g8) : quadratic ? g5 : g7),
    through =
      rule ??
      (e.family === '3843' ? (e.formulation === 'chrono-10' ? g4 : g8) : quadratic ? g5 : g3);
  const mass = e.initial.map(() => Array<number>(n).fill(0)),
    gravity = Array<number>(n).fill(0);
  let total = 0;
  for (const layer of e.layers) {
    const scale = (e.lengthX * e.lengthY * layer.thickness * layer.density) / 8;
    for (const [xi, a] of plane)
      for (const [eta, b] of plane)
        for (const [zeta, c] of through) {
          const u = (xi + 1) / 2,
            v = (eta + 1) / 2,
            z = layerCoordinate(e, layer, zeta);
          const shape = interpolation(e, u, v, z);
          // Native mass uses the unshifted physical ply determinant, even
          // when the shape values above are shifted by its offset convention.
          const volumeShape =
            e.family !== '3423' && e.formulation === 'chrono-10'
              ? interpolation(e, u, v, layer.offset + (zeta * layer.thickness) / 2)
              : shape;
          const m = scale * a * b * c * jacobian(e.initial, volumeShape);
          total += m;
          for (const [i, w] of shape.N.entries()) {
            gravity[i]! += m * w;
            for (let j = 0; j < n; j++) mass[i]![j]! += m * w * shape.N[j]!;
          }
        }
  }
  return { mass, gravity, total };
}
