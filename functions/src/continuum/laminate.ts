import { multiply, transpose } from '@danielsimonjr/mathts-functions';
import { dot } from '../collision/vector';
import { fields, scalar } from './common';

/** Orthotropic plane-stress ply, with through-thickness direction 3. */
export interface ShellLayer {
  /** Thickness in m and mass density in kg/m³. */
  readonly thickness: number;
  readonly density: number;
  /** Engineering moduli in Pa along the material directions. */
  readonly young1: number;
  readonly young2: number;
  readonly shear12: number;
  readonly shear13: number;
  readonly shear23: number;
  /** Transverse contraction in direction 2 under uniaxial stress in direction 1. */
  readonly poisson12: number;
  /** Radians from element X toward Y to material direction 1. Defaults to zero. */
  readonly angle?: number;
}

/** Shell element with a stack of material layers. */
export interface LayeredShellElement {
  readonly nodes: readonly number[];
  /** Perfectly bonded plies, from local negative Z to positive Z. */
  readonly layers: readonly ShellLayer[];
  /** Uniform pressure in Pa along the positive local normal. */
  readonly pressure?: number;
}

/** Face of a layer in a shell section. */
export interface ShellLayerFace {
  /** Signed distance from the geometric midsurface in m. */
  z: number;
  /** Material components 11, 22, 12 with engineering shear. */
  strain: number[];
  /** Plane-stress components 11, 22, 12 in Pa. */
  stress: number[];
}

/** Computed response at a shell layer. */
export interface ShellLayerResponse {
  angle: number;
  bottom: ShellLayerFace;
  top: ShellLayerFace;
  /** Engineering shear in material axes 13, 23. */
  transverseStrain: number[];
  /** Effective transverse shear in Pa, including the 5/6 correction. */
  transverseStress: number[];
}

interface Ply {
  bottom: number;
  top: number;
  angle: number;
  transform: number[][];
  shearTransform: number[][];
  planeStress: number[][];
  transverse: number[][];
}

/** Properties of the layered shell section. */
export interface Section {
  readonly layers: readonly Ply[];
  readonly membrane: number[][];
  readonly coupling: number[][];
  readonly bending: number[][];
  readonly transverse: number[][];
  readonly drilling: number;
  readonly massPerArea: number;
  readonly firstMoment: number;
  readonly secondMoment: number;
}

const zeros = (n: number): number[][] =>
  Array.from({ length: n }, () => new Array<number>(n).fill(0));

// Strain transforms from element axes to material axes. The dual stress transform
// is its transpose because the third strain component is engineering shear.
function rotate(stiffness: number[][], transform: number[][]): number[][] {
  return multiply(transpose(transform), multiply(stiffness, transform)) as number[][];
}

function accumulate(target: number[][], source: number[][], weight: number): void {
  for (const [i, row] of target.entries())
    for (let j = i; j < row.length; j++) {
      row[j]! += weight * source[i]![j]!;
      target[j]![i] = row[j]!;
    }
}

/** Integrate the laminate A, B, D and transverse shear matrices exactly through depth. */
export function section(layers: readonly ShellLayer[]): Section {
  if (!Array.isArray(layers) || !layers.length)
    throw new RangeError('Expected a nonempty shell layup');
  const properties = [
    'thickness',
    'density',
    'young1',
    'young2',
    'shear12',
    'shear13',
    'shear23',
  ] as const;
  let height = 0;
  for (const layer of layers) {
    fields('shell layer', layer, [...properties, 'poisson12', 'angle']);
    for (const key of properties) scalar(key, layer[key]);
    height += layer.thickness;
  }
  const membrane = zeros(3),
    coupling = zeros(3),
    bending = zeros(3),
    transverse = zeros(2);
  let bottom = -height / 2,
    massPerArea = 0,
    firstMoment = 0,
    secondMoment = 0,
    drilling = 0;
  const plies = layers.map((layer: ShellLayer) => {
    const {
      young1,
      young2,
      poisson12,
      angle = 0,
      thickness: t,
      density,
      shear12,
      shear13,
      shear23,
    } = layer;
    scalar('angle', angle, 'finite');
    scalar('poisson12', poisson12, 'finite');
    const poisson21 = poisson12 * (young2 / young1);
    const denom = 1 - poisson12 * poisson21;
    if (!(denom > 0)) throw new RangeError('Ply requires poisson12 × poisson21 < 1');
    const q12 = (poisson12 * young2) / denom;
    const planeStress = [
      [young1 / denom, q12, 0],
      [q12, young2 / denom, 0],
      [0, 0, shear12],
    ];
    const shear = [
      [(5 / 6) * shear13, 0],
      [0, (5 / 6) * shear23],
    ];
    const c = Math.cos(angle),
      s = Math.sin(angle);
    const transform = [
      [c * c, s * s, c * s],
      [s * s, c * c, -c * s],
      [-2 * c * s, 2 * c * s, c * c - s * s],
    ];
    const shearTransform = [
      [c, s],
      [-s, c],
    ];
    const q = rotate(planeStress, transform);
    const middle = bottom + t / 2;
    const first = t * middle,
      second = t * (middle ** 2 + t ** 2 / 12);
    accumulate(membrane, q, t);
    accumulate(coupling, q, first);
    accumulate(bending, q, second);
    accumulate(transverse, rotate(shear, shearTransform), t);
    massPerArea += t * density;
    firstMoment += first * density;
    secondMoment += second * density;
    drilling += 1e-5 * t * shear12;
    const ply = {
      bottom,
      top: bottom + t,
      angle,
      transform,
      shearTransform,
      planeStress,
      transverse: shear,
    };
    bottom = ply.top;
    return ply;
  });
  return {
    layers: plies,
    membrane,
    coupling,
    bending,
    transverse,
    massPerArea,
    firstMoment,
    secondMoment,
    drilling,
  };
}

/** Evaluate the response of one ply. */
export function layerResponse(
  layer: Ply,
  strain: number[],
  curvature: number[],
  shear: number[]
): ShellLayerResponse {
  const face = (z: number): ShellLayerFace => {
    const local = strain.map((v, i) => v + z * curvature[i]!);
    const material = layer.transform.map((row) => dot(row, local));
    return { z, strain: material, stress: layer.planeStress.map((row) => dot(row, material)) };
  };
  const transverseStrain = layer.shearTransform.map((row) => dot(row, shear));
  return {
    angle: layer.angle,
    bottom: face(layer.bottom),
    top: face(layer.top),
    transverseStrain,
    transverseStress: layer.transverse.map((row) => dot(row, transverseStrain)),
  };
}
