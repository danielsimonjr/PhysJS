import { readValue } from '../world/validate';
import { fields, scalar } from './common';
import { InvalidDeformation } from './nonlinear';
import { principal, rigidityMatrix } from './cosserat-matrix';
import type { CosseratHistory, CosseratResponse } from './cosserat';
import type { BeamSectionProperties } from './frame';

/** Local material, stresses and hardening slopes in Pa. Shear stays elastic. */
export interface CosseratFiberMaterial {
  readonly young: number;
  readonly shear: number;
  /** Omit for elastic axial behavior. */
  readonly yield?: number;
  readonly hardening?: number;
  readonly kinematicHardening?: number;
}

/** Mesh in the local Y,Z plane, with vertex coordinates in metres. */
export interface CosseratFiberSection {
  readonly vertices: readonly (readonly number[])[];
  /** Three zero-based vertex indices per triangle. */
  readonly triangles: readonly (readonly number[])[];
  /** One material throughout or one per vertex or triangle. */
  readonly materials: readonly CosseratFiberMaterial[];
  readonly materialRule?: 'vertex' | 'triangle';
  /** The default engineering law uses small material strains. The finite
   * law uses Green axial strain and second Piola stress for elasticity and yield. */
  readonly strainMeasure?: 'engineering' | 'green-lagrange';
  /** Positive triangle quadrature. Engineering defaults to three points,
   * six for varying vertex data. Green defaults to six or seven respectively. */
  readonly quadrature?: 3 | 6 | 7;
}

export interface CosseratFiber {
  readonly triangle: number;
  readonly y: number;
  readonly z: number;
  /** Tributary cross-sectional area, m². */
  readonly area: number;
  /** Axial and two engineering shear components. For the finite law
   * these are E11, 2 E12, 2 E13 and the stresses are S11, S12, S13. */
  readonly strain: number[];
  readonly stress: number[];
  /** First column of the deformation gradient in the moving section axes.
   * Present with the Green law, whose other two columns are unit Y and Z. */
  readonly gradient?: number[];
  /** First Piola traction on the positive X face, per unit reference area. */
  readonly firstPiola?: number[];
  /** Volume per unit tributary area and reference arc length. */
  readonly referenceJacobian?: number;
  /** Signed axial plastic strain, accumulated magnitude and current increment magnitude. */
  readonly plasticStrain: number;
  readonly accumulated: number;
  readonly increment: number;
  /** Axial tangent modulus, dS11/dE11 for the finite law, Pa. */
  readonly tangent: number;
}
export interface CosseratFiberResponse extends CosseratResponse {
  readonly fibers: CosseratFiber[];
  readonly tangentMatrix: number[][];
}

interface FiberPoint extends Required<CosseratFiberMaterial> {
  triangle: number;
  y: number;
  z: number;
  area: number;
}
export interface CosseratFiberLaw {
  points: FiberPoint[];
  /** Used triangle vertices for the finite law's determinant check. */
  greenVertices?: number[][];
  /** Shear part of the six-by-six stiffness. */
  shear: number[][];
  rigidity: number[][];
  /** Starts a signed then accumulated block per material station. */
  offset: number;
  yielding: boolean;
}

const zeros = () => new Array<number>(6).fill(0);
const indices = [0, 1, 2, 3, 4, 5];
const normal = [0, 4, 5];
// Cyclic permutations of (a,b,b), with weights as fractions of triangle area.
const rules = {
  3: [[2 / 3, 1 / 6, 1 / 3]],
  6: [
    [0.1081030181680702, 0.4459484909159649, 0.22338158967801147],
    [0.8168475729804585, 0.09157621350977074, 0.10995174365532187],
  ],
  7: [
    [1 / 3, 1 / 3, 0.225],
    [0.0597158717897698, 0.4701420641051151, 0.1323941527885062],
    [0.7974269853530872, 0.1012865073234563, 0.1259391805448272],
  ],
} as const;

