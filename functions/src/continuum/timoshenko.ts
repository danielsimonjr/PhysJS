/** Homogeneous two-node Timoshenko interpolation. A constant shear
 * strain and a linearly varying bending moment satisfy equilibrium
 * for an unloaded span. Section rotations and centerline slopes differ. */
import { scalar } from './common';
import type { BeamElement, FrameBeamElement } from './frame';

/** Both directions use the local Y,Z translation order. */
export interface BeamShear {
  /** Effective shear stiffnesses including the shear correction, N. */
  readonly rigidity: readonly number[];
  /** Fraction of chord mismatch accommodated by bending, 1/(1 + phi). */
  readonly bendingFraction: readonly number[];
  /** Complement evaluated independently to preserve very small strains. */
  readonly shearFraction: readonly number[];
}

export function beamShear(beam: BeamElement, L: number): BeamShear | undefined {
  const values = beam.shearRigidity;
  if (values === undefined) return;
  if (!Array.isArray(values) || values.length !== 2)
    throw new RangeError('Expected shearRigidity along local Y and Z');
  const rigidity = Array.from(values, (x) => scalar('shearRigidity', x));
  const phi = [beam.iz, beam.iy].map((I, k) =>
    scalar('beam shear parameter', (12 * ((beam.young * I) / L)) / L / rigidity[k]!)
  );
  return {
    rigidity,
    bendingFraction: phi.map((x) => 1 / (1 + x)),
    shearFraction: phi.map((x) => x / (1 + x)),
  };
}

// Transverse displacement and independent section rotation shapes for
// [wA,thetaA,wB,thetaB]. Positive rotation about Y reduces the Z slope.
function shapes(t: number, L: number, sign: number, lambda: number) {
  const a = t + lambda * t * (1 - t) * (2 * t - 1);
  const b = 6 * lambda * t * (1 - t);
  const p = sign * L;
  return {
    w: [1 - a, p * (t - 0.5 * t * t - 0.5 * a), a, 0.5 * p * (t * t - a)],
    theta: [-b / p, 1 - t - 0.5 * b, b / p, t - 0.5 * b],
  };
}

/** Prismatic reference-line interpolation for consistent line loads. */
export function linearBeamShapes(t: number, L: number, shear?: BeamShear) {
  const N = Array.from({ length: 6 }, () => Array<number>(12).fill(0));
  for (const j of [0, 3]) {
    N[j]![j] = 1 - t;
    N[j]![j + 6] = t;
  }
  for (const [k, sign] of [1, -1].entries()) {
    const y = 1 + k,
      z = 5 - k;
    const { w, theta } = shapes(t, L, sign, shear?.bendingFraction[k] ?? 1);
    for (const [j, i] of [y, z, y + 6, z + 6].entries()) {
      N[y]![i] = w[j]!;
      N[z]![i] = theta[j]!;
    }
  }
  return N;
}

// Four-point Gauss on the unit interval, exact for the degree-six
// translational and degree-four rotational kinetic energy densities.
const points = [
  [0.06943184420297371, 0.17392742256872692],
  [0.33000947820757187, 0.32607257743127305],
  [0.6699905217924281, 0.32607257743127305],
  [0.9305681557970262, 0.17392742256872692],
] as const;
function bendingBlock(
  density: number,
  area: number,
  L: number,
  I: number,
  sign: number,
  lambda: number
) {
  const block = Array.from({ length: 4 }, () => [0, 0, 0, 0]);
  for (const [t, weight] of points) {
    const { w, theta } = shapes(t, L, sign, lambda);
    for (let i = 0; i < 4; i++)
      for (let j = 0; j <= i; j++) {
        block[i]![j]! += density * L * weight * (area * w[i]! * w[j]! + I * theta[i]! * theta[j]!);
        block[j]![i] = block[i]![j]!;
      }
  }
  return block;
}

/** Consistent mass interpolation in the measured, aligned Chrono convention.
 * The elastic section fields and their shear parameters remain unchanged. */
export interface TimoshenkoMassInterpolation {
  readonly convention: 'chrono-10';
  /** Native principal mass angle about the member axis, radians. */
  readonly massAngle: number;
  /** Kinetic shear parameters in member Y,Z translation order. */
  readonly parameters: readonly number[];
  /** 1/(1+phi) for each kinetic bending field. */
  readonly bendingFraction: readonly number[];
}

