import { positiveBernstein } from './bernstein';
/** Trilinear, curvature and quadratic serendipity bricks. The natural coordinates range from −1 to 1. */
import { add, cross, dot, length, scale, sub, type Vec } from '../collision/vector';
import { finite, scalar, vector } from './common';
import { InvalidDeformation } from './nonlinear';
import type { Structure } from './structure';

type Matrix = readonly Vec[];
type Mesh = Pick<Structure, 'rest' | 'displacement' | 'velocity' | 'elements'>;
const axes = [0, 1, 2];
const corners = [
  [-1, -1, -1],
  [1, -1, -1],
  [1, 1, -1],
  [-1, 1, -1],
  [-1, -1, 1],
  [1, -1, 1],
  [1, 1, 1],
  [-1, 1, 1],
];
export const hexaEdges = [
  [0, 1],
  [1, 2],
  [2, 3],
  [3, 0],
  [4, 5],
  [5, 6],
  [6, 7],
  [7, 4],
  [0, 4],
  [1, 5],
  [2, 6],
  [3, 7],
] as const;

export const hexaFaces = [
  [0, 3, 2, 1],
  [4, 5, 6, 7],
  [0, 1, 5, 4],
  [2, 3, 7, 6],
  [0, 4, 7, 3],
  [1, 2, 6, 5],
] as const;

/** Reference geometry and integration rule of a hexahedron. */
export interface HexaGeometry {
  /** Reference vertex positions relative to the first corner. */
  readonly points: Matrix;
  /** Order 2 indicates twelve physical edge nodes in addition to the corners. */
  readonly order?: 2;
  /** Reference axis lengths for local second derivatives of position, in metres. */
  readonly dimensions?: Vec;
  /** Reduced-rule integral of det J. The physical volume is always integrated exactly. */
  readonly reducedVolume?: number;
  /** Bernstein coefficients of the reference determinant. */
  readonly coefficients: Vec;
  readonly integration: readonly {
    /** Natural coordinates and differential volume including the weight. */
    coordinates: Vec;
    volume: number;
    gradients: Matrix;
  }[];
}

// Quadratic serendipity basis. Each edge midpoint carries one
// parabolic bubble along the edge and bilinear factors across the edge.
const midsides = hexaEdges.map(([a, b]) => {
  const signs = corners[a]!;
  const i = signs.findIndex((v, k) => v !== corners[b]![k]);
  return { i, j: (i + 1) % 3, k: (i + 2) % 3, signs };
});

export function hexaWeights(x: Vec, dimensions?: Vec, order?: 2) {
  if (order === 2) {
    const N = corners.map((v) => {
      const r = v[0]! * x[0]!,
        s = v[1]! * x[1]!,
        t = v[2]! * x[2]!;
      return ((1 + r) * (1 + s) * (1 + t) * (r + s + t - 2)) / 8;
    });
    for (const { i, j, k, signs: v } of midsides)
      N.push(((1 - x[i]! ** 2) * (1 + v[j]! * x[j]!) * (1 + v[k]! * x[k]!)) / 4);
    return N;
  }
  const N = corners.map(
    ([a, b, c]) => ((1 + a! * x[0]!) * (1 + b! * x[1]!) * (1 + c! * x[2]!)) / 8
  );
  // Three independent second derivatives, zero at every corner.
  if (dimensions) for (const i of axes) N.push((dimensions[i]! ** 2 / 8) * (x[i]! ** 2 - 1));
  return N;
}
const weights = hexaWeights;
export function hexaDerivatives(x: Vec, order?: 2) {
  if (order === 2) {
    const G = corners.map((v) =>
      axes.map((i) => {
        const j = (i + 1) % 3,
          k = (i + 2) % 3;
        const r = v[i]! * x[i]!,
          s = v[j]! * x[j]!,
          t = v[k]! * x[k]!;
        return (v[i]! * (1 + s) * (1 + t) * (2 * r + s + t - 1)) / 8;
      })
    );
    for (const { i, j, k, signs: v } of midsides) {
      const g = [0, 0, 0],
        s = 1 + v[j]! * x[j]!,
        t = 1 + v[k]! * x[k]!;
      g[i] = -0.5 * x[i]! * s * t;
      g[j] = 0.25 * (1 - x[i]! ** 2) * v[j]! * t;
      g[k] = 0.25 * (1 - x[i]! ** 2) * v[k]! * s;
      G.push(g);
    }
    return G;
  }
  return corners.map((v) =>
    axes.map((i) => {
      const j = (i + 1) % 3,
        k = (i + 2) % 3;
      return (v[i]! * (1 + v[j]! * x[j]!) * (1 + v[k]! * x[k]!)) / 8;
    })
  );
}
const derivatives = hexaDerivatives;
const weighted = (p: Matrix, w: Vec) =>
  axes.map((k) => p.reduce((s, v, i) => s + v[k]! * w[i]!, 0));
