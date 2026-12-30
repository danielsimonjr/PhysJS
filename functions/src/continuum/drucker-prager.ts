/** Associated Drucker–Prager plasticity in Cauchy or Kirchhoff stress space. */
import { fields, scalar } from './common';
import { InvalidDeformation } from './nonlinear';

export interface DruckerPragerOptions {
  /** Slope angle in radians. The cone in mean tensile stress and q has slope −tan(angle). */
  readonly frictionAngle: number;
  /** Stress measure used for yieldStress and hardening. Default shear (q at zero pressure). */
  readonly calibration?: 'shear' | 'tension' | 'compression';
}

export interface DruckerPragerResponse {
  /** Mean stress in Pa, positive in tension. Finite strains use Kirchhoff stress. */
  readonly meanStress: number;
  /** Current plastic dilation, tr(εp) or log(det Fp). */
  readonly plasticVolumetricStrain: number;
  /** q + tan(frictionAngle) meanStress − calibrated intercept, in Pa. */
  readonly yieldFunction: number;
  /** The current trial, with elastic unloading tangent on a previously accepted boundary. */
  readonly branch: 'elastic' | 'cone' | 'apex';
}

export function readDruckerPrager(value: DruckerPragerOptions) {
  fields('druckerPrager', value, ['frictionAngle', 'calibration']);
  const frictionAngle = scalar('frictionAngle', value.frictionAngle, 'nonNegative');
  if (frictionAngle >= Math.PI / 2) throw new RangeError('Expected frictionAngle below π/2');
  const { calibration = 'shear' } = value;
  if (calibration !== 'shear' && calibration !== 'tension' && calibration !== 'compression')
    throw new RangeError('Unknown Drucker-Prager calibration');
  if (calibration === 'compression' && frictionAngle >= Math.atan(3))
    throw new RangeError('Compression calibration requires tan(frictionAngle) < 3');
  return { frictionAngle, calibration };
}

function cone(options: DruckerPragerOptions) {
  const slope = Math.tan(options.frictionAngle);
  const sign =
    options.calibration === 'compression' ? -1 : options.calibration === 'tension' ? 1 : 0;
  return { slope, scale: 1 + (sign * slope) / 3 };
}

/** Associated flow links the accumulated hardening strain to plastic volume. */
export function plasticDilation(options: DruckerPragerOptions, alpha: number) {
  const { slope, scale } = cone(options);
  return (slope / scale) * alpha;
}

/** Return the trial stresses and the four coefficients of their consistent
 * derivative. The normalized deviator used by both assemblers is s_trial/q_trial. */
export function returnDruckerPrager(
  options: DruckerPragerOptions,
  initial: number,
  hardening: number,
  old: number,
  mu: number,
  bulk: number,
  q: number,
  mean: number
) {
  const { slope: m, scale: k } = cone(options);
  const radius = k * (initial + hardening * old);
  const excess = q + m * mean - radius;
  const threshold = 128 * Number.EPSILON * Math.max(mu, q, Math.abs(m * mean), radius);
  if (!Number.isFinite(excess)) throw new InvalidDeformation('Non-finite Drucker-Prager trial');

  let branch: DruckerPragerResponse['branch'] = 'elastic';
  let factor = 1,
    multiplier = 0,
    tangentBulk = bulk,
    mixed = 0,
    projection = 0;
  const shear = 3 * mu;
  if (excess > threshold) {
    const h = k * k * hardening;
    const apexModulus = m * m * bulk + h;
    const denominator = shear + apexModulus;
    multiplier = excess / denominator;
    if (m > 0 && shear * multiplier >= q) {
      // At the tip the entire trial deviator is removed. Continuing the
      // radial formula past zero would reverse the shear stress.
      branch = 'apex';
      multiplier = (m * mean - radius) / apexModulus;
      factor = 0;
      tangentBulk = bulk * (h / apexModulus);
    } else {
      branch = 'cone';
      factor =
        m === 0 ? (initial + hardening * (old + multiplier)) / q : 1 - (shear * multiplier) / q;
      tangentBulk = bulk * ((shear + h) / denominator);
      mixed = -shear * ((m * bulk) / denominator);
      projection = shear * (1 - factor - shear / denominator);
    }
    if (!(multiplier > 0 && Number.isFinite(multiplier) && factor >= 0))
      throw new InvalidDeformation('Ill-conditioned Drucker-Prager return');
  }
  const increment = k * multiplier;
  const alpha = old + increment;
  const dilation = m * multiplier;
  const intercept = k * (initial + hardening * alpha);
  const meanStress = branch === 'apex' ? intercept / m : mean - bulk * dilation;
  const diagnostic: DruckerPragerResponse = {
    branch,
    meanStress,
    plasticVolumetricStrain: (m / k) * alpha,
    yieldFunction: factor * q + m * meanStress - intercept,
  };
  return { diagnostic, increment, multiplier, dilation, factor, tangentBulk, mixed, projection };
}
