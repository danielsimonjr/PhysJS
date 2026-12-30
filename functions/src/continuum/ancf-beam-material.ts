/** Reference axes and elasticity for a fully parameterized ANCF beam. */
import { quaternionRotate } from '@danielsimonjr/mathts-functions';
import { AXES } from '../collision/vector';
import { readValue } from '../world/validate';
import { fields, scalar } from './common';

/** Nine engineering constants. Moduli are in Pa. Under uniaxial stress in
 * direction i, poisson_ij is minus the strain in j divided by that in i. */
export interface AncfBeamOrthotropy {
  readonly young1: number;
  readonly young2: number;
  readonly young3: number;
  readonly poisson12: number;
  readonly poisson13: number;
  readonly poisson23: number;
  readonly shear12: number;
  readonly shear13: number;
  readonly shear23: number;
}

export interface AncfBeamElement {
  readonly nodes: readonly number[];
  /** Nominal material length, defaulting to the initial chord. */
  readonly length?: number;
  /** Nominal full section dimensions along material Y and Z in m. */
  readonly width: number;
  readonly height: number;
  readonly young: number;
  readonly orthotropic?: never;
  readonly poisson: number;
  readonly density: number;
  /** Multipliers on 12 and 13 shear stiffness. Defaults are one. */
  readonly shearFactorY?: number;
  readonly shearFactorZ?: number;
  /** Apply shear factors and selective integration in the local reference
   * section frame (default) or fixed reference xyz axes like Chrono 10. */
  readonly materialFrame?: 'section' | 'chrono-10';
  /** Unit [w,x,y,z] rotation of material axes within the selected frame. */
  readonly materialRotation?: readonly number[];
  /** Selective 3 by 2 by 2 with a centerline correction (default)
   * or a full constitutive law at 5 by 3 by 3 points. */
  readonly integration?: 'selective' | 'full';
  /** Material time constant for Green strain-rate damping, in seconds. */
  readonly alphaDamp?: number;
}
/** Orthotropic alternative to the isotropic Young modulus and Poisson ratio. */
export interface AncfOrthotropicBeamElement extends Omit<
  AncfBeamElement,
  'young' | 'poisson' | 'orthotropic'
> {
  readonly orthotropic: AncfBeamOrthotropy;
  readonly young?: never;
  readonly poisson?: never;
}

export function materialAxes(rotation: readonly number[]) {
  const q = readValue('materialRotation', rotation, { components: 4, rule: 'finite' });
  const length = Math.hypot(...q);
  if (Math.abs(length - 1) > 1e-8)
    throw new RangeError('Expected a unit materialRotation quaternion');
  const unit = q.map((x) => x / length);
  return AXES.map((v) => quaternionRotate(unit, [...v]));
}

function orthotropy(input: AncfBeamOrthotropy) {
  fields('beam orthotropy', input, [
    'young1',
    'young2',
    'young3',
    'poisson12',
    'poisson13',
    'poisson23',
    'shear12',
    'shear13',
    'shear23',
  ]);
  const young1 = scalar('young1', input.young1),
    young2 = scalar('young2', input.young2),
    young3 = scalar('young3', input.young3);
  const poisson12 = scalar('poisson12', input.poisson12, 'finite'),
    poisson13 = scalar('poisson13', input.poisson13, 'finite'),
    poisson23 = scalar('poisson23', input.poisson23, 'finite');
  // Equilibrate the symmetric normal compliance by sqrt(Ei) on both
  // sides. Its dimensionless diagonal is one. Check all principal minors.
  const r = [Math.sqrt(young1), Math.sqrt(young2), Math.sqrt(young3)];
  const a = -poisson12 * (r[1]! / r[0]!),
    b = -poisson13 * (r[2]! / r[0]!),
    c = -poisson23 * (r[2]! / r[1]!);
  const det = 1 - a * a - b * b - c * c + 2 * a * b * c;
  if (!(Math.max(Math.abs(a), Math.abs(b), Math.abs(c)) < 1 && det > 1e-12))
    throw new RangeError('Expected positive definite, nonsingular beam compliance');
  const normalStiffness = [
    [1 - c * c, b * c - a, a * c - b],
    [b * c - a, 1 - b * b, a * b - c],
    [a * c - b, a * b - c, 1 - a * a],
  ].map((row, i) =>
    row.map((x, j) => scalar('normal stiffness', r[i]! * r[j]! * (x / det), 'finite'))
  );
  return {
    young1,
    young2,
    young3,
    poisson12,
    poisson13,
    poisson23,
    shear12: scalar('shear12', input.shear12),
    shear13: scalar('shear13', input.shear13),
    shear23: scalar('shear23', input.shear23),
    normalStiffness,
  };
}

export function beamMaterial(input: AncfBeamElement | AncfOrthotropicBeamElement) {
  const { shearFactorY = 1, shearFactorZ = 1 } = input;
  const ky = scalar('shearFactorY', shearFactorY),
    kz = scalar('shearFactorZ', shearFactorZ);
  if ('orthotropic' in input) {
    if ('young' in input || 'poisson' in input)
      throw new TypeError('Cannot combine orthotropic and isotropic beam constants');
    const m = orthotropy(input.orthotropic);
    return {
      orthotropic: m,
      young: m.young1,
      lambda: m.normalStiffness[0]![1]!,
      shear: m.shear23,
      shearY: scalar('12 shear', m.shear12 * ky),
      shearZ: scalar('13 shear', m.shear13 * kz),
    };
  }
  const young = scalar('Young modulus', input.young),
    poisson = scalar('Poisson ratio', input.poisson, 'finite');
  if (!(poisson > -1 && poisson < 0.5))
    throw new RangeError('Expected Poisson ratio between -1 and 0.5');
  const shear = scalar('shear modulus', young / (2 * (1 + poisson)));
  return {
    young,
    lambda: scalar('Lamé coefficient', (2 * shear * poisson) / (1 - 2 * poisson), 'finite'),
    shear,
    shearY: scalar('xy shear', shear * ky),
    shearZ: scalar('xz shear', shear * kz),
  };
}