function material(m: CosseratFiberMaterial) {
  fields('fiber material', m, ['young', 'shear', 'yield', 'hardening', 'kinematicHardening']);
  if (m.yield === undefined && (m.hardening !== undefined || m.kinematicHardening !== undefined))
    throw new RangeError('Fiber hardening requires yield');
  const young = scalar('fiber young', m.young);
  const shear = scalar('fiber shear', m.shear);
  const Y = m.yield === undefined ? 0 : scalar('fiber yield', m.yield);
  const { hardening = 0, kinematicHardening = 0 } = m;
  scalar('fiber hardening', hardening, 'nonNegative');
  scalar('fiber kinematicHardening', kinematicHardening, 'nonNegative');
  scalar('fiber return modulus', young + hardening + kinematicHardening);
  return { young, shear, yield: Y, hardening, kinematicHardening };
}

function addNormal(C: number[][], y: number, z: number, k: number) {
  const b = [1, z, -y];
  for (const [i, u] of normal.entries())
    for (let j = 0; j <= i; j++) {
      const v = normal[j]!;
      C[u]![v]! += k * b[i]! * b[j]!;
      if (i !== j) C[v]![u] = C[u]![v]!;
    }
}

export function fiberLaw(section: CosseratFiberSection, offset: number): CosseratFiberLaw {
  fields('fiberSection', section, [
    'vertices',
    'triangles',
    'materials',
    'materialRule',
    'strainMeasure',
    'quadrature',
  ]);
  const { vertices, triangles, materials, materialRule = 'vertex' } = section;
  if (
    !Array.isArray(vertices) ||
    vertices.length < 3 ||
    !Array.isArray(triangles) ||
    !triangles.length
  )
    throw new RangeError('Expected a nonempty triangulated fiber section');
  if (materialRule !== 'vertex' && materialRule !== 'triangle')
    throw new RangeError('Invalid fiber materialRule');
  const varying = materialRule === 'vertex' && materials?.length !== 1;
  const { strainMeasure = 'engineering' } = section;
  if (strainMeasure !== 'engineering' && strainMeasure !== 'green-lagrange')
    throw new RangeError('Expected engineering or green-lagrange fiber strainMeasure');
  const green = strainMeasure === 'green-lagrange';
  const { quadrature = green ? (varying ? 7 : 6) : varying ? 6 : 3 } = section;
  if (quadrature !== 3 && quadrature !== 6 && quadrature !== 7)
    throw new RangeError('Expected 3, 6 or 7 fiber quadrature points');
  const used = new Set<number>();
  const count = materialRule === 'vertex' ? vertices.length : triangles.length;
  if (!Array.isArray(materials) || !(materials.length === 1 || materials.length === count))
    throw new RangeError('Expected one material or one per fiber vertex or triangle');
  const xyz = Array.from(vertices, (v) =>
    readValue('fiber vertex', v, { components: 2, rule: 'finite' })
  );
  const data = Array.from(materials, material);
  const points: FiberPoint[] = [];
  const seen = new Set<string>();
  for (const [triangle, ids] of triangles.entries()) {
    if (
      !Array.isArray(ids) ||
      ids.length !== 3 ||
      new Set(ids).size !== 3 ||
      !Array.from(ids).every((i) => Number.isSafeInteger(i) && i >= 0 && i < xyz.length)
    )
      throw new RangeError('Expected three distinct valid fiber vertex indices');
    const key = ids
      .slice()
      .sort((a, b) => a - b)
      .join(',');
    if (seen.has(key)) throw new RangeError('Duplicate fiber triangle');
    seen.add(key);
    if (green) for (const i of ids) used.add(i);
    const vertices = ids.map((i) => xyz[i]!);
    const A = vertices[0]!,
      B = vertices[1]!,
      C = vertices[2]!;
    const x = B[0]! - A[0]!,
      y = B[1]! - A[1]!,
      u = C[0]! - A[0]!,
      v = C[1]! - A[1]!;
    const area = scalar('fiber triangle area', 0.5 * Math.abs(x * v - y * u));
    if (area <= 64 * Number.EPSILON * Math.hypot(x, y) * Math.hypot(u, v))
      throw new RangeError('Degenerate fiber triangle');
    const mat = ids.map(
      (i) => data[materials.length === 1 ? 0 : materialRule === 'triangle' ? triangle : i]!
    );
    if (mat.some((m) => !!m.yield !== !!mat[0]!.yield))
      throw new RangeError('A fiber triangle must have all elastic or all yielding vertices');
    for (const [a, b, w] of rules[quadrature])
      for (let j = 0; j < (a === b ? 1 : 3); j++) {
        const weights = [b, b, b] as number[];
        weights[j] = a;
        const interpolate = (k: keyof Required<CosseratFiberMaterial>) =>
          varying ? mat.reduce((s, m, l) => s + weights[l]! * m[k], 0) : mat[0]![k];
        points.push({
          triangle,
          y: A[0]! + weights[1]! * x + weights[2]! * u,
          z: A[1]! + weights[1]! * y + weights[2]! * v,
          area: scalar('fiber area weight', w * area),
          young: interpolate('young'),
          shear: interpolate('shear'),
          yield: interpolate('yield'),
          hardening: interpolate('hardening'),
          kinematicHardening: interpolate('kinematicHardening'),
        });
      }
  }
  const shear = indices.map(zeros);
  for (const { y, z, area, shear: G } of points) {
    const k = G * area;
    shear[1]![1]! += k;
    shear[2]![2]! += k;
    shear[3]![1] = shear[1]![3]! -= k * z;
    shear[3]![2] = shear[2]![3]! += k * y;
    shear[3]![3]! += k * (y * y + z * z);
  }
  const C = shear.map((row) => row.slice());
  for (const p of points) addNormal(C, p.y, p.z, p.area * p.young);
  return {
    points,
    ...(green && { greenVertices: Array.from(used, (i) => xyz[i]!) }),
    shear,
    rigidity: rigidityMatrix(C),
    yielding: points.some((p) => p.yield > 0),
    offset,
  };
}