function jacobian(p: Matrix, G: Matrix) {
  return axes.map((k) =>
    weighted(
      p,
      G.map((row) => row[k]!)
    )
  );
}
const determinant = (J: Matrix) => dot(J[0]!, cross(J[1]!, J[2]!));
function sample(points: Matrix, coordinates: Vec, dimensions?: Vec) {
  const G = derivatives(coordinates, points.length === 20 ? 2 : undefined),
    J = jacobian(points, G),
    volume = determinant(J);
  const reciprocal = axes.map((i) => scale(cross(J[(i + 1) % 3]!, J[(i + 2) % 3]!), 1 / volume));
  const gradients = G.map((g) => weighted(reciprocal, g));
  if (dimensions)
    for (const i of axes)
      gradients.push(scale(reciprocal[i]!, (dimensions[i]! ** 2 * coordinates[i]!) / 4));
  return { coordinates, volume, gradients };
}

// Per-axis Bernstein lines and derivative values are common to every cell.
// Ordinary trilinear maps have a triquadratic determinant. The extra
// displacement terms are quadratic along one axis, making det J tricubic.
// A 20-node map has degree two per direction. Its determinant is
// at most degree 1+2+2 = 5 along each direction.
function grid(n: 3 | 4 | 6) {
  const control = Array.from({ length: n }, (_, i) => (2 * i) / (n - 1) - 1);
  const lattice = control.flatMap((z) =>
    control.flatMap((y) =>
      control.map((x) => {
        const xi = [x, y, z];
        return { xi, G: derivatives(xi, n === 6 ? 2 : undefined) };
      })
    )
  );
  const lines = [1, n, n * n].map((step) =>
    lattice.flatMap((_, i) =>
      Math.floor(i / step) % n === 0 ? [control.map((_, j) => i + j * step)] : []
    )
  );
  const vertices = lattice.flatMap(({ xi }, i) => (xi.every((v) => Math.abs(v) === 1) ? [i] : []));
  return { lines, lattice, vertices, n };
}
const quadratic = grid(3),
  cubic = grid(4);
let quintic: ReturnType<typeof grid> | undefined;
const quinticGrid = () => (quintic ??= grid(6));

// Rows of the inverse quintic Bernstein evaluation matrix at 0, 1/5,
// 2/5, 3/5, 4/5, 1. Endpoint values do not change.
function convertQuintic(c: number[], line: number[]) {
  const [i, j, k, l, m, n] = line as [number, number, number, number, number, number];
  const a = c[i]!,
    b = c[j]!,
    d = c[k]!,
    e = c[l]!,
    f = c[m]!,
    g = c[n]!;
  c[j] = (-77 * a + 300 * b - 300 * d + 200 * e - 75 * f + 12 * g) / 60;
  c[k] = (269 * a - 1450 * b + 2950 * d - 2300 * e + 925 * f - 154 * g) / 240;
  c[l] = (269 * g - 1450 * f + 2950 * e - 2300 * d + 925 * b - 154 * a) / 240;
  c[m] = (-77 * g + 300 * f - 300 * e + 200 * d - 75 * b + 12 * a) / 60;
}

// Convert equally spaced evaluations to Bernstein coefficients. For the
// cubic the inner samples use parameters 1/3 and 2/3 on the unit interval.
function coefficients(points: Matrix, dimensions?: Vec, curvature?: Matrix) {
  const { n, lattice, lines } =
    points.length === 20 ? quinticGrid() : dimensions ? cubic : quadratic;
  const c = lattice.map(({ xi, G }) => {
    const J = jacobian(points, G);
    if (dimensions && curvature)
      for (const i of axes)
        J[i] = add(J[i]!, scale(curvature[i]!, (dimensions[i]! ** 2 * xi[i]!) / 4));
    return determinant(J);
  });
  for (const axis of lines)
    for (const line of axis) {
      const i = line[0]!,
        j = line[1]!,
        k = line[2]!;
      if (n === 6) convertQuintic(c, line);
      else if (n === 3) c[j] = 2 * c[j]! - 0.5 * (c[i]! + c[k]!);
      else {
        const l = line[3]!,
          a = c[i]!,
          b = c[j]!,
          d = c[k]!,
          e = c[l]!;
        c[j] = (18 * b - 9 * d - 5 * a + 2 * e) / 6;
        c[k] = (18 * d - 9 * b - 5 * e + 2 * a) / 6;
      }
    }
  return c;
}
function positive(net: number[]) {
  return positiveBernstein(
    net,
    net.length === 216 ? quinticGrid() : net.length === 64 ? cubic : quadratic
  );
}

