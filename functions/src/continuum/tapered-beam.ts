// Force-based two-node Timoshenko beam. Interpolate rigidities, line
// inertias and centers, and integrate the complementary energy of an
// equilibrated wrench exactly. The same flexibility gives the shape fields.
import { choFactor, choSolve, multiply, transpose } from '@danielsimonjr/mathts-functions';
import { readValue } from '../world/validate';
import { scalar } from './common';
import type { BeamSectionProperties } from './frame';
import type { BeamSectionResult } from './timoshenko';

interface Station {
  /** EA, GAy, GAz, GJ, EIy, EIz including shear corrections. A pair of
   * zero shear entries denotes omitted shear modes in a Rayleigh beam. */
  readonly rigidity: number[];
  /** Mass and centroidal Y,Z inertias per unit length. */
  readonly inertia: number[];
  /** Local Y,Z coordinates of elastic and shear centers, respectively. */
  readonly centers: number[];
  /** Local Y,Z coordinates of the mass center in m. */
  readonly massCenter: number[];
}

/** Reference section data and six independent elastic modes. */
export interface BeamProfile {
  readonly start: Station;
  readonly end: Station;
  /** Maps relative displacement and rotation to the end B wrench. */
  readonly stiffness: number[][];
}

function station(s: BeamSectionProperties) {
  const pair = (key: 'elasticCenter' | 'shearCenter' | 'massCenter') =>
    s[key] === undefined ? [0, 0] : readValue(key, s[key], { components: 2, rule: 'finite' });
  const shear =
    s.shearRigidity === undefined
      ? [0, 0]
      : readValue('shearRigidity', s.shearRigidity, { components: 2, rule: 'positive' });
  const rotary =
    s.massInertia === undefined
      ? [s.iy, s.iz].map((v) => scalar('beam line inertia', s.density * v))
      : readValue('massInertia', s.massInertia, { components: 2, rule: 'positive' });
  return {
    rigidity: [s.young * s.area, ...shear, s.shear * s.torsion, s.young * s.iy, s.young * s.iz].map(
      (v, i) => (i === 1 || i === 2 ? v : scalar('beam rigidity', v))
    ),
    inertia: [scalar('beam line mass', s.area * s.density), ...rotary],
    massCenter: pair('massCenter'),
    centers: [...pair('elasticCenter'), ...pair('shearCenter')],
  };
}
function interpolate(a: number[], b: number[], t: number) {
  return a.map((x, i) => (1 - t) * x + t * b[i]!);
}

// Convert an end wrench to the axial and bending actions about the
// elastic center and the torsion about the shear center at a cut.
function transfer(arm: number, c: number[]) {
  return [
    [1, 0, 0, 0, 0, 0],
    [0, 1, 0, 0, 0, 0],
    [0, 0, 1, 0, 0, 0],
    [0, c[3]!, -c[2]!, 1, 0, 0],
    [-c[1]!, 0, -arm, 0, 1, 0],
    [c[0]!, arm, 0, 0, 0, 1],
  ];
}

// Integrals on [0,1] of [(1-u)^2, u(1-u), u^2] divided by a+(b-a)u.
// Start at the stiffer end to avoid overflowing the ratio. Near a=b
// use the geometric series for each monomial moment.
function weights(a: number, b: number) {
  if (b > a) return moments(b, a).reverse();
  return moments(a, b);
}
function moments(a: number, b: number) {
  const r = (b - a) / a;
  let f0 = 0,
    f1 = 0,
    f2 = 0;
  if (Math.abs(r) < 0.2) {
    let power = 1;
    for (let j = 0; j < 24; j++) {
      f0 += power / (j + 1);
      f1 += power / (j + 2);
      f2 += power / (j + 3);
      power *= -r;
    }
  } else {
    f0 = (r < -0.9 ? Math.log(b) - Math.log(a) : Math.log1p(r)) / r;
    f1 = (1 - f0) / r;
    f2 = (0.5 - f1) / r;
  }
  return [(f0 - 2 * f1 + f2) / a, (f1 - f2) / a, f2 / a];
}
const zeros = (n: number, m = n) => Array.from({ length: n }, () => new Array<number>(m).fill(0));