/** Replace just the two transverse kinetic blocks of a conventional member.
 * Section stiffness, elastic field recovery and imposed line loads all keep
 * their usual interpolation. Gravity uses the resulting consistent mass. */
export function interpolateMass(
  mode: FrameBeamElement['massInterpolation'],
  beam: BeamElement,
  L: number,
  shear: BeamShear | undefined,
  mass: number[][]
): TimoshenkoMassInterpolation | undefined {
  if (mode === undefined || mode === 'elastic') return;
  if (mode !== 'chrono-10') throw new RangeError('Invalid beam massInterpolation');
  if (
    !shear ||
    beam.endSection !== undefined ||
    beam.elasticCenter?.some(Boolean) ||
    beam.massCenter?.some(Boolean) ||
    beam.shearCenter?.some(Boolean) ||
    beam.elasticAngle ||
    beam.massAngle ||
    beam.iyz ||
    beam.massProduct ||
    beam.shearCoupling
  )
    throw new RangeError(
      'Chrono massInterpolation requires a prismatic centered aligned Timoshenko section'
    );
  const Jy = scalar('line inertia', beam.massInertia?.[0] ?? beam.density * beam.iy);
  const Jz = scalar('line inertia', beam.massInertia?.[1] ?? beam.density * beam.iz);
  const reverse = Jy > Jz;
  const elastic = [beam.iz, beam.iy].map(
    (I, k) => (12 * ((beam.young * I) / L)) / L / shear.rigidity[k]!
  );
  // Measured for ChElementBeamTaperedTimoshenko with coincident centers,
  // diagonal material blocks and axis-aligned inertia. On ordering reversal
  // the kinetic parameters exchange and acquire reciprocal factors of five.
  const parameters = (reverse ? [5 * elastic[1]!, elastic[0]! / 5] : elastic).map((p) =>
    scalar('mass shear parameter', p)
  );
  const bendingFraction = parameters.map((p) => 1 / (1 + p));
  if (reverse) {
    const lineMass = scalar('line mass', beam.density * beam.area);
    for (const [k, ids] of [
      [1, 5, 7, 11],
      [2, 4, 8, 10],
    ].entries()) {
      const block = bendingBlock(1, lineMass, L, k ? Jy : Jz, k ? -1 : 1, bendingFraction[k]!);
      for (const [a, i] of ids.entries())
        for (const [b, j] of ids.entries()) mass[i]![j] = block[a]![b]!;
    }
  }
  return {
    convention: 'chrono-10',
    massAngle: reverse ? -Math.PI / 2 : 0,
    parameters,
    bendingFraction,
  };
}

/** Interpolated section at a normalized reference coordinate. All
 * vectors except the world position are in the member axes. */
export interface BeamSectionResult {
  readonly position: number[];
  /** Motion relative to the member frame, m and rad respectively. */
  readonly displacement: number[];
  readonly rotation: number[];
  /** Axial strain and engineering shear strains along Y and Z. */
  readonly strain: number[];
  /** Twist rate followed by bending curvatures, 1/m. */
  readonly curvature: number[];
  /** Axial and shear resultants on the positive X face, N. */
  readonly force: number[];
  /** Torsion and bending resultants on the positive X face, N m. */
  readonly moment: number[];
  /** Strain energy per unit unstretched length, J/m. */
  readonly elasticDensity: number;
  readonly shearDensity: number;
}