/** Section data for a spatial member with the specified uniform mass density.
 * Use the same mesh for elasticity and mass by spreading the return value. */
export function cosseratFiberProperties(
  section: CosseratFiberSection,
  density: number
): BeamSectionProperties & { cosserat: { fiberSection: CosseratFiberSection } } {
  scalar('fiber density', density);
  const { points, rigidity } = fiberLaw(section, 0);
  const integrate = (f: (p: FiberPoint) => number) => points.reduce((s, p) => s + f(p) * p.area, 0);
  const area = scalar(
    'section area',
    integrate(() => 1)
  );
  const y = integrate((p) => p.y) / area,
    z = integrate((p) => p.z) / area;
  const iy = scalar(
      'fiber iy',
      integrate((p) => (p.z - z) ** 2)
    ),
    iz = scalar(
      'fiber iz',
      integrate((p) => (p.y - y) ** 2)
    );
  const massProduct = scalar(
    'fiber massProduct',
    density * integrate((p) => (p.y - y) * (p.z - z)),
    'finite'
  );
  return {
    area,
    iy,
    iz,
    density,
    torsion: scalar('fiber polar moment', iy + iz),
    young: scalar('average young', rigidity[0]![0]! / area),
    shear: scalar('average shear', rigidity[1]![1]! / area),
    massCenter: [y, z],
    massInertia: [scalar('mass iy', density * iy), scalar('mass iz', density * iz)],
    massProduct,
    cosserat: { fiberSection: section },
  };
}

export function validateFiberHistory(law: CosseratFiberLaw, history: Float64Array, start: number) {
  const n = law.points.length;
  for (const [i, point] of law.points.entries()) {
    const p = history[start + i]!,
      a = history[start + n + i]!;
    if (
      !Number.isFinite(p) ||
      !Number.isFinite(a) ||
      a < Math.abs(p) ||
      (!point.yield && a !== 0) ||
      (law.greenVertices && p <= -0.5)
    )
      throw new RangeError('Invalid axial fiber history');
  }
}