// Displacement at x=tL due to unit actions at B, with A clamped.
// Virtual end loads at the cut have a shorter arm than the real loads.
function flexibility(a: Station, b: Station, L: number, t: number) {
  const K = interpolate(a.rigidity, b.rigidity, t);
  const c = interpolate(a.centers, b.centers, t);
  const va = transfer(t * L, a.centers),
    vb = transfer(0, c);
  const ra = transfer(L, a.centers),
    rb = transfer((1 - t) * L, c);
  const H = zeros(6);
  for (let k = 0; k < 6; k++) {
    if (a.rigidity[k] === 0) continue; // No complementary shear work for rigid shear.
    const w = weights(a.rigidity[k]!, K[k]!);
    for (let i = 0; i < 6; i++) {
      const p = va[k]![i]!,
        q = vb[k]![i]!;
      if (!p && !q) continue;
      const left = t * L * (p * w[0]! + q * w[1]!);
      const right = t * L * (p * w[1]! + q * w[2]!);
      for (let j = 0; j < 6; j++) H[i]![j]! += left * ra[k]![j]! + right * rb[k]![j]!;
    }
  }
  return H;
}

export function beamProfile(
  first: BeamSectionProperties,
  last: BeamSectionProperties,
  L: number
): BeamProfile {
  if ((first.shearRigidity === undefined) !== (last.shearRigidity === undefined))
    throw new RangeError('Both ends must define shearRigidity');
  const start = station(first),
    end = station(last);
  const H = flexibility(start, end, L, 1);
  // Equilibrate forces and moments before the SPD inverse.
  const d = H.map((row, i) => Math.sqrt(scalar('beam flexibility', row[i])));
  const factor = choFactor(H.map((row, i) => row.map((x, j) => x / d[i]! / d[j]!)));
  const inverse = H.map((row, i) =>
    choSolve(
      factor,
      row.map((_, j) => Number(i === j))
    )
  );
  const stiffness = inverse.map((row, i) =>
    row.map((x, j) =>
      scalar('beam stiffness', (0.5 * x + 0.5 * inverse[j]![i]!) / d[i]! / d[j]!, 'finite')
    )
  );
  return { start, end, stiffness };
}

// Six independent deformations relative to the rigid motion of end A.
function deformation(L: number) {
  const D = zeros(6, 12);
  for (let i = 0; i < 6; i++) {
    D[i]![i] = -1;
    D[i]![i + 6] = 1;
  }
  D[1]![5] = -L;
  D[2]![4] = L;
  return D;
}
function apply(A: number[][], u: ArrayLike<number>) {
  return A.map((row) => row.reduce((sum, x, j) => sum + x * u[j]!, 0));
}

// 8-point Gauss-Legendre, positive half. The flexibility and hence
// the shape functions can contain logarithms for varying sections.
const gauss = [
  [0.1834346424956498, 0.362683783378362],
  [0.525532409916329, 0.3137066458778873],
  [0.7966664774136267, 0.2223810344533745],
  [0.9602898564975363, 0.1012285362903763],
] as const;

export function profileMatrices(profile: BeamProfile, L: number) {
  const { start, end } = profile;
  const D = deformation(L);
  const actions = multiply(profile.stiffness, D) as number[][];
  const stiffness = multiply(transpose(D), actions) as number[][];
  const mass = zeros(12);
  function integrate(a: number, b: number) {
    const left = interpolate(start.rigidity, end.rigidity, a),
      right = interpolate(start.rigidity, end.rigidity, b);
    const mid = 0.5 * (a + b);
    if (left.some((k, i) => k > 2 * right[i]! || right[i]! > 2 * k)) {
      if (mid === a || mid === b) throw new RangeError('Unresolved beam taper');
      integrate(a, mid);
      integrate(mid, b);
      return;
    }
    for (const [g, w] of gauss)
      for (const sign of [-1, 1]) {
        const t = mid + sign * 0.5 * (b - a) * g;
        const N = multiply(flexibility(start, end, L, t), actions) as number[][];
        // Superpose rigid motion at A.
        for (let i = 0; i < 6; i++) N[i]![i]! += 1;
        N[1]![5]! += t * L;
        N[2]![4]! -= t * L;
        // The velocity of the mass center is v + omega x (0,my,mz).
        // Shift the translational shapes before forming the kinetic energy.
        const r = interpolate(start.massCenter, end.massCenter, t);
        for (let i = 0; i < 12; i++) {
          N[0]![i]! += r[1]! * N[4]![i]! - r[0]! * N[5]![i]!;
          N[1]![i]! -= r[1]! * N[3]![i]!;
          N[2]![i]! += r[0]! * N[3]![i]!;
        }
        const I = interpolate(start.inertia, end.inertia, t);
        const m = I[0]!,
          y = I[1]!,
          z = I[2]!;
        for (const [k, rho] of [m, m, m, y + z, y, z].entries()) {
          const row = N[k]!,
            weight = 0.5 * (b - a) * w * L * rho;
          for (let i = 0; i < 12; i++)
            for (let j = 0; j <= i; j++) mass[i]![j]! += weight * row[i]! * row[j]!;
        }
      }
  }
  integrate(0, 1);
  for (let i = 0; i < 12; i++) for (let j = 0; j < i; j++) mass[j]![i] = mass[i]![j]!;
  return { mass, stiffness };
}