export function sectionResult(
  t: number,
  L: number,
  origin: readonly number[],
  axes: readonly (readonly number[])[],
  u: ArrayLike<number>,
  stiffness: readonly number[],
  shear?: BeamShear
): BeamSectionResult {
  if (!(Number.isFinite(t) && t >= 0 && t <= 1))
    throw new RangeError('Expected beam section parameter in [0,1]');
  const axial = u[6]! - u[0]!,
    twist = u[9]! - u[3]!;
  const displacement = [u[0]! + t * axial, 0, 0],
    rotation = [u[3]! + t * twist, 0, 0];
  const strain = [axial / L, 0, 0],
    curvature = [twist / L, 0, 0];
  const force = [stiffness[0]! * axial, 0, 0],
    moment = [stiffness[1]! * twist, 0, 0];
  let shearDensity = 0;
  for (const k of [0, 1]) {
    const i = 1 + k,
      j = 2 - k,
      sign = k === 0 ? 1 : -1;
    const lambda = shear?.bendingFraction[k] ?? 1;
    const { w, theta } = shapes(t, L, sign, lambda);
    const a = u[i]!,
      b = u[6 + i]!,
      r = u[3 + j]!,
      s = u[9 + j]!;
    const mismatch = (b - a) / L - sign * 0.5 * (r + s);
    displacement[i] = a + w[1]! * r + w[2]! * (b - a) + w[3]! * s;
    rotation[j] = theta[1]! * r + theta[2]! * (b - a) + theta[3]! * s;
    strain[i] = (shear?.shearFraction[k] ?? 0) * mismatch;
    const angle = s - r + sign * 6 * lambda * (1 - 2 * t) * mismatch;
    curvature[j] = angle / L;
    moment[j] = stiffness[j + 1]! * angle;
    force[i] = ((12 * stiffness[j + 1]!) / L) * lambda * mismatch;
    shearDensity += 0.5 * force[i]! * strain[i]!;
  }
  const elasticDensity =
    shearDensity +
    0.5 * (force[0]! * strain[0]! + moment.reduce((sum, x, k) => sum + x * curvature[k]!, 0));
  const position = origin.map(
    (x, i) =>
      x +
      axes[0]![i]! * (L * t + displacement[0]!) +
      axes[1]![i]! * displacement[1]! +
      axes[2]![i]! * displacement[2]!
  );
  if (
    ![
      ...position,
      ...displacement,
      ...rotation,
      ...strain,
      ...curvature,
      ...force,
      ...moment,
      elasticDensity,
      shearDensity,
    ].every(Number.isFinite)
  )
    throw new RangeError('Non-finite beam section');
  return {
    position,
    displacement,
    rotation,
    strain,
    curvature,
    force,
    moment,
    elasticDensity,
    shearDensity,
  };
}

/** Linear axial/twist interpolation and optional shear-flexible bending. */
export function localMatrices(
  beam: BeamElement,
  l: number,
  transverse?: BeamShear
): { stiffness: number[][]; mass: number[][] } {
  const { area, density, young, shear, iy, iz, torsion } = beam;
  const zeros = (n: number): number[][] =>
    Array.from({ length: n }, () => new Array<number>(n).fill(0));
  const stiffness = zeros(12),
    mass = zeros(12);
  const m = density * area * l;
  function block(matrix: number[][], indices: number[], factor: number, values: number[][]): void {
    for (const [a, i] of indices.entries())
      for (const [b, j] of indices.entries()) matrix[i]![j] = factor * values[a]![b]!;
  }
  function linear(indices: number[], rigidity: number, inertia: number): void {
    block(stiffness, indices, rigidity / l, [
      [1, -1],
      [-1, 1],
    ]);
    block(mass, indices, inertia / 6, [
      [2, 1],
      [1, 2],
    ]);
  }
  // Positive rotation about Y gives a negative Z slope.
  function bend(indices: number[], moment: number, signedLength: number): void {
    const p = signedLength,
      q = l * l;
    if (transverse) {
      const sign = p > 0 ? 1 : -1;
      const fraction = transverse.bendingFraction[sign > 0 ? 0 : 1]!;
      const k = (young * moment) / l,
        a = (12 * k * fraction) / q,
        b = (6 * k * fraction) / p;
      const c = k * (1 + 3 * fraction),
        d = k * (3 * fraction - 1);
      block(stiffness, indices, 1, [
        [a, b, -a, b],
        [b, c, -b, d],
        [-a, -b, a, -b],
        [b, d, -b, c],
      ]);
      block(mass, indices, 1, bendingBlock(density, area, l, moment, sign, fraction));
      return;
    }
    block(stiffness, indices, (young * moment) / l ** 3, [
      [12, 6 * p, -12, 6 * p],
      [6 * p, 4 * q, -6 * p, 2 * q],
      [-12, -6 * p, 12, -6 * p],
      [6 * p, 2 * q, -6 * p, 4 * q],
    ]);
    block(mass, indices, m / 420, [
      [156, 22 * p, 54, -13 * p],
      [22 * p, 4 * q, 13 * p, -3 * q],
      [54, 13 * p, 156, -22 * p],
      [-13 * p, -3 * q, -22 * p, 4 * q],
    ]);
  }
  linear([0, 6], young * area, m);
  linear([3, 9], shear * torsion, density * (iy + iz) * l);
  bend([1, 5, 7, 11], iz, l);
  bend([2, 4, 8, 10], iy, -l);
  return { stiffness, mass };
}
