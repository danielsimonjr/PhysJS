import type { DistributedInertia } from './spline-inertia';
import { quaternionRotate } from '@danielsimonjr/mathts-functions';
import { readValue } from '../world/validate';
import { fields, scalar } from './common';
import { roots, inner } from './shell-distance';
import { InvalidDeformation } from './nonlinear';

/** An open clamped B-spline through the element's control net. */
export interface BeamSpline {
  /** Quadratic, cubic or quartic. */
  readonly degree: 2 | 3 | 4;
  /** Full knot sequence. Omit for uniform, unit-domain knot spacing. */
  readonly knots?: readonly number[];
  /** One scalar-first unit quaternion per control point. Rotates the
   * common chord/up reference basis in world coordinates. */
  readonly referenceRotations?: readonly (readonly number[])[];
  /** Gauss stations per span. Reduced uses degree, full uses degree+1. */
  readonly integration?: 'reduced' | 'full';
  /** Default cumulative interpolation preserves continuity across spans.
   * 'span-log' uses the first active control as in Chrono 10. */
  readonly rotationRule?: 'cumulative' | 'span-log';
  /** Row sums of the integrated mass by default. Equal divides each span
   * among its active controls as in the lumped native model. Consistent
   * integrates the velocity field including control couplings. */
  readonly massRule?: 'integrated' | 'equal' | 'consistent';
}

export interface SplineShape {
  t: number;
  basis: number[];
  /** Derivative with respect to reference arc length. */
  gradient: number[];
  /** Quadrature weight including the line Jacobian, in metres. */
  weight: number;
  /** Reference arc length derivative ds/dt in metres. */
  jacobian: number;
}

export interface SplineSpan {
  /** Source member in options.elements. */
  member: number;
  degree: number;
  /** Parametric interval in the original knot vector. */
  interval: number[];
  /** Coefficients for the local power basis on [0,1]. */
  polynomials: number[][];
  points: number[][];
  rotations: number[][];
  rotationRule: 'cumulative' | 'span-log';
  stations: SplineShape[];
  reference: number[][];
  /** Independent full quadrature for distributed inertia. */
  consistent?: DistributedInertia;
}

export const quadrature = [
  [
    [0.21132486540518713, 0.5],
    [0.7886751345948129, 0.5],
  ],
  [
    [0.1127016653792583, 5 / 18],
    [0.5, 4 / 9],
    [0.8872983346207417, 5 / 18],
  ],
  [
    [0.06943184420297371, 0.17392742256872692],
    [0.33000947820757187, 0.32607257743127305],
    [0.6699905217924281, 0.32607257743127305],
    [0.9305681557970262, 0.17392742256872692],
  ],
  [
    [0.046910077030668, 0.11846344252809456],
    [0.23076534494715845, 0.23931433524968324],
    [0.5, 64 / 225],
    [0.7692346550528415, 0.23931433524968324],
    [0.953089922969332, 0.11846344252809456],
  ],
] as const;

// Restrict the Cox–de Boor recursion to the chosen non-empty interval.
// Work in normalized span coordinates even for nonuniform knots.
function polynomials(p: number, knots: number[], k: number) {
  const u = knots[k]!,
    du = knots[k + 1]! - u;
  let P = [[1]];
  for (let d = 1; d <= p; d++) {
    const next = Array.from({ length: d + 1 }, () => new Array<number>(d + 1).fill(0));
    for (const [j, a] of P.entries()) {
      const i = k - d + 1 + j;
      const h = knots[i + d]! - knots[i]!;
      for (const [l, x] of a.entries()) {
        next[j]![l]! += x * ((knots[i + d]! - u) / h);
        next[j]![l + 1]! -= x * (du / h);
        next[j + 1]![l]! += x * ((u - knots[i]!) / h);
        next[j + 1]![l + 1]! += x * (du / h);
      }
    }
    P = next;
  }
  return P;
}

const xyz = [0, 1, 2];
export function weighted(shape: number[], points: number[][]) {
  return xyz.map((k) => shape.reduce((s, x, i) => s + x * points[i]![k]!, 0));
}
const relative = (points: number[][]) => points.map((v) => v.map((x, k) => x - points[0]![k]!));

// Check for a collapsed tangent anywhere on the interval. Its squared
// norm is a polynomial through degree six, including on a curved span.
export function regular(P: number[][], points: number[][]) {
  const d = relative(points);
  const coeff = P.slice(1).map((_, i) =>
    weighted(
      P.map((p) => (i + 1) * p[i + 1]!),
      d
    )
  );
  const square = new Array<number>(2 * coeff.length - 1).fill(0);
  for (const [i, a] of coeff.entries())
    for (const [j, b] of coeff.entries()) square[i + j]! += inner(a, b);
  const scale = Math.max(...coeff.flat().map(Math.abs));
  for (const t of [0, ...roots(square.slice(1).map((x, i) => (i + 1) * x)), 1]) {
    const tangent = weighted(
      coeff.map((_, i) => t ** i),
      coeff
    );
    if (!(Math.hypot(...tangent) > 1e-12 * scale))
      throw new InvalidDeformation('Collapsed spline tangent');
  }
}