/** Integrate each endpoint's linear share of mass and rotary inertia.
 * Optional endpoint quadrature preserves only the total. */
export function profileLump(
  { start, end }: BeamProfile,
  L: number,
  side: number,
  endpoint: boolean
) {
  const I = interpolate(start.inertia, end.inertia, endpoint ? side : (side + 1) / 3);
  return I.map((x) => 0.5 * L * x);
}

/** First moments and parallel-axis terms for the lumped spatial model.
 * Three-point quadrature integrates the degree-four products N_i mu r r^T. */
export function addOffsetInertia(
  profile: BeamProfile,
  L: number,
  side: number,
  endpoint: boolean,
  basis: number[][],
  node: number,
  mass: Float64Array,
  products: Float64Array,
  first: Float64Array
) {
  const { start, end } = profile;
  function accumulate(t: number, w: number) {
    const dm = w * L * ((1 - t) * start.inertia[0]! + t * end.inertia[0]!);
    const c = interpolate(start.massCenter, end.massCenter, t);
    const r = basis[1]!.map((v, i) => v * c[0]! + basis[2]![i]! * c[1]!);
    for (let i = 0; i < 3; i++) {
      const j = (i + 1) % 3;
      first[3 * node + i]! += dm * r[i]!;
      mass[6 * node + 3 + i]! += dm * (r[j]! ** 2 + r[(i + 2) % 3]! ** 2);
      products[3 * node + i]! -= dm * r[i]! * r[j]!;
    }
  }
  if (endpoint) accumulate(side, 0.5);
  else {
    const a = Math.sqrt(3 / 20);
    for (const t of [0.5 - a, 0.5 + a]) accumulate(t, (5 / 18) * (side === 0 ? 1 - t : t));
    accumulate(0.5, 2 / 9);
  }
}

export function profileSection(
  profile: BeamProfile,
  t: number,
  L: number,
  origin: readonly number[],
  axes: readonly (readonly number[])[],
  u: ArrayLike<number>
): BeamSectionResult {
  if (!(Number.isFinite(t) && t >= 0 && t <= 1))
    throw new RangeError('Expected beam section parameter in [0,1]');
  const { start, end } = profile;
  const p = apply(profile.stiffness, apply(deformation(L), u));
  const q = apply(flexibility(start, end, L, t), p);
  for (let i = 0; i < 6; i++) q[i]! += u[i]!;
  q[1]! += t * L * u[5]!;
  q[2]! -= t * L * u[4]!;
  if (t === 1) for (let i = 0; i < 6; i++) q[i] = u[i + 6]!;
  const c = interpolate(start.centers, end.centers, t);
  const K = interpolate(start.rigidity, end.rigidity, t);
  const arm = (1 - t) * L;
  const actions = apply(transfer(arm, c), p);
  const e = actions.map((v, i) => (K[i] === 0 ? 0 : v / K[i]!));
  const strain = [
    e[0]! - c[1]! * e[4]! + c[0]! * e[5]!,
    e[1]! + c[3]! * e[3]!,
    e[2]! - c[2]! * e[3]!,
  ];
  const moment = [p[3]!, p[4]! - arm * p[2]!, p[5]! + arm * p[1]!];
  const elasticDensity = 0.5 * actions.reduce((s, v, i) => s + v * e[i]!, 0);
  const shearDensity = 0.5 * (actions[1]! * e[1]! + actions[2]! * e[2]!);
  const position = origin.map(
    (x, i) => x + axes[0]![i]! * (L * t + q[0]!) + axes[1]![i]! * q[1]! + axes[2]![i]! * q[2]!
  );
  if (
    ![...q, ...position, ...strain, ...p, ...moment, ...e, elasticDensity, shearDensity].every(
      Number.isFinite
    )
  )
    throw new RangeError('Non-finite beam section');
  return {
    position,
    displacement: q.slice(0, 3),
    rotation: q.slice(3),
    strain,
    curvature: e.slice(3),
    force: p.slice(0, 3),
    moment,
    elasticDensity,
    shearDensity,
  };
}