// An affine reference map guarantees zero mean gradient for incompatible
// modes, needed for exact constant strain and stress patch tests.
function axisLengths(points: Matrix) {
  const axesAtOrigin = [points[1]!, points[3]!, points[4]!];
  const lengths = axesAtOrigin.map((v) => length(v));
  const tol = 1e-10 * Math.min(...lengths);
  for (const [i, signs] of corners.entries()) {
    const predicted = weighted(
      axesAtOrigin,
      signs.map((v) => (v + 1) / 2)
    );
    if (length(sub(points[i]!, predicted)) > tol)
      throw new RangeError('Curvature requires an affine reference hexahedron');
  }
  return lengths;
}

export function hexahedron(nodes: Matrix, enhanced = false, reduced = false) {
  const points = nodes.map((p) => sub(p, nodes[0]!));
  const tolerance =
    64 *
    Number.EPSILON *
    Math.max(...hexaEdges.map(([i, j]) => length(sub(points[i]!, points[j]!)))) ** 3;
  const dimensions = enhanced ? axisLengths(points) : undefined;
  const order = points.length === 20 ? 2 : undefined;
  const c = coefficients(points, dimensions);
  if (!positive(c.map((x) => x - tolerance)))
    throw new RangeError('Inverted, singular or unresolved hexahedron');
  const integration =
    order === 2 && !reduced
      ? gauss3.flatMap(([x, a]) =>
          gauss3.flatMap(([y, b]) =>
            gauss3.map(([z, c]) => {
              const point = sample(points, [x, y, z]);
              return { ...point, volume: point.volume * a * b * c };
            })
          )
        )
      : corners.map((p) => sample(points, scale(p, 1 / Math.sqrt(3)), dimensions));
  const integrated = integration.reduce((sum, x) => sum + x.volume, 0);
  const volume = reduced ? c.reduce((s, x) => s + x, 0) / 27 : integrated;
  const hexa: HexaGeometry = {
    points,
    coefficients: c,
    ...(order === 2 && { order: 2 as const }),
    ...(reduced && { reducedVolume: integrated }),
    integration,
    ...(dimensions && { dimensions }),
  };
  return { hexa, volume, gradients: sample(points, [0, 0, 0], dimensions).gradients };
}

export function checkHexaTrial(g: HexaGeometry, u: Matrix) {
  const points = g.points.map((p, i) => add(p, sub(u[i]!, u[0]!)));
  const c = coefficients(points, g.dimensions, g.dimensions ? u.slice(8) : undefined);
  if (!positive(c.map((x, i) => x - 1e-12 * g.coefficients[i]!)))
    throw new InvalidDeformation('Inverted, singular or unresolved hexahedron');
  return c;
}

// The consistent mass integrand N_a N_b det J has degree at most four
// along each coordinate for a trilinear brick or affine curvature brick.
export const gauss3 = [
  [-Math.sqrt(0.6), 5 / 9],
  [0, 8 / 9],
  [Math.sqrt(0.6), 5 / 9],
] as const;
// On curved quadratic bricks Ni Nj det J has degree at most 2+2+5 = 9.
// Five Gauss points per direction integrate those products exactly.
export const gauss5 = [
  [-0.906179845938664, 0.2369268850561891],
  [-0.5384693101056831, 0.47862867049936647],
  [0, 128 / 225],
  [0.5384693101056831, 0.47862867049936647],
  [0.906179845938664, 0.2369268850561891],
] as const;
export function hexaMass(g: HexaGeometry, nativeEAS = false) {
  const M = Array.from({ length: g.dimensions ? 11 : g.points.length }, (_, i) =>
    Array<number>(i + 1).fill(0)
  );
  // The Chrono 10 EAS element uses the same 2³ rule for inertia and force.
  const rule =
    g.order === 2
      ? gauss5
      : nativeEAS
        ? ([
            [-1 / Math.sqrt(3), 1],
            [1 / Math.sqrt(3), 1],
          ] as const)
        : gauss3;
  for (const [x, a] of rule)
    for (const [y, b] of rule)
      for (const [z, c] of rule) {
        const r = [x, y, z],
          N = weights(r, g.dimensions, g.order);
        const w = a * b * c * determinant(jacobian(g.points, derivatives(r, g.order)));
        for (const [i, row] of M.entries())
          for (let j = 0; j <= i; j++) row[j]! += w * N[i]! * N[j]!;
      }
  return M;
}