export function splineShape(span: SplineSpan, t: number, w = 0): SplineShape {
  const basis: number[] = [],
    d: number[] = [];
  for (const row of span.polynomials) {
    let v = 0,
      g = 0;
    for (let j = row.length - 1; j >= 0; j--) {
      g = g * t + v;
      v = v * t + row[j]!;
    }
    basis.push(v);
    d.push(g);
  }
  // Enforce partition of unity and zero derivative of a translation.
  basis[0] = 1 - basis.slice(1).reduce((s, x) => s + x, 0);
  d[0] = -d.slice(1).reduce((s, x) => s + x, 0);
  const J = scalar('spline Jacobian', Math.hypot(...weighted(d, relative(span.points))));
  return { t, basis, gradient: d.map((x) => x / J), weight: w * J, jacobian: J };
}

export function splineSpans(
  input: BeamSpline,
  ids: readonly number[],
  points: number[][],
  member: number
) {
  fields('spline', input, [
    'degree',
    'knots',
    'referenceRotations',
    'integration',
    'massRule',
    'rotationRule',
  ]);
  const {
    degree: p,
    referenceRotations: q,
    integration = 'reduced',
    massRule = 'integrated',
    rotationRule = 'cumulative',
  } = input;
  if (![2, 3, 4].includes(p)) throw new RangeError('Expected spline degree 2, 3 or 4');
  if (integration !== 'reduced' && integration !== 'full')
    throw new RangeError('Invalid spline integration');
  if (massRule !== 'integrated' && massRule !== 'equal' && massRule !== 'consistent')
    throw new RangeError('Invalid spline massRule');
  if (rotationRule !== 'cumulative' && rotationRule !== 'span-log')
    throw new RangeError('Invalid spline rotationRule');
  if (
    !Array.isArray(ids) ||
    ids.length <= p ||
    new Set(ids).size !== ids.length ||
    !Array.from(ids).every((i) => Number.isInteger(i) && i >= 0 && i < points.length)
  )
    throw new RangeError('Expected distinct, valid spline control nodes');
  const n = ids.length;
  if (q !== undefined && (!Array.isArray(q) || q.length !== n))
    throw new RangeError('Expected one reference rotation per spline control');
  const rotations = ids.map((_, i) => {
    if (q === undefined) return [1, 0, 0, 0];
    const a = readValue('spline reference rotation', q[i], { components: 4, rule: 'finite' });
    const L = Math.hypot(...a);
    if (Math.abs(L - 1) > 1e-10) throw new RangeError('Expected a unit reference rotation');
    return a.map((x) => x / L);
  });
  const knots =
    input.knots === undefined
      ? Array.from({ length: n + p + 1 }, (_, i) => Math.max(0, Math.min(1, (i - p) / (n - p))))
      : readValue('spline knots', input.knots, { components: n + p + 1, rule: 'finite' });
  const a = knots[0]!,
    b = knots[n + p]!;
  if (
    !(b > a) ||
    !Number.isFinite(b - a) ||
    knots.some((u, i) =>
      i <= p
        ? u !== a
        : i >= n
          ? u !== b
          : u <= a || u >= b || u < knots[i - 1]! || u === knots[i - p]!
    )
  )
    throw new RangeError(
      'Expected nondecreasing open clamped knots with interior multiplicity <= degree'
    );
  const spans = [];
  const rule = quadrature[p - 2 + (integration === 'full' ? 1 : 0)]!;
  for (let k = p; k < n; k++) {
    if (knots[k] === knots[k + 1]) continue;
    const nodes = ids.slice(k - p, k + 1);
    const span: SplineSpan = {
      degree: p,
      member,
      interval: [knots[k]!, knots[k + 1]!],
      rotationRule,
      polynomials: polynomials(p, knots, k),
      points: nodes.map((i) => points[i]!),
      rotations: rotations.slice(k - p, k + 1),
      stations: [],
      reference: [],
    };
    regular(span.polynomials, span.points);
    span.stations = rule.map(([t, w]) => splineShape(span, t, w));
    const length = scalar(
      'spline length',
      span.stations.reduce((s, x) => s + x.weight, 0)
    );
    // Integrate products of degree-p basis functions using at least
    // p+1 points even for reduced stiffness. Otherwise a one-span
    // member has a singular mass matrix before applying constraints.
    const massPoints =
      massRule === 'consistent'
        ? quadrature[p - 1]!.map(([t, w]) => splineShape(span, t, w))
        : undefined;
    const shares = nodes.map((_, j) =>
      scalar(
        'spline mass weight',
        massRule === 'equal'
          ? length / (p + 1)
          : (massPoints ?? span.stations).reduce((s, x) => s + x.weight * x.basis[j]!, 0)
      )
    );
    spans.push({ span, nodes, length, shares, massPoints });
  }
  return spans;
}

export function splineMass(
  ids: readonly number[],
  s: SplineSpan,
  shares: number[],
  axes: number[][],
  density: number,
  area: number,
  iy: number,
  iz: number,
  mass: Float64Array,
  products: Float64Array
) {
  for (const [j, i] of ids.entries()) {
    const frame = axes.map((v) => quaternionRotate(s.rotations[j]!, v));
    const m = density * shares[j]!;
    for (const k of xyz) {
      mass[6 * i + k]! += m * area;
      for (const [r, I] of [iy + iz, iy, iz].entries()) {
        const a = frame[r]!;
        mass[6 * i + 3 + k]! += m * I * a[k]! * a[k]!;
        products[3 * i + k]! += m * I * a[k]! * a[(k + 1) % 3]!;
      }
    }
  }
}
