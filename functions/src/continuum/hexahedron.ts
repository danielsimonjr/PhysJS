/** Isoparametric trilinear bricks. The natural coordinates range from −1 to 1. */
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

/** Reference geometry and full integration rule of an eight-node brick. */
export interface HexaGeometry {
  /** Reference vertex positions relative to the first corner. */
  readonly points: Matrix;
  /** Triquadratic Bernstein coefficients of the reference determinant. */
  readonly coefficients: Vec;
  readonly integration: readonly {
    /** Natural coordinates and differential volume including the weight. */
    coordinates: Vec;
    volume: number;
    gradients: Matrix;
  }[];
}

function weights(x: Vec) {
  return corners.map(([a, b, c]) => ((1 + a! * x[0]!) * (1 + b! * x[1]!) * (1 + c! * x[2]!)) / 8);
}
function derivatives(x: Vec) {
  return corners.map((v) =>
    axes.map((i) => {
      const j = (i + 1) % 3,
        k = (i + 2) % 3;
      return (v[i]! * (1 + v[j]! * x[j]!) * (1 + v[k]! * x[k]!)) / 8;
    })
  );
}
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
function sample(points: Matrix, coordinates: Vec) {
  const G = derivatives(coordinates),
    J = jacobian(points, G),
    volume = determinant(J);
  const reciprocal = axes.map((i) => scale(cross(J[(i + 1) % 3]!, J[(i + 2) % 3]!), 1 / volume));
  return { coordinates, volume, gradients: G.map((g) => weighted(reciprocal, g)) };
}

const grid = [-1, 0, 1];
const lattice = grid.flatMap((z) => grid.flatMap((y) => grid.map((x) => derivatives([x, y, z]))));
const lines = [1, 3, 9].map((step) =>
  lattice.flatMap((_, i) =>
    Math.floor(i / step) % 3 === 0 ? [[i, i + step, i + 2 * step] as const] : []
  )
);
const vertices = lattice.flatMap((_, i) =>
  i % 3 !== 1 && Math.floor(i / 3) % 3 !== 1 && Math.floor(i / 9) !== 1 ? [i] : []
);

// Each Jacobian column is bilinear in the other two coordinates. Thus
// det J has degree at most two along each axis. Transform its tensor grid
// of 27 samples into a Bernstein control net using the midpoint identity.
function coefficients(points: Matrix) {
  const c = lattice.map((G) => determinant(jacobian(points, G)));
  for (const axis of lines) for (const [i, j, k] of axis) c[j] = 2 * c[j]! - 0.5 * (c[i]! + c[k]!);
  return c;
}
function positive(net: number[]) {
  let budget = 1024;
  function check(c: number[], depth: number): boolean {
    if (!c.every(Number.isFinite)) return false;
    if (c.every((x) => x > 0)) return true;
    if (depth >= 24 || --budget < 0 || vertices.some((i) => c[i]! <= 0)) return false;
    // Bisect along the axis with the greatest departure from linearity.
    // Linear interpolation of two sets of positive ordinates is positive.
    let curvature = -1,
      chosen = lines[0]!;
    for (const axis of lines)
      for (const [i, j, k] of axis) {
        const magnitude = Math.abs(c[i]! - 2 * c[j]! + c[k]!);
        if (magnitude > curvature) {
          curvature = magnitude;
          chosen = axis;
        }
      }
    const a = c.slice(),
      b = c.slice();
    for (const [i, j, k] of chosen) {
      a[j] = 0.5 * (c[i]! + c[j]!);
      b[j] = 0.5 * (c[j]! + c[k]!);
      a[k] = b[i] = 0.5 * (a[j]! + b[j]!);
    }
    return check(a, depth + 1) && check(b, depth + 1);
  }
  return check(net, 0);
}

export function hexahedron(nodes: Matrix) {
  const points = nodes.map((p) => sub(p, nodes[0]!));
  const tolerance =
    64 *
    Number.EPSILON *
    Math.max(...hexaEdges.map(([i, j]) => length(sub(points[i]!, points[j]!)))) ** 3;
  const c = coefficients(points);
  if (!positive(c.map((x) => x - tolerance)))
    throw new RangeError('Inverted, singular or unresolved hexahedron');
  const integration = corners.map((p) => sample(points, scale(p, 1 / Math.sqrt(3))));
  const volume = integration.reduce((sum, x) => sum + x.volume, 0);
  const hexa: HexaGeometry = { points, coefficients: c, integration };
  return { hexa, volume, gradients: sample(points, [0, 0, 0]).gradients };
}

export function checkHexaTrial(g: HexaGeometry, u: Matrix) {
  const points = g.points.map((p, i) => add(p, sub(u[i]!, u[0]!)));
  const c = coefficients(points);
  if (!positive(c.map((x, i) => x - 1e-12 * g.coefficients[i]!)))
    throw new InvalidDeformation('Inverted, singular or unresolved hexahedron');
  return c;
}

// The consistent mass integrand N_a N_b det J has degree at most four
// in each variable, even on a distorted cell. Use a 3x3x3 Gauss rule.
const gauss3 = [
  [-Math.sqrt(0.6), 5 / 9],
  [0, 8 / 9],
  [Math.sqrt(0.6), 5 / 9],
] as const;
export function hexaMass(g: HexaGeometry) {
  const M = corners.map((_, i) => Array<number>(i + 1).fill(0));
  for (const [x, a] of gauss3)
    for (const [y, b] of gauss3)
      for (const [z, c] of gauss3) {
        const r = [x, y, z],
          N = weights(r);
        const w = a * b * c * determinant(jacobian(g.points, derivatives(r)));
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
export function hexaGradients(g: HexaGeometry, x: Vec) {
  return sample(g.points, x).gradients;
}

/** Interpolate at natural coordinates (r,s,t) in [−1,1]³. */
export function hexaPoint(s: Mesh, index: number, coordinates: Vec) {
  const e = cell(s, index),
    x = natural(coordinates);
  const N = weights(x);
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

/** Exact current volume in m³ on an orientation-preserving trilinear map. */
export function hexaVolume(s: Mesh, index: number, displacement: Float64Array = s.displacement) {
  const e = cell(s, index);
  if (displacement.length !== s.rest.length)
    throw new RangeError('Expected one displacement per degree of freedom');
  const u = e.nodes.map((i) => Array.from(displacement.subarray(3 * i, 3 * i + 3)));
  // Every tensor Bernstein basis integrates to (2/3)³.
  return scalar(
    'deformed volume',
    checkHexaTrial(e.hexa, u).reduce((sum, v) => sum + v * (8 / 27), 0)
  );
}

/** Integrate a pressure (positive inward) or global traction vector over a
 * reference face with 3×3 Gauss points. Faces 0–5 correspond to −r,+r,
 * −s,+s,−t,+t. The result uses local connectivity order, xyz triples. */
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
  const out = new Float64Array(24);
  for (const [a, u] of gauss3)
    for (const [b, v] of gauss3) {
      const x = [0, 0, 0];
      x[i] = side;
      x[j] = a;
      x[k] = b;
      const N = weights(x),
        J = jacobian(e.hexa.points, derivatives(x));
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