// v = F[:,0] depends affinely on the six generalized strains. The normal
// energy contributes dS/dE grad(E) grad(E)^T + S Hess(E). The latter
// is nonzero even when the axial material is perfectly plastic.
function addGreen(
  C: number[][],
  r: FiberPoint,
  v: number[],
  S: number,
  tangent: number,
  J: number
) {
  const { area, y, z } = r;
  const a = v[0]!,
    b = v[1]!,
    c = v[2]!;
  const grad = [a, b, c, y * c - z * b, z * a, -y * a];
  // Columns of dv/d(strain) before dividing by the reference Jacobian.
  const x = [1, 0, 0, 0, z, -y],
    u = [0, 1, 0, -z, 0, 0],
    w = [0, 0, 1, y, 0, 0];
  for (let i = 0; i < 6; i++)
    for (let j = 0; j <= i; j++) {
      const shear = u[i]! * u[j]! + w[i]! * w[j]!;
      const hessian = x[i]! * x[j]! + shear;
      C[i]![j]! += (area / J) * (tangent * grad[i]! * grad[j]! + S * hessian + r.shear * shear);
      if (i !== j) C[j]![i] = C[i]![j]!;
    }
}

// The first component of the reference tangent at (y,z) is the
// determinant of the material-to-reference map in the section frame.
function jacobian(rest: number[] | undefined, y: number, z: number) {
  return rest ? rest[0]! + z * rest[4]! - y * rest[5]! : 1;
}
export function checkFiberOrientation(vertices: number[][], rest?: number[], strain?: number[]) {
  // Both determinants are affine on each triangle. Check even the edges
  // and corners between the interior material points.
  for (const v of vertices) {
    const y = v[0]!,
      z = v[1]!;
    const J = jacobian(rest, y, z);
    if (!(J > 1e-12 && Number.isFinite(J)))
      throw new RangeError('Collapsed or inverted fiber reference section');
    if (strain) {
      const det = J + strain[0]! + z * strain[4]! - y * strain[5]!;
      if (!(det > J * 1e-12 && Number.isFinite(det)))
        throw new InvalidDeformation('Collapsed or inverted fiber section');
    }
  }
}

