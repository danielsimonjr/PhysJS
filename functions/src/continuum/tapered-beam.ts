// Force-based two-node Timoshenko beam. Interpolate rigidities, line
// inertias and centers, and integrate the complementary energy of an
// equilibrated wrench. The same flexibility gives the shape fields.
import { choFactor, choSolve, multiply, transpose } from '@danielsimonjr/mathts-functions';
import { readValue } from '../world/validate';
import { scalar } from './common';
import {
  matrixBlend,
  matrixCompliance,
  matrixEnd,
  matrixRefine,
  matrixStation,
  frozenFields,
  frozenStiffness,
  fpmRule,
  type FpmBeamElement,
} from './beam-fpm';
import type { BeamSectionProperties } from './frame';
import type { BeamSectionResult } from './timoshenko';

interface Station {
  /** Fully populated sections carry both matrices at the reference line. */
  readonly rigidityMatrix?: number[][];
  readonly massMatrix?: number[][];
  /** EA, GAy, GAz, GJ, EIy, EIz including shear corrections. A pair of
   * zero shear entries denotes omitted shear modes in a Rayleigh beam. */
  readonly rigidity: number[];
  /** Mass and Y,Z inertias per unit length, centroidal unless massMatrix is set. */
  readonly inertia: number[];
  /** Local Y,Z coordinates of elastic and shear centers, respectively. */
  readonly centers: number[];
  /** Local Y,Z coordinates of the mass center in m. */
  readonly massCenter: number[];
  /** Elastic and centroidal inertia axes, in radians from member Y. */
  readonly elasticAngle: number;
  readonly massAngle: number;
  /** Local off-diagonals for transverse shear and bending. */
  readonly coupling: number[];
  /** Signed product per unit length about the same axes as inertia in kg m. */
  readonly massProduct: number;
}

/** Reference section data and six independent elastic modes. */
export interface BeamProfile {
  /** Matrix section interpolation. Omitted for conventional sections. */
  readonly formulation?: 'equilibrated' | 'chrono-10';
  readonly start: Station;
  readonly end: Station;
  /** Maps relative displacement and rotation to the end B wrench. */
  readonly stiffness: number[][];
}

