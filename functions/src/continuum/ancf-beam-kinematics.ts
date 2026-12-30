/** Interpolation and admissibility for two-node and three-node ANCF beams. */
import { shape } from './ancf-shape';
import { roots, inner } from './shell-distance';
import { InvalidDeformation } from './nonlinear';

type V = number[];
const xyz = [0, 1, 2],
  hermiteSlots = [0, 1, 2, 3, 4, 5, 6, 7],
  quadraticSlots = [...hermiteSlots, 8];
export const cross = (a: V, b: V) => [
  a[1]! * b[2]! - a[2]! * b[1]!,
  a[2]! * b[0]! - a[0]! * b[2]!,
  a[0]! * b[1]! - a[1]! * b[0]!,
];
export const unit = (x: V) => {
  const d = Math.hypot(...x);
  return x.map((v) => v / d);
};
const diff = (a: V, b: V) => xyz.map((i) => a[i]! - b[i]!);
export const blend = (vectors: V[], weights: V) =>
  xyz.map((k) => {
    let result = 0;
    for (let i = 0; i < weights.length; i++) result += vectors[i]![k]! * weights[i]!;
    return result;
  });

export interface BeamGeometry {
  readonly interpolation: 'hermite' | 'quadratic';
  readonly integration: 'selective' | 'full';
  readonly materialFrame: 'section' | 'chrono-10';
  readonly length: number;
  readonly width: number;
  readonly height: number;
}
/** Subtract the translational origin before forming derivatives. */
export function beamCoordinates(x: Float64Array, dofs: readonly number[]) {
  const quadratic = dofs.length === 27;
  const slots = quadratic ? quadraticSlots : hermiteSlots;
  const stride = quadratic ? 3 : 4;
  return slots.map((i) =>
    xyz.map((k) => x[dofs[3 * i + k]!]! - (i % stride === 0 ? x[dofs[k]!]! : 0))
  );
}

// The determinant is affine in Y,Z and polynomial along each edge.
// A positive value at the endpoints and all interior extrema excludes
// a collapsed or inverted volume even between integration points.
function checkDeterminant(coeff: number[]) {
  const threshold = 1e-12 * Math.max(1, ...coeff.map(Math.abs));
  for (const t of [0, 1, ...roots(coeff.slice(1).map((x, i) => x * (i + 1)))]) {
    const d = coeff.reduceRight((s, c) => s * t + c, 0);
    if (!(d > threshold)) throw new InvalidDeformation('Inverted or collapsed ANCF beam section');
  }
}

/** For the 3333 quadratic interpolation Y and Z directors have degree
 * two. Their vector product has degree four, giving a determinant of
 * degree at most five when dotted with the linear axial derivative. */
function checkQuadratic(e: BeamGeometry, q: V[]) {
  const coefficients = (i: number) => {
    const a = q[i]!,
      end = diff(q[3 + i]!, a),
      middle = diff(q[6 + i]!, a);
    return [a, blend([end, middle], [-1, 4]), blend([end, middle], [2, -4])];
  };
  const X = coefficients(0),
    Y = coefficients(1),
    Z = coefficients(2);
  const area = Array.from({ length: 5 }, () => [0, 0, 0]);
  for (const i of xyz)
    for (const j of xyz) {
      const t = cross(Y[i]!, Z[j]!);
      for (const k of xyz) area[i + j]![k]! += t[k]!;
    }
  for (const y of [-e.width / 2, e.width / 2])
    for (const z of [-e.height / 2, e.height / 2]) {
      const det = Array<number>(6).fill(0);
      for (const j of [1, 2]) {
        const term = blend([X[j]!, Y[j]!, Z[j]!], [1, y, z]);
        for (const [k, a] of area.entries()) det[j - 1 + k]! += (j * inner(term, a)) / e.length;
      }
      checkDeterminant(det);
    }
}

export function checkBeam(e: BeamGeometry, q: V[]) {
  if (e.interpolation === 'quadratic') return checkQuadratic(e, q);
  // Cubic centerline with linear directors gives a quartic determinant.
  const { length: L, width, height } = e;
  const chord = diff(q[4]!, q[0]!).map((x) => x / L);
  const p = q[1]!,
    r = q[5]!,
    a = q[2]!,
    b = q[3]!;
  const u = diff(q[6]!, a),
    v = diff(q[7]!, b);
  const area = [cross(a, b), blend([cross(u, b), cross(a, v)], [1, 1]), cross(u, v)];
  const linear = blend([chord, p, r], [6, -4, -2]),
    quadratic = blend([chord, p, r], [-6, 3, 3]);
  for (const y of [-width / 2, width / 2])
    for (const z of [-height / 2, height / 2]) {
      const tangent = [blend([p, u, v], [1, y / L, z / L]), linear, quadratic];
      const coeff = Array<number>(5).fill(0);
      for (const i of xyz) for (const j of xyz) coeff[i + j]! += inner(tangent[i]!, area[j]!);
      checkDeterminant(coeff);
    }
}

export function interpolation(e: BeamGeometry, t: number, y: number, z: number) {
  if (e.interpolation === 'quadratic') {
    // Use native 3333 ordering: start, end, midpoint.
    const basis = [(1 - t) * (1 - 2 * t), t * (2 * t - 1), 4 * t * (1 - t)];
    const derivative = [4 * t - 3, 4 * t - 1, 4 - 8 * t].map((d) => d / e.length);
    const row = (x: number) => [x, y * x, z * x];
    return {
      N: basis.flatMap(row),
      derivatives: [
        derivative.flatMap(row),
        basis.flatMap((x) => [0, x, 0]),
        basis.flatMap((x) => [0, 0, x]),
      ],
    };
  }
  const { N, T } = shape(t, e.length);
  const u = 1 - t;
  return {
    N: [N[0]!, N[1]!, u * y, u * z, N[2]!, N[3]!, t * y, t * z],
    derivatives: [
      [T[0]!, T[1]!, -y / e.length, -z / e.length, T[2]!, T[3]!, y / e.length, z / e.length],
      [0, 0, u, 0, 0, 0, t, 0],
      [0, 0, 0, u, 0, 0, 0, t],
    ],
  };
}