function cell(s: Mesh, index: number) {
  const e = s.elements[index];
  if (!Number.isSafeInteger(index) || e?.type !== 'hexa')
    throw new RangeError('Expected hexahedron index');
  return e;
}
export function natural(coordinates: Vec) {
  const x = vector('natural coordinates', coordinates);
  if (x.some((v) => Math.abs(v) > 1)) throw new RangeError('Point outside hexahedron');
  return x;
}
export function hexaJacobian(g: HexaGeometry, x: Vec) {
  return jacobian(g.points, derivatives(x, g.order));
}
export function hexaGradients(g: HexaGeometry, x: Vec) {
  return sample(g.points, x, g.dimensions).gradients;
}

/** Live views into the three curvature vectors, each containing the world xyz
 * components of a local second derivative (1/m), its rate, and the conjugate
 * applied and support loads (N m²). Use offset for prescribed displacements. */
export function hexaCurvature(s: Mesh & Pick<Structure, 'load' | 'reaction'>, index: number) {
  const { curvatureOffset: offset } = cell(s, index);
  if (offset === undefined) throw new RangeError('Hexahedron has no curvature degrees of freedom');
  const state = (i: number) => ({
    value: s.displacement.subarray(i, i + 3),
    rate: s.velocity.subarray(i, i + 3),
    load: s.load.subarray(i, i + 3),
    reaction: s.reaction.subarray(i, i + 3),
  });
  return { offset, rr: state(offset), ss: state(offset + 3), tt: state(offset + 6) };
}

/** Interpolate at natural coordinates (r,s,t) in [−1,1]³. */
export function hexaPoint(s: Mesh, index: number, coordinates: Vec) {
  const e = cell(s, index),
    x = natural(coordinates);
  const N = weights(x, e.hexa.dimensions, e.hexa.order);
  const interpolate = (u: Float64Array) =>
    axes.map((k) => e.nodes.reduce((v, id, i) => v + u[3 * id + k]! * N[i]!, 0));
  const rest = interpolate(s.rest),
    displacement = interpolate(s.displacement);
  return {
    rest,
    displacement,
    position: add(rest, displacement),
    velocity: interpolate(s.velocity),
    weights: N,
    gradients: hexaGradients(e.hexa, x),
  };
}

/** Exact current volume in m³ on an orientation-preserving brick map. */
export function hexaVolume(s: Mesh, index: number, displacement: Float64Array = s.displacement) {
  const e = cell(s, index);
  if (displacement.length !== s.rest.length)
    throw new RangeError('Expected one displacement per degree of freedom');
  const u = e.nodes.map((i) => Array.from(displacement.subarray(3 * i, 3 * i + 3)));
  // A tensor Bernstein basis of degree p integrates to (2/(p+1))³.
  const weight = e.hexa.order === 2 ? 1 / 27 : e.hexa.dimensions ? 1 / 8 : 8 / 27;
  return scalar(
    'deformed volume',
    checkHexaTrial(e.hexa, u).reduce((sum, v) => sum + v * weight, 0)
  );
}

/** Integrate a pressure (positive inward) or global traction vector over a
 * reference face with 3×3 Gauss points (5×5 for quadratic bricks). Faces 0–5 correspond to −r,+r,
 * −s,+s,−t,+t. The result uses local connectivity order, xyz triples,
 * including the nine generalized loads when curvature is enabled. */
export function hexaFaceForces(
  s: Mesh,
  index: number,
  face: number,
  traction: number | Vec | ((position: Vec) => number | Vec)
) {
  const e = cell(s, index);
  if (!Number.isSafeInteger(face) || face < 0 || face > 5)
    throw new RangeError('Expected face 0 to 5');
  const i = Math.floor(face / 2),
    j = (i + 1) % 3,
    k = (i + 2) % 3,
    side = face % 2 ? 1 : -1;
  const origin = Array.from(s.rest.subarray(e.nodes[0]! * 3, e.nodes[0]! * 3 + 3));
  const out = new Float64Array(3 * e.nodes.length);
  const rule = e.hexa.order === 2 ? gauss5 : gauss3;
  for (const [a, u] of rule)
    for (const [b, v] of rule) {
      const x = [0, 0, 0];
      x[i] = side;
      x[j] = a;
      x[k] = b;
      const N = weights(x, e.hexa.dimensions, e.hexa.order),
        J = jacobian(e.hexa.points, derivatives(x, e.hexa.order));
      const n = cross(J[j]!, J[k]!);
      const value =
        typeof traction === 'function'
          ? traction(add(origin, weighted(e.hexa.points, N)))
          : traction;
      const force =
        typeof value === 'number'
          ? scale(n, -side * scalar('pressure', value, 'finite'))
          : scale(vector('traction', value), length(n));
      for (const [id, w] of N.entries())
        for (const l of axes) out[3 * id + l]! += u * v * w * force[l]!;
    }
  return finite(out);
}
