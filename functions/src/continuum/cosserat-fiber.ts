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
  /** Positive quadrature points per triangle. Defaults to six for varying
   * vertex materials and three otherwise. */
  readonly quadrature?: 3 | 6;
}

export interface CosseratFiber {
  readonly triangle: number;
  readonly y: number;
  readonly z: number;
  /** Tributary cross-sectional area, m². */
  readonly area: number;
  /** Local axial, XY shear and XZ shear components. */
  readonly strain: number[];
  readonly stress: number[];
  /** Signed axial plastic strain, accumulated magnitude and current increment magnitude. */
  readonly plasticStrain: number;
  readonly accumulated: number;
  readonly increment: number;
  /** Axial tangent modulus, Pa. */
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
  const { quadrature = varying ? 6 : 3 } = section;
  if (quadrature !== 3 && quadrature !== 6)
    throw new RangeError('Expected 3 or 6 fiber quadrature points');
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
      for (let j = 0; j < 3; j++) {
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
    if (!Number.isFinite(p) || !Number.isFinite(a) || a < Math.abs(p) || (!point.yield && a !== 0))
      throw new RangeError('Invalid axial fiber history');
  }
}

/** Plane cross sections give three independent local strain components.
 * Integrate their energy, stress and tangent with the same positive rule. */
export function fiberTrial(
  law: CosseratFiberLaw,
  strain: number[],
  history: Float64Array,
  station: number
): CosseratFiberResponse {
  const { points } = law,
    n = points.length,
    start = law.offset + 2 * n * station;
  const stress = zeros(),
    project = zeros();
  const tangentMatrix = law.shear.map((r) => r.slice());
  const fibers: CosseratFiber[] = [],
    plasticStrain: number[] = [],
    accumulated: number[] = [],
    increment: number[] = [];
  let elastic = 0,
    hardening = 0,
    dissipation = 0,
    dissipated = 0;
  for (const [i, r] of points.entries()) {
    const { y, z, area, young: E, shear: G, yield: Y, hardening: H, kinematicHardening: B } = r;
    const e = strain[0]! + z * strain[4]! - y * strain[5]!,
      gy = strain[1]! - z * strain[3]!,
      gz = strain[2]! + y * strain[3]!;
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
      hardening += 0.5 * area * (H * a * a + B * p * p);
      dissipated += area * Y * d;
      dissipation += area * Y * a;
      const work = area * E * p;
      project[0]! += work;
      project[4]! += z * work;
      project[5]! -= y * work;
    }
    const X = E * (e - p),
      Ty = G * gy,
      Tz = G * gz;
    stress[0]! += area * X;
    stress[1]! += area * Ty;
    stress[2]! += area * Tz;
    stress[3]! += area * (y * Tz - z * Ty);
    stress[4]! += area * z * X;
    stress[5]! -= area * y * X;
    elastic += 0.5 * area * (X * (e - p) + Ty * gy + Tz * gz);
    addNormal(tangentMatrix, y, z, area * tangent);
    if (![X, Ty, Tz, e, gy, gz, p, a, d, tangent].every(Number.isFinite))
      throw new InvalidDeformation('Non-finite fiber material state');
    fibers.push({
      triangle: r.triangle,
      area,
      y,
      z,
      strain: [e, gy, gz],
      stress: [X, Ty, Tz],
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
  const elasticStrain = strain.map((v, i) => v - plastic[i]!);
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