/** Integrate section energy, stress and tangent with the same positive rule. */
export function fiberTrial(
  law: CosseratFiberLaw,
  strain: number[],
  history: Float64Array,
  station: number,
  reference?: number[]
): CosseratFiberResponse {
  const { points } = law,
    n = points.length,
    start = law.offset + 2 * n * station;
  const green = law.greenVertices;
  if (green) checkFiberOrientation(green, reference, strain);
  const stress = zeros(),
    project = zeros();
  const tangentMatrix = green ? indices.map(zeros) : law.shear.map((r) => r.slice());
  const fibers: CosseratFiber[] = [],
    plasticStrain: number[] = [],
    accumulated: number[] = [],
    increment: number[] = [];
  let elastic = 0,
    shearElastic = 0,
    hardening = 0,
    dissipation = 0,
    dissipated = 0;
  for (const [i, r] of points.entries()) {
    const { y, z, area, young: E, shear: G, yield: Y, hardening: H, kinematicHardening: B } = r;
    // Plane directors give F = [v,Y,Z] [v_ref,Y,Z]^-1. The
    // reference volume factor J cancels in the first variation only.
    const J = green ? jacobian(reference, y, z) : 1;
    const axial = (strain[0]! + z * strain[4]! - y * strain[5]!) / J,
      gy = (strain[1]! - z * strain[3]!) / J,
      gz = (strain[2]! + y * strain[3]!) / J;
    // Evaluate (v·v - 1)/2 without cancellation at small strain.
    const e = green ? axial + 0.5 * (axial * axial + gy * gy + gz * gz) : axial;
    let p = 0,
      a = 0,
      d = 0,
      tangent = E;
    if (Y) {
      p = history[start + i]!;
      a = history[start + n + i]!;
      const xi = E * (e - p) - B * p;
      const excess = Math.abs(xi) - (Y + H * a);
      if (
        excess >
        32 * Number.EPSILON * Math.max(Y, Math.abs(xi), E * Math.abs(e), E * Math.abs(p))
      ) {
        d = excess / (E + H + B);
        p += Math.sign(xi) * d;
        a += d;
        tangent = E * ((H + B) / (E + H + B));
      }
      hardening += 0.5 * area * J * (H * a * a + B * p * p);
      dissipated += area * J * Y * d;
      dissipation += area * J * Y * a;
      if (!green) {
        const work = area * E * p;
        project[0]! += work;
        project[4]! += z * work;
        project[5]! -= y * work;
      }
    }
    const X = E * (e - p),
      Ty = G * gy,
      Tz = G * gz;
    const gradient = green ? [1 + axial, gy, gz] : undefined;
    const Fx = gradient ? gradient[0]! * X : X,
      Fy = gradient ? Ty + gy * X : Ty,
      Fz = gradient ? Tz + gz * X : Tz;
    stress[0]! += area * Fx;
    stress[1]! += area * Fy;
    stress[2]! += area * Fz;
    stress[3]! += area * (y * Fz - z * Fy);
    stress[4]! += area * z * Fx;
    stress[5]! -= area * y * Fx;
    elastic += 0.5 * area * J * (X * (e - p) + Ty * gy + Tz * gz);
    if (gradient) {
      addGreen(tangentMatrix, r, gradient, X, tangent, J);
      shearElastic += 0.5 * area * J * (Ty * gy + Tz * gz);
    } else addNormal(tangentMatrix, y, z, area * tangent);
    if (![X, Ty, Tz, Fx, Fy, Fz, e, gy, gz, p, a, d, tangent].every(Number.isFinite))
      throw new InvalidDeformation('Non-finite fiber material state');
    fibers.push({
      triangle: r.triangle,
      area,
      y,
      z,
      strain: [e, gy, gz],
      stress: [X, Ty, Tz],
      ...(gradient && { gradient, firstPiola: [Fx, Fy, Fz], referenceJacobian: J }),
      tangent,
      plasticStrain: p,
      accumulated: a,
      increment: d,
    });
    plasticStrain.push(p);
    accumulated.push(a);
    increment.push(d);
  }
  // Force-equivalent elastic deformation. Residual stresses can carry
  // energy even if all six generalized resultants vanish.
  const plastic = project.some(Boolean) ? principal(law.rigidity, normal)(project) : project;
  const elasticStrain = green
    ? principal(law.rigidity, indices)(stress)
    : strain.map((v, i) => v - plastic[i]!);
  const tangent = tangentMatrix.map((r, i) => r[i]!);
  if (
    ![
      elastic,
      hardening,
      dissipation,
      dissipated,
      ...stress,
      ...elasticStrain,
      ...tangentMatrix.flat(),
    ].every(Number.isFinite)
  )
    throw new InvalidDeformation('Non-finite integrated fiber response');
  return {
    stress,
    strain,
    elasticStrain,
    tangent,
    tangentMatrix,
    plasticStrain,
    accumulated,
    increment,
    elastic,
    ...(green && { shearElastic }),
    hardening,
    dissipated,
    dissipation,
    fibers,
  };
}

/** Update one independent section. Reuse its response only with the same
 * cross section, triangle ordering, quadrature rule and materials. */
export function cosseratFiberSectionResponse(
  section: CosseratFiberSection,
  strain: readonly number[],
  previous?: CosseratHistory
): CosseratFiberResponse {
  const law = fiberLaw(section, 0);
  const n = law.points.length;
  const history = new Float64Array(2 * n);
  if (previous !== undefined) {
    history.set(
      readValue('fiber plastic strain', previous.plasticStrain, { components: n, rule: 'finite' })
    );
    history.set(
      readValue('fiber accumulated strain', previous.accumulated, {
        components: n,
        rule: 'nonNegative',
      }),
      n
    );
    validateFiberHistory(law, history, 0);
  }
  return fiberTrial(
    law,
    readValue('strain', strain, { components: 6, rule: 'finite' }),
    history,
    0
  );
}
