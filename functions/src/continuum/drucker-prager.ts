/** Drucker–Prager plasticity in Cauchy or Kirchhoff stress space. */
import { fields, scalar } from './common';
import { InvalidDeformation } from './nonlinear';

export interface DruckerPragerOptions {
  /** Slope angle in radians. The cone in mean tensile stress and q has slope −tan(angle). */
  readonly frictionAngle: number;
  /** Plastic potential angle in radians, from zero to frictionAngle. Defaults to associated flow. */
  readonly dilationAngle?: number;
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
  fields('druckerPrager', value, ['frictionAngle', 'dilationAngle', 'calibration']);
  const frictionAngle = scalar('frictionAngle', value.frictionAngle, 'nonNegative');
  if (frictionAngle >= Math.PI / 2) throw new RangeError('Expected frictionAngle below π/2');
  const dilationAngle =
    value.dilationAngle === undefined
      ? undefined
      : scalar('dilationAngle', value.dilationAngle, 'nonNegative');
  if (dilationAngle !== undefined && dilationAngle > frictionAngle)
    throw new RangeError('Expected dilationAngle no larger than frictionAngle');
  const { calibration = 'shear' } = value;
  if (calibration !== 'shear' && calibration !== 'tension' && calibration !== 'compression')
    throw new RangeError('Unknown Drucker-Prager calibration');
  if (calibration === 'compression' && frictionAngle >= Math.atan(3))
    throw new RangeError('Compression calibration requires tan(frictionAngle) < 3');
  return { frictionAngle, calibration, ...(dilationAngle !== undefined && { dilationAngle }) };
}

/** Different yield and flow normals generally require nonsymmetric equations. */
export function nonAssociated({
  druckerPrager: options,
}: {
  readonly druckerPrager?: DruckerPragerOptions;
}) {
  return options?.dilationAngle !== undefined && options.dilationAngle !== options.frictionAngle;
}

function cone(options: DruckerPragerOptions) {
  const slope = Math.tan(options.frictionAngle);
  const flow = options.dilationAngle === undefined ? slope : Math.tan(options.dilationAngle);
  const sign =
    options.calibration === 'compression' ? -1 : options.calibration === 'tension' ? 1 : 0;
  return { slope, flow, scale: 1 + (sign * slope) / 3 };
}

/** With constant flow angle the hardening strain determines plastic volume. */
export function plasticDilation(options: DruckerPragerOptions, alpha: number) {
  const { flow, scale } = cone(options);
  return (flow / scale) * alpha;
}

/** Split plastic work as w R dα + (1-w) q dλ, w=tan(ψ)/tan(φ).
 * This stores only the hardening share supported even at the apex.
 * The remaining shear work uses a backward Euler stress quadrature. */
export function plasticEnergy(
  material: {
    readonly yieldStress: number;
    readonly hardening: number;
    readonly druckerPrager?: DruckerPragerOptions;
  },
  history: { readonly equivalentPlasticStrain: number; readonly deviatoricPlasticWork?: number },
  volume: number
) {
  const alpha = history.equivalentPlasticStrain;
  const options = material.druckerPrager;
  const w =
    options && nonAssociated(material)
      ? Math.tan(options.dilationAngle!) / Math.tan(options.frictionAngle)
      : 1;
  // At a nearly isochoric, perfectly plastic apex α can be very large
  // while the scaled work and H α stay bounded.
  const scaled = alpha * w;
  return {
    hardening: 0.5 * volume * (material.hardening * alpha) * scaled,
    dissipated:
      volume * material.yieldStress * scaled +
      volume * (1 - w) * (history.deviatoricPlasticWork ?? 0),
  };
}

/** Return the trial stresses and the coefficients of their consistent
 * derivative. The normalized deviator used by both assemblers is s_trial/q_trial. */
export function returnDruckerPrager(
  options: DruckerPragerOptions,
  initial: number,
  hardening: number,
  old: number,
  mu: number,
  bulk: number,
  q: number,
  mean: number,
  oldWork?: number
) {
  const { slope: m, flow: n, scale: k } = cone(options);
  const separate = nonAssociated({ druckerPrager: options });
  if (separate && (oldWork === undefined || !Number.isFinite(oldWork) || oldWork < 0))
    throw new RangeError('Invalid deviatoricPlasticWork history');
  const radius = k * (initial + hardening * old);
  const excess = q + m * mean - radius;
  const threshold = 128 * Number.EPSILON * Math.max(mu, q, Math.abs(m * mean), radius);
  if (!Number.isFinite(excess)) throw new InvalidDeformation('Non-finite Drucker-Prager trial');

  let branch: DruckerPragerResponse['branch'] = 'elastic';
  let factor = 1,
    multiplier = 0,
    tangentBulk = bulk,
    meanFromShear = 0,
    shearFromVolume = 0,
    projection = 0;
  const shear = 3 * mu;
  if (excess > threshold) {
    const h = k * k * hardening;
    const apexModulus = m * n * bulk + h;
    const denominator = shear + apexModulus;
    multiplier = excess / denominator;
    // Check the yield excess after removing the whole trial deviator.
    // Comparing 3μ Δλ with q loses the distinction near zero dilation.
    const pressureExcess = m * mean - radius;
    const excessAtTip = pressureExcess - (q / shear) * apexModulus;
    if (m > 0 && apexModulus > 0 && pressureExcess > 0 && excessAtTip >= 0) {
      // At the tip the entire trial deviator is removed. Continuing the
      // radial formula past zero would reverse the shear stress.
      branch = 'apex';
      multiplier = pressureExcess / apexModulus;
      factor = 0;
      tangentBulk = bulk * (h / apexModulus);
    } else {
      // Perfect plasticity with zero dilation cannot change the trial
      // pressure or expand the yield cone. At the apex take the limit
      // from the cone side. Beyond it no admissible stress exists.
      if (m > 0 && apexModulus === 0 && pressureExcess > threshold)
        throw new InvalidDeformation('Tension exceeds the zero-dilation perfect-plastic apex');
      branch = 'cone';
      factor =
        m === 0
          ? (initial + hardening * (old + multiplier)) / q
          : Math.max(0, 1 - (shear * multiplier) / q);
      // Avoid subtracting two almost equal numbers for the remaining shear.
      if (m > 0 && factor < Math.sqrt(Number.EPSILON))
        factor = Math.max(0, (-excessAtTip / q) * (shear / denominator));
      tangentBulk = bulk * ((shear + h) / denominator);
      meanFromShear = -shear * ((n * bulk) / denominator);
      shearFromVolume = -shear * ((m * bulk) / denominator);
      projection = shear * (1 - factor - shear / denominator);
    }
    if (!(multiplier > 0 && Number.isFinite(multiplier) && factor >= 0))
      throw new InvalidDeformation('Ill-conditioned Drucker-Prager return');
  }
  const increment = k * multiplier;
  const alpha = old + increment;
  const dilation = n * multiplier;
  const intercept = k * (initial + hardening * alpha);
  const meanStress = branch === 'apex' ? intercept / m : mean - bulk * dilation;
  const diagnostic: DruckerPragerResponse = {
    branch,
    meanStress,
    plasticVolumetricStrain: (n / k) * alpha,
    yieldFunction: factor * q + m * meanStress - intercept,
  };
  const work = separate ? oldWork! + factor * q * multiplier : undefined;
  return {
    diagnostic,
    increment,
    multiplier,
    dilation,
    factor,
    tangentBulk,
    meanFromShear,
    shearFromVolume,
    projection,
    work,
  };
}