function positiveBlock(name: string, y: number, z: number, h: number) {
  if (!(Math.abs(h) / Math.sqrt(y) / Math.sqrt(z) < 1 - 16 * Number.EPSILON))
    throw new RangeError(name + ' must give a positive definite section tensor');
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
  const value = (
    key: 'elasticAngle' | 'massAngle' | 'massProduct' | 'iyz' | 'shearCoupling',
    fallback = 0
  ) => scalar(key, s[key] === undefined ? fallback : s[key], 'finite');
  const angle = value('elasticAngle'),
    yz = value('iyz'),
    coupling = value('shearCoupling');
  const product = value('massProduct', s.massInertia === undefined ? s.density * yz : 0);
  positiveBlock('iyz', s.iy, s.iz, yz);
  if (s.shearRigidity !== undefined) positiveBlock('shearCoupling', shear[0]!, shear[1]!, coupling);
  positiveBlock('massProduct', rotary[0]!, rotary[1]!, product);
  return {
    elasticAngle: angle,
    massAngle: value('massAngle', angle),
    massProduct: product,
    coupling: [coupling, scalar('bending coupling', -s.young * yz, 'finite')],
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
export function transfer(arm: number, c: number[]) {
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
  if (
    a.rigidityMatrix ||
    a.elasticAngle !== b.elasticAngle ||
    a.coupling.some(Boolean) ||
    b.coupling.some(Boolean)
  )
    return coupledFlexibility(a, b, L, t);
  const K = interpolate(a.rigidity, b.rigidity, t);
  const c = interpolate(a.centers, b.centers, t);
  const va = transfer(t * L, a.centers),
    vb = transfer(0, c);
  const ra = transfer(L, a.centers),
    rb = transfer((1 - t) * L, c);
  if (a.elasticAngle !== 0) {
    // A constant principal orientation preserves the affine transfer
    // and therefore the analytic flexibility integrals.
    const c = Math.cos(a.elasticAngle),
      s = Math.sin(a.elasticAngle);
    for (const B of [va, vb, ra, rb])
      for (const k of [1, 4])
        for (let j = 0; j < 6; j++) {
          const y = B[k]![j]!,
            z = B[k + 1]![j]!;
          B[k]![j] = c * y + s * z;
          B[k + 1]![j] = c * z - s * y;
        }
  }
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
  for (const key of ['elasticAngle', 'massAngle'] as const)
    if (Math.abs(end[key] - start[key]) > 2 * Math.PI)
      throw new RangeError('Subdivide members with more than one turn of ' + key);
  return equilibrated(start, end, L);
}

export function matrixProfile(first: FpmBeamElement, L: number): BeamProfile {
  const last = matrixEnd(first);
  const start = matrixStation(first),
    end = matrixStation(last);
  if (first.formulation === 'chrono-10')
    return {
      start,
      end,
      formulation: first.formulation,
      stiffness: frozenStiffness(start.rigidityMatrix, end.rigidityMatrix, L),
    };
  return { ...equilibrated(start, end, L), formulation: 'equilibrated' };
}

function equilibrated(start: Station, end: Station, L: number): BeamProfile {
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
export function apply(A: number[][], u: ArrayLike<number>) {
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

// Rotate a symmetric Y,Z block into the fixed member axes. The columns
// of the material basis are (cos,sin) and (-sin,cos).
function rotated(y: number, z: number, h: number, angle: number) {
  if (!angle) return [y, z, h];
  const c = Math.cos(angle),
    s = Math.sin(angle);
  return [
    y * c * c + z * s * s - 2 * c * s * h,
    y * s * s + z * c * c + 2 * c * s * h,
    (y - z) * s * c + (c * c - s * s) * h,
  ];
}
function compliance(a: Station, b: Station, t: number, K: number[]) {
  if (a.rigidityMatrix)
    return matrixCompliance(matrixBlend(a.rigidityMatrix, b.rigidityMatrix!, t));
  const C = zeros(6);
  C[0]![0] = 1 / K[0]!;
  C[3]![3] = 1 / K[3]!;
  const angle = a.elasticAngle + t * (b.elasticAngle - a.elasticAngle);
  for (const [p, k] of [1, 4].entries()) {
    const y = K[k]!,
      z = K[k + 1]!;
    if (!y) continue;
    // Invert by scaling each row and column with its diagonal root.
    const h = (1 - t) * a.coupling[p]! + t * b.coupling[p]!;
    const r = h / Math.sqrt(y) / Math.sqrt(z);
    const factor = 1 / (1 - r * r);
    if (!(factor > 0 && Number.isFinite(factor)))
      throw new RangeError('Singular beam section tensor');
    const Q = rotated(factor / y, factor / z, (-r * factor) / Math.sqrt(y) / Math.sqrt(z), angle);
    C[k]![k] = Q[0]!;
    C[k + 1]![k + 1] = Q[1]!;
    C[k]![k + 1] = C[k + 1]![k] = Q[2]!;
  }
  return C;
}

// Refine for material rotation and for stiffness changes. In addition to
// comparing the diagonal terms, bound the stiffness ratio along *every*
// direction of each coupled block via 2A-B and 2B-A positive semidefinite.
export function sectionRule(
  start: Station,
  end: Station,
  upper: number,
  mass: boolean,
  sample: (t: number, weight: number) => void
) {
  const turn = Math.max(
    Math.abs(end.elasticAngle - start.elasticAngle),
    mass ? Math.abs(end.massAngle - start.massAngle) : 0
  );
  function refine(a: number, b: number) {
    if (start.rigidityMatrix) {
      const A = start.rigidityMatrix,
        B = end.rigidityMatrix!;
      return matrixRefine(matrixBlend(A, B, a), matrixBlend(A, B, b));
    }
    if ((b - a) * turn > Math.PI / 4) return true;
    const left = interpolate(start.rigidity, end.rigidity, a);
    const right = interpolate(start.rigidity, end.rigidity, b);
    if (left.some((k, i) => k > 2 * right[i]! || right[i]! > 2 * k)) return true;
    for (const [j, k] of [1, 4].entries()) {
      const h = start.coupling[j]!,
        q = end.coupling[j]!;
      if (!h && !q) continue;
      const ha = (1 - a) * h + a * q,
        hb = (1 - b) * h + b * q;
      const exceeds = (A: number[], B: number[], x: number, y: number) =>
        Math.abs(2 * x - y) > Math.sqrt(2 * A[k]! - B[k]!) * Math.sqrt(2 * A[k + 1]! - B[k + 1]!);
      if (exceeds(left, right, ha, hb) || exceeds(right, left, hb, ha)) return true;
    }
    return false;
  }
  function integrate(a: number, b: number, depth: number) {
    const mid = 0.5 * (a + b);
    if (refine(a, b)) {
      if (depth >= 52 || mid === a || mid === b) throw new RangeError('Unresolved beam taper');
      integrate(a, mid, depth + 1);
      integrate(mid, b, depth + 1);
      return;
    }
    for (const [g, w] of gauss)
      for (const sign of [-1, 1]) sample(mid + sign * 0.5 * (b - a) * g, 0.5 * (b - a) * w);
  }
  if (upper) integrate(0, upper, 0);
}

// General rotating or coupled sections use the same virtual-work
// flexibility integral, now with full transverse and bending blocks.
function coupledFlexibility(a: Station, b: Station, L: number, t: number) {
  const H = zeros(6);
  sectionRule(a, b, t, false, (x, w) => {
    const centers = interpolate(a.centers, b.centers, x);
    const virtual = transfer((t - x) * L, centers),
      real = transfer((1 - x) * L, centers);
    const C = compliance(a, b, x, interpolate(a.rigidity, b.rigidity, x));
    for (let k = 0; k < 6; k++)
      for (let l = 0; l < 6; l++) {
        const scale = L * w * C[k]![l]!;
        if (!scale) continue;
        for (let i = 0; i < 6; i++) {
          const v = scale * virtual[k]![i]!;
          if (v) for (let j = 0; j < 6; j++) H[i]![j]! += v * real[l]![j]!;
        }
      }
  });
  return H;
}

function inertiaAt(a: Station, b: Station, t: number) {
  const I = interpolate(a.inertia, b.inertia, t);
  const angle = a.massAngle + t * (b.massAngle - a.massAngle);
  const product = (1 - t) * a.massProduct + t * b.massProduct;
  return [I[0]!, ...rotated(I[1]!, I[2]!, -product, angle)];
}

/** Interpolate all six reference-line coordinates before applying mass
 * or load offsets. Used also by the independent C1 torsion field. */
export function profileShapes(
  profile: BeamProfile,
  L: number,
  t: number,
  actions = multiply(profile.stiffness, deformation(L)) as number[][]
) {
  const { start, end } = profile;
  const N = (
    profile.formulation === 'chrono-10'
      ? multiply(
          frozenFields(matrixBlend(start.rigidityMatrix!, end.rigidityMatrix!, t), L, t).N,
          deformation(L)
        )
      : multiply(flexibility(start, end, L, t), actions)
  ) as number[][];
  // Superpose rigid motion at A.
  for (let i = 0; i < 6; i++) N[i]![i]! += 1;
  N[1]![5]! += t * L;
  N[2]![4]! -= t * L;
  return N;
}

export function matrixShapes(profile: BeamProfile, L: number, t: number) {
  if (!(Number.isFinite(t) && t >= 0 && t <= 1))
    throw new RangeError('Expected beam section parameter in [0,1]');
  const { start, end } = profile;
  const C = matrixBlend(start.rigidityMatrix!, end.rigidityMatrix!, t);
  const M = matrixBlend(start.massMatrix!, end.massMatrix!, t);
  const D = deformation(L);
  const strain =
    profile.formulation === 'chrono-10'
      ? frozenFields(C, L, t).B
      : multiply(
          matrixCompliance(C),
          multiply(transfer((1 - t) * L, start.centers), profile.stiffness)
        );
  const B = multiply(strain, D) as number[][];
  const N = profileShapes(profile, L, t);
  if (![N, B].every((A) => A.every((row) => row.every(Number.isFinite))))
    throw new RangeError('Non-finite beam interpolation');
  return { shape: N, strain: B, rigidityMatrix: C, massMatrix: M };
}

export function massRule(profile: BeamProfile, accumulate: (t: number, w: number) => void) {
  const { start, end } = profile;
  if (profile.formulation === 'chrono-10') {
    for (const [x, w] of fpmRule) accumulate((1 + x) / 2, w / 2);
  } else sectionRule(start, end, 1, true, accumulate);
}

export function profileMatrices(
  profile: BeamProfile,
  L: number,
  factors?: readonly [number[], number[]]
) {
  const { start, end } = profile;
  const D = deformation(L);
  const actions = multiply(profile.stiffness, D) as number[][];
  const stiffness = multiply(transpose(D), actions) as number[][];
  const mass = zeros(12);
  const damping = factors ? zeros(12) : undefined;
  function accumulate(t: number, w: number) {
    const fields = damping ? matrixShapes(profile, L, t) : undefined;
    const N = fields?.shape ?? profileShapes(profile, L, t, actions);
    if (fields && factors && damping) {
      const b = interpolate(factors[0], factors[1], t);
      const rate = fields.strain.map((row, i) => row.map((x) => x * b[i]!));
      const term = multiply(transpose(rate), multiply(fields.rigidityMatrix, rate)) as number[][];
      for (let i = 0; i < 12; i++)
        for (let j = 0; j <= i; j++) damping[j]![i] = damping[i]![j]! += w * L * term[i]![j]!;
    }
    if (start.massMatrix) {
      const M = matrixBlend(start.massMatrix, end.massMatrix!, t);
      const term = multiply(transpose(N), multiply(M, N)) as number[][];
      for (let i = 0; i < 12; i++)
        for (let j = 0; j <= i; j++) mass[i]![j]! += w * L * term[i]![j]!;
      return;
    }
    // The velocity of the mass center is v + omega x (0,my,mz).
    // Shift the translational shapes before forming the kinetic energy.
    const r = interpolate(start.massCenter, end.massCenter, t);
    for (let i = 0; i < 12; i++) {
      N[0]![i]! += r[1]! * N[4]![i]! - r[0]! * N[5]![i]!;
      N[1]![i]! -= r[1]! * N[3]![i]!;
      N[2]![i]! += r[0]! * N[3]![i]!;
    }
    const I = inertiaAt(start, end, t);
    const m = I[0]!,
      y = I[1]!,
      z = I[2]!;
    for (const [k, rho] of [m, m, m, y + z, y, z].entries()) {
      const row = N[k]!,
        weight = w * L * rho;
      for (let i = 0; i < 12; i++)
        for (let j = 0; j <= i; j++) mass[i]![j]! += weight * row[i]! * row[j]!;
    }
    if (I[3])
      for (let i = 0; i < 12; i++)
        for (let j = 0; j <= i; j++)
          mass[i]![j]! += w * L * I[3] * (N[4]![i]! * N[5]![j]! + N[5]![i]! * N[4]![j]!);
  }
  massRule(profile, accumulate);
  for (let i = 0; i < 12; i++) for (let j = 0; j < i; j++) mass[j]![i] = mass[i]![j]!;
  return { mass, stiffness, damping };
}

/** Integrate each endpoint's linear share of mass and rotary inertia.
 * Endpoint sampling preserves line mass, but can miss rotary variation. */
export function profileLump(
  { start, end }: BeamProfile,
  L: number,
  side: number,
  endpoint: boolean
) {
  if (endpoint || start.massAngle === end.massAngle)
    return inertiaAt(start, end, endpoint ? side : (side + 1) / 3).map((x) => 0.5 * L * x);
  const lump = [0, 0, 0, 0];
  sectionRule(start, end, 1, true, (t, w) => {
    const weight = w * L * (side === 0 ? 1 - t : t);
    for (const [k, v] of inertiaAt(start, end, t).entries()) lump[k]! += weight * v;
  });
  return lump;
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
  if (start.massMatrix) {
    // Reference-line rotary terms already include the parallel-axis
    // contribution. Interpolate first moments, not centroid coordinates.
    const M = matrixBlend(start.massMatrix, end.massMatrix!, endpoint ? side : (side + 1) / 3);
    for (let i = 0; i < 3; i++)
      first[3 * node + i]! += 0.5 * L * (-basis[1]![i]! * M[0]![5]! + basis[2]![i]! * M[0]![4]!);
    return;
  }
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
  if (profile.formulation) {
    const { shape, strain, rigidityMatrix } = matrixShapes(profile, L, t);
    const q = apply(shape, u);
    const e = apply(strain, u);
    const wrench = apply(rigidityMatrix, e);
    return sectionResponse(
      origin,
      axes,
      L,
      t,
      q,
      e,
      wrench,
      e.slice(0, 3),
      wrench.slice(0, 3),
      wrench.slice(3)
    );
  }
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
  const e = apply(compliance(start, end, t, K), actions);
  const strain = [
    e[0]! - c[1]! * e[4]! + c[0]! * e[5]!,
    e[1]! + c[3]! * e[3]!,
    e[2]! - c[2]! * e[3]!,
  ];
  const moment = [p[3]!, p[4]! - arm * p[2]!, p[5]! + arm * p[1]!];
  return sectionResponse(origin, axes, L, t, q, e, actions, strain, p.slice(0, 3), moment);
}

export function sectionResponse(
  origin: readonly number[],
  axes: readonly (readonly number[])[],
  L: number,
  t: number,
  q: number[],
  e: number[],
  actions: number[],
  strain: number[],
  force: number[],
  moment: number[]
): BeamSectionResult {
  const elasticDensity = 0.5 * actions.reduce((s, v, i) => s + v * e[i]!, 0);
  const shearDensity = 0.5 * (actions[1]! * e[1]! + actions[2]! * e[2]!);
  const position = origin.map(
    (x, i) => x + axes[0]![i]! * (L * t + q[0]!) + axes[1]![i]! * q[1]! + axes[2]![i]! * q[2]!
  );
  if (
    ![...q, ...position, ...strain, ...force, ...moment, ...e, elasticDensity, shearDensity].every(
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
    force,
    moment,
    elasticDensity,
    shearDensity,
  };
}
