import { dot } from '../collision/vector';
import { fields, scalar } from './common';
import { InvalidDeformation } from './nonlinear';
import type { ShellLayer, ShellLayerFace, ShellLayerResponse } from './laminate';
import { reissnerResponse, type ReissnerResponse } from './shell-reissner';
import { resultants, type Facet, type ShellResponse } from './shell';

/** Dimensionless Hill 1948 plane-stress coefficients in the material axes. */
export interface ShellHillYield {
  readonly f: number;
  readonly g: number;
  readonly h: number;
  readonly n: number;
}

/** Associated in-plane plasticity of one spatial-shell ply. */
export interface ShellPlasticity {
  /** Initial equivalent yield stress in Pa. */
  readonly yieldStress: number;
  /** Nonnegative linear isotropic hardening modulus in Pa. Defaults to zero. */
  readonly hardening?: number;
  /** Optional anisotropic equivalent stress. Defaults to von Mises. */
  readonly hill?: ShellHillYield;
  /** Odd number of composite Simpson stations across this ply, 3 to 65. Defaults to 9. */
  readonly points?: number;
}

/** A spatial-shell layer may accumulate independent permanent strains. */
export interface SpatialShellLayer extends ShellLayer {
  readonly plasticity?: ShellPlasticity;
}

/** Material state at a depth in a plastic ply. Strain triples use engineering shear. */
export interface ShellPlasticPoint extends ShellLayerFace {
  plasticStrain: number[];
  elasticStrain: number[];
  equivalentPlasticStrain: number;
  equivalentStress: number;
  /** Current yield threshold including hardening in Pa. */
  yieldStress: number;
  /** Change in equivalent plastic strain from the last accepted state. */
  increment: number;
}

/** In-plane plastic ply measurements include both faces and all interior sites. */
export interface SpatialShellLayerResponse extends ShellLayerResponse {
  points?: ShellPlasticPoint[];
}

/** Section resultants and local material response. */
export interface SpatialShellSection extends ShellResponse {
  layers: SpatialShellLayerResponse[];
  /** Additional unsymmetric shear and rotation modes of a Reissner panel. */
  reissner?: ReissnerResponse;
}

/** Section at the requested point, with all four integration stations for plastic panels. */
export interface SpatialShellElementResponse extends SpatialShellSection {
  stations?: (SpatialShellSection & { r: number; s: number })[];
}

// Symmetric plane-stress operator with uncoupled shear: 11,12,22,33 entries.
type Matrix = [number, number, number, number];
function inverse([a, b, c, d]: Matrix): Matrix {
  const det = a * c - b * b;
  if (!(det > 0 && d > 0 && Number.isFinite(det) && Number.isFinite(d)))
    throw new RangeError('Singular shell plasticity matrix');
  return [c / det, -b / det, a / det, 1 / d];
}
function product([a, b, c, d]: Matrix, v: number[]) {
  return [a * v[0]! + b * v[1]!, b * v[0]! + c * v[1]!, d * v[2]!];
}
function matrix([a, b, c, d]: Matrix) {
  return [
    [a, b, 0],
    [b, c, 0],
    [0, 0, d],
  ];
}

interface Law {
  yieldStress: number;
  hardening: number;
  metric: Matrix;
  compliance: Matrix;
  count: number;
  offset: number;
}
export interface PlasticSection {
  layers: (Law | undefined)[];
  end: number;
}

export function plasticSection(
  section: Facet,
  input: (ShellPlasticity | undefined)[],
  offset: number
) {
  let end = offset;
  const layers = input.map((law, i) => {
    if (law === undefined) return;
    fields('shell plasticity', law, ['yieldStress', 'hardening', 'hill', 'points']);
    const {
      yieldStress,
      hardening = 0,
      hill = { f: 0.5, g: 0.5, h: 0.5, n: 1.5 },
      points = 9,
    } = law;
    scalar('yieldStress', yieldStress);
    scalar('hardening', hardening, 'nonNegative');
    fields('shell Hill coefficients', hill, ['f', 'g', 'h', 'n']);
    const f = scalar('f', hill.f),
      g = scalar('g', hill.g),
      h = scalar('h', hill.h, 'nonNegative'),
      n = scalar('n', hill.n);
    if (!Number.isInteger(points) || points < 3 || points > 65 || points % 2 !== 1)
      throw new RangeError('Expected odd number of shell plastic points from 3 to 65');
    const q = section.layers[i]!.planeStress;
    const compliance = inverse([q[0]![0]!, q[0]![1]!, q[1]![1]!, q[2]![2]!]);
    const metric: Matrix = [g + h, -h, f + h, 2 * n];
    inverse(metric);
    const start = end;
    // Four load-bearing Gauss stations plus a diagnostic center. Each site
    // carries three engineering plastic strains and accumulated multiplier.
    end += 5 * points * 4;
    return { yieldStress, hardening, metric, compliance, count: points, offset: start };
  });
  return end === offset ? undefined : { layers, end };
}

// With q² = stressᵀ P stress and χ = Δα/q, the associated backward return
// reduces to (S + χP) stress = strain - oldPlastic and (1 - Hχ)q = R_old.
function update(
  law: Law,
  z: number,
  strain: number[],
  old: Float64Array,
  next: Float64Array,
  id: number
) {
  const { metric: p, compliance: s, hardening: h } = law;
  const alpha = old[id + 3]!;
  if (!(alpha >= 0)) throw new RangeError('Invalid shell equivalent plastic strain');
  const radius = law.yieldStress + h * alpha;
  if (!Number.isFinite(radius)) throw new RangeError('Invalid shell yield stress');
  const trial = strain.map((x, i) => x - old[id + i]!);
  function evaluate(chi: number) {
    const D = inverse([s[0] + chi * p[0], s[1] + chi * p[1], s[2] + chi * p[2], s[3] + chi * p[3]]);
    const stress = product(D, trial);
    const flow = product(p, stress);
    const q = Math.sqrt(dot(stress, flow));
    if (!Number.isFinite(q)) throw new InvalidDeformation('Invalid shell equivalent stress');
    const d = product(D, flow);
    const r = 1 - h * chi;
    const denominator = r * dot(flow, d) + h * q * q;
    return { D, stress, flow, q, d, r, denominator, error: r * q - radius };
  }
  let chi = 0;
  let state = evaluate(0);
  // Scale consistency to the current stress, including hardening. A large
  // elastic overshoot should not loosen the final return tolerance.
  const tolerance = () => 128 * Number.EPSILON * Math.max(radius, state.q);
  if (state.error > tolerance()) {
    let lower = 0,
      upper = h > 0 ? 1 / h : Infinity;
    for (let k = 0; Math.abs(state.error) > tolerance(); k++) {
      if (k >= 80) throw new InvalidDeformation('Shell plastic return failed to converge');
      if (state.error > 0) lower = chi;
      else upper = chi;
      const candidate = chi + (state.error * state.q) / state.denominator;
      if (candidate > lower && candidate < upper) chi = candidate;
      else if (Number.isFinite(upper)) chi = lower + (upper - lower) / 2;
      else chi = Math.max(2 * lower, s[0] / p[0]);
      state = evaluate(chi);
    }
  }
  const { D, stress, flow, q, d, r, denominator } = state;
  const tangent = matrix(D);
  if (chi > 0) {
    // Differentiate the scalar consistency condition, including hardening.
    const factor = r / denominator;
    for (let i = 0; i < 3; i++)
      for (let j = 0; j < 3; j++) tangent[i]![j]! -= factor * d[i]! * d[j]!;
  }
  const increment = chi * q,
    equivalentPlasticStrain = alpha + increment;
  const plasticStrain = flow.map((x, i) => old[id + i]! + chi * x);
  next.set(plasticStrain, id);
  next[id + 3] = equivalentPlasticStrain;
  const point: ShellPlasticPoint = {
    z,
    strain,
    stress,
    plasticStrain,
    elasticStrain: product(s, stress),
    equivalentPlasticStrain,
    equivalentStress: q,
    yieldStress: law.yieldStress + h * equivalentPlasticStrain,
    increment,
  };
  return { point, tangent };
}

/** Integrate the elastic and inelastic parts of a bonded section in material axes. */
export function integrateSection(
  section: Facet,
  laws: PlasticSection,
  elasticity: number[][],
  values: number[],
  station: number,
  old: Float64Array,
  next: Float64Array
) {
  const strain = values.slice(0, 3),
    curvature = values.slice(3, 6),
    shear = values.slice(6, 8);
  const response: SpatialShellSection = resultants(section, strain, curvature, shear);
  // Transverse shear and drilling remain elastic. The in-plane block is
  // integrated directly to avoid subtracting large virgin elastic energies.
  const stress = elasticity.map((row, i) => (i < 6 ? 0 : dot(row, values)));
  let elastic = 0.5 * dot(stress, values),
    hardening = 0,
    dissipated = 0;
  const tangent = Array.from({ length: 6 }, () => new Array<number>(6).fill(0));
  for (const [i, layer] of section.layers.entries()) {
    const law = laws.layers[i];
    const count = law?.count ?? 3; // Simpson is exact for each elastic ply.
    const step = (layer.top - layer.bottom) / (count - 1);
    const points: ShellPlasticPoint[] = [];
    for (let j = 0; j < count; j++) {
      const z = j === count - 1 ? layer.top : layer.bottom + j * step;
      const weight = (step * (j === 0 || j === count - 1 ? 1 : j % 2 ? 4 : 2)) / 3;
      const local = strain.map((x, k) => x + z * curvature[k]!);
      const material = layer.transform.map((row) => dot(row, local));
      let C = layer.planeStress,
        sigma: number[];
      if (law) {
        const site = update(law, z, material, old, next, law.offset + 4 * (station * count + j));
        points.push(site.point);
        C = site.tangent;
        sigma = site.point.stress;
        const a = site.point.equivalentPlasticStrain;
        hardening += weight * 0.5 * law.hardening * a * a;
        dissipated += weight * law.yieldStress * a;
        elastic += weight * 0.5 * dot(sigma, site.point.elasticStrain);
      } else {
        sigma = C.map((row) => dot(row, material));
        elastic += weight * 0.5 * dot(sigma, material);
      }
      // A = [T zT] maps generalized strains to the ply. Accumulate Aᵀσ and AᵀCA.
      for (let m = 0; m < 3; m++) {
        const t = layer.transform[m]!;
        for (let a = 0; a < 3; a++) {
          const v = weight * t[a]!;
          if (v === 0) continue;
          stress[a]! += v * sigma[m]!;
          stress[a + 3]! += z * v * sigma[m]!;
          for (let b = 0; b < 3; b++) {
            let k = 0;
            for (let l = 0; l < 3; l++) k += C[m]![l]! * layer.transform[l]![b]!;
            tangent[a]![b]! += v * k;
            tangent[a + 3]![b]! += z * v * k;
            tangent[a]![b + 3]! += z * v * k;
            tangent[a + 3]![b + 3]! += z * z * v * k;
          }
        }
      }
    }
    if (law)
      Object.assign(response.layers[i]!, { points, bottom: points[0]!, top: points[count - 1]! });
  }
  response.membrane = stress.slice(0, 3);
  response.moment = stress.slice(3, 6);
  if (values.length === 12) response.reissner = reissnerResponse(response, values, elasticity);
  return { response, stress, tangent, elastic, hardening, dissipated };
}
