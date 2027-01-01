/** Drucker–Prager plasticity (with optional compressive cap hardening and tension cutoff)
 * in Cauchy or Kirchhoff stress space. */
import { fields, scalar } from './common';
import { InvalidDeformation } from './nonlinear';

export interface DruckerPragerOptions {
  /** Slope angle in radians. The cone in mean tensile stress and q has slope −tan(angle). */
  readonly frictionAngle: number;
  /** Plastic potential angle in radians, from zero to frictionAngle. Defaults to associated flow. */
  readonly dilationAngle?: number;
  /** Stress measure used for yieldStress and hardening. Default shear (q at zero pressure). */
  readonly calibration?: 'shear' | 'tension' | 'compression';
  /** Initial hydrostatic compressive cap yield pressure in Pa (> 0). Bounds meanStress >= −p_c. */
  readonly capPressure?: number;
  /** Linear compressive cap hardening modulus in Pa (>= 0): p_c = capPressure + capHardening * eps_cap. */
  readonly capHardening?: number;
  /** Elliptical cap eccentricity R >= 0 (horizontal-to-vertical semi-axis ratio in (p, q)).
   * Omit or set 0 for a flat volumetric cap at meanStress = −p_c. */
  readonly capEccentricity?: number;
  /** Hydrostatic tension cutoff in Pa (>= 0). Bounds meanStress <= tensionCutoff and resolves
   * tensile trials beyond a zero-dilation perfect-plastic apex. */
  readonly tensionCutoff?: number;
}

export interface DruckerPragerResponse {
  /** Mean stress in Pa, positive in tension. Finite strains use Kirchhoff stress. */
  readonly meanStress: number;
  /** Current plastic dilation, tr(εp) or log(det Fp). Negative under net compaction. */
  readonly plasticVolumetricStrain: number;
  /** q + tan(frictionAngle) meanStress − calibrated intercept, in Pa. */
  readonly yieldFunction: number;
  /** Active return branch for the current trial. */
  readonly branch: 'elastic' | 'cone' | 'apex' | 'cap' | 'capCorner' | 'tension' | 'tensionCorner';
  /** Cap yield function value at the returned stress in Pa (present when capPressure is set). */
  readonly capYieldFunction?: number;
  /** Current hardened hydrostatic cap pressure p_c in Pa (present when capPressure is set). */
  readonly capPressure?: number;
}

export interface DruckerPragerHistory {
  readonly equivalentPlasticStrain: number;
  readonly deviatoricPlasticWork?: number;
  readonly capPlasticStrain?: number;
  readonly capPlasticWork?: number;
  readonly tensionPlasticStrain?: number;
}

export function readDruckerPrager(value: DruckerPragerOptions) {
  fields('druckerPrager', value, [
    'frictionAngle',
    'dilationAngle',
    'calibration',
    'capPressure',
    'capHardening',
    'capEccentricity',
    'tensionCutoff',
  ]);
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
  const capPressure =
    value.capPressure === undefined ? undefined : scalar('capPressure', value.capPressure);
  if (
    capPressure === undefined &&
    (value.capHardening !== undefined || value.capEccentricity !== undefined)
  )
    throw new RangeError('capHardening and capEccentricity require capPressure');
  const capHardening =
    value.capHardening === undefined
      ? undefined
      : scalar('capHardening', value.capHardening, 'nonNegative');
  const capEccentricity =
    value.capEccentricity === undefined
      ? undefined
      : scalar('capEccentricity', value.capEccentricity, 'nonNegative');
  const tensionCutoff =
    value.tensionCutoff === undefined
      ? undefined
      : scalar('tensionCutoff', value.tensionCutoff, 'nonNegative');
  return {
    frictionAngle,
    calibration,
    ...(dilationAngle !== undefined && { dilationAngle }),
    ...(capPressure !== undefined && { capPressure }),
    ...(capHardening !== undefined && { capHardening }),
    ...(capEccentricity !== undefined && { capEccentricity }),
    ...(tensionCutoff !== undefined && { tensionCutoff }),
  };
}

/** Different yield and flow normals on the cone require storing deviatoric plastic work. */
export function nonAssociated({
  druckerPrager: options,
}: {
  readonly druckerPrager?: DruckerPragerOptions;
}) {
  return options?.dilationAngle !== undefined && options.dilationAngle !== options.frictionAngle;
}

/** Whether the constitutive tangent can be nonsymmetric (non-associated cone or hardened elliptical cap). */
export function hasNonsymmetricTangent(material: {
  readonly druckerPrager?: DruckerPragerOptions;
}) {
  const o = material.druckerPrager;
  if (!o) return false;
  if (nonAssociated(material)) return true;
  return (
    o.capPressure !== undefined &&
    (o.capHardening ?? 0) > 0 &&
    (o.capEccentricity ?? 0) > 0 &&
    o.frictionAngle > 0
  );
}

/** Initial optional history fields required for one Drucker-Prager integration site. */
export function initialDruckerPragerHistory(material: {
  readonly druckerPrager?: DruckerPragerOptions;
}): Omit<DruckerPragerHistory, 'equivalentPlasticStrain'> {
  const o = material.druckerPrager;
  if (!o) return {};
  return {
    ...(nonAssociated(material) && { deviatoricPlasticWork: 0 }),
    ...(o.capPressure !== undefined && { capPlasticStrain: 0 }),
    ...(o.capPressure !== undefined && (o.capEccentricity ?? 0) > 0 && { capPlasticWork: 0 }),
    ...(o.tensionCutoff !== undefined && { tensionPlasticStrain: 0 }),
  };
}

function cone(options: DruckerPragerOptions) {
  const slope = Math.tan(options.frictionAngle);
  const flow = options.dilationAngle === undefined ? slope : Math.tan(options.dilationAngle);
  const sign =
    options.calibration === 'compression' ? -1 : options.calibration === 'tension' ? 1 : 0;
  return { slope, flow, scale: 1 + (sign * slope) / 3 };
}

/** Total plastic volumetric strain combining cone dilation, cap compaction, and tension opening. */
export function plasticDilation(
  options: DruckerPragerOptions,
  alpha: number,
  capPlasticStrain = 0,
  tensionPlasticStrain = 0
) {
  const { flow, scale } = cone(options);
  return (flow / scale) * alpha - capPlasticStrain + tensionPlasticStrain;
}

/** Split plastic work into stored hardening energy and dissipated work. */
export function plasticEnergy(
  material: {
    readonly yieldStress: number;
    readonly hardening: number;
    readonly druckerPrager?: DruckerPragerOptions;
  },
  history: DruckerPragerHistory,
  volume: number
) {
  const alpha = history.equivalentPlasticStrain;
  const options = material.druckerPrager;
  const w =
    options && nonAssociated(material)
      ? Math.tan(options.dilationAngle!) / Math.tan(options.frictionAngle)
      : 1;
  const scaled = alpha * w;
  let hardening = 0.5 * volume * (material.hardening * alpha) * scaled;
  let dissipated =
    volume * material.yieldStress * scaled +
    volume * (1 - w) * (history.deviatoricPlasticWork ?? 0);
  if (options?.capPressure !== undefined) {
    const cap = history.capPlasticStrain ?? 0;
    const hc = options.capHardening ?? 0;
    hardening += 0.5 * volume * hc * cap * cap;
    dissipated +=
      (options.capEccentricity ?? 0) > 0
        ? volume * (history.capPlasticWork ?? 0)
        : volume * options.capPressure * cap;
  }
  if (options?.tensionCutoff !== undefined) {
    const ten = history.tensionPlasticStrain ?? 0;
    const { slope, scale } = cone(options);
    const pEff =
      slope > 0 && (options.dilationAngle === 0 || material.hardening === 0)
        ? Math.min(options.tensionCutoff, (scale * material.yieldStress) / slope)
        : options.tensionCutoff;
    dissipated += volume * pEff * ten;
  }
  return { hardening, dissipated };
}

function readOptionalNonNegative(name: string, value: number | undefined, required: boolean) {
  if (required && (value === undefined || !Number.isFinite(value) || value < 0))
    throw new RangeError(`Invalid ${name} history`);
  return value ?? 0;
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
  oldWork?: number,
  oldCap?: number,
  oldTension?: number,
  oldCapWork?: number
) {
  const { slope: m, flow: n, scale: k } = cone(options);
  const separate = nonAssociated({ druckerPrager: options });
  if (separate && (oldWork === undefined || !Number.isFinite(oldWork) || oldWork < 0))
    throw new RangeError('Invalid deviatoricPlasticWork history');

  const hasCap = options.capPressure !== undefined;
  const R = options.capEccentricity ?? 0;
  const Hc = options.capHardening ?? 0;
  const pc0 = options.capPressure ?? 0;
  const cap0 = readOptionalNonNegative('capPlasticStrain', oldCap, hasCap);
  const capWork0 = readOptionalNonNegative('capPlasticWork', oldCapWork, hasCap && R > 0);
  const hasTension = options.tensionCutoff !== undefined;
  const ten0 = readOptionalNonNegative('tensionPlasticStrain', oldTension, hasTension);

  const radius = k * (initial + hardening * old);
  const pcOld = pc0 + Hc * cap0;
  const pa0 = hasCap ? (R > 0 ? (R * radius - pcOld) / (1 + R * m) : -pcOld) : -Infinity;
  const Rqa0 = hasCap ? pa0 + pcOld : 0;
  const pLim = hasTension
    ? m > 0 && n === 0 && hardening === 0
      ? Math.min(options.tensionCutoff!, radius / m)
      : options.tensionCutoff!
    : Infinity;

  const fCone = q + m * mean - radius;
  const fCap = !hasCap
    ? -Infinity
    : R === 0
      ? -mean - pcOld
      : mean < pa0
        ? Math.hypot(mean - pa0, R * q) - Rqa0
        : -Infinity;
  const fTension = hasTension ? mean - pLim : -Infinity;

  const threshold =
    128 *
    Number.EPSILON *
    Math.max(
      mu,
      bulk,
      q,
      Math.abs(m * mean),
      radius,
      pcOld,
      hasTension ? options.tensionCutoff! : 0
    );
  if (!Number.isFinite(fCone) || (hasCap && fCap !== -Infinity && !Number.isFinite(fCap)))
    throw new InvalidDeformation('Non-finite Drucker-Prager trial');

  const shear = 3 * mu;
  const h = k * k * hardening;
  const apexModulus = m * n * bulk + h;
  const coneDenom = shear + apexModulus;

  let branch: DruckerPragerResponse['branch'] = 'elastic';
  let factor = 1;
  let multiplier = 0;
  let capInc = 0;
  let tensionInc = 0;
  let dilation = 0;
  let meanStress = mean;
  let tangentBulk = bulk;
  let meanFromShear = 0;
  let shearFromVolume = 0;
  let projection = 0;
  let capWorkInc = 0;

  const solveFlatCapCorner = () => {
    const D = (shear + h) * (bulk + Hc) + m * n * bulk * Hc;
    const dLambdaC = ((bulk + Hc) * fCone + m * bulk * fCap) / D;
    const dCap = ((shear + h + m * n * bulk) * fCap + n * bulk * fCone) / D;
    if (!(dLambdaC > 0 && dCap >= 0 && Number.isFinite(dLambdaC) && Number.isFinite(dCap)))
      throw new InvalidDeformation('Ill-conditioned Drucker-Prager cap corner return');
    branch = 'capCorner';
    multiplier = dLambdaC;
    capInc = dCap;
    factor = q > 0 ? Math.max(0, 1 - (shear * dLambdaC) / q) : 0;
    dilation = n * dLambdaC - dCap;
    meanStress = mean - bulk * dilation;
    tangentBulk = bulk * (((shear + h) * Hc) / D);
    meanFromShear = -shear * ((n * bulk * Hc) / D);
    shearFromVolume = -shear * ((m * bulk * Hc) / D);
    projection = shear * (1 - factor - (shear * (bulk + Hc)) / D);
  };

  const solveEllipticalCap = () => {
    const Ka = bulk + Hc / (1 + R * m);
    const cm = (R * m * Hc) / (1 + R * m);
    const dP = mean - pa0; // < 0
    const evalG = (s: number) => {
      const denomP = 1 + Ka * s;
      const denomQ = 1 + shear * R * R * s;
      const xi = dP / denomP;
      const qS = q / denomQ;
      const rho = Math.hypot(xi, R * qS);
      const Rqa = Rqa0 - cm * s * xi;
      const g = rho - Rqa;
      const dg =
        (rho > 0
          ? -(Ka * xi * xi) / (rho * denomP) - (shear * R ** 4 * qS * qS) / (rho * denomQ)
          : 0) +
        (cm * xi) / denomP;
      return { g, dg, xi, qS, rho, denomP, denomQ };
    };
    let lo = 0;
    let hi = 1 / Math.max(Ka, shear * R * R, 1e-12);
    for (let iter = 0; iter < 80 && evalG(hi).g > 0; iter++) hi *= 2;
    let s = 0.5 * hi;
    const scaleTol = 1e-13 * Math.max(1, Rqa0, -dP, R * q);
    for (let iter = 0; iter < 80; iter++) {
      const { g, dg } = evalG(s);
      if (Math.abs(g) <= scaleTol || hi - lo <= 1e-14 * (1 + s)) break;
      if (g > 0) lo = s;
      else hi = s;
      const next = dg < 0 ? s - g / dg : 0.5 * (lo + hi);
      s = next > lo && next < hi ? next : 0.5 * (lo + hi);
    }
    const { xi, qS, rho, denomP, denomQ, dg } = evalG(s);
    branch = 'cap';
    factor = 1 / denomQ;
    capInc = -s * xi;
    dilation = -capInc;
    meanStress = mean - bulk * dilation;
    const dqPlastic = s * R * R * qS;
    capWorkInc = Math.max(0, (-meanStress - Hc * (cap0 + 0.5 * capInc)) * capInc + qS * dqPlastic);
    // Exact consistent tangent from implicit differentiation of g(s, mean, q) = 0.
    const dgdP = (rho > 0 ? xi / rho : -1) / denomP + (cm * s) / denomP;
    const dgdQ = rho > 0 ? (R * R * qS) / (rho * denomQ) : 0;
    const sp = dg < 0 ? -dgdP / dg : 0;
    const sq = dg < 0 ? -dgdQ / dg : 0;
    const dpdP = 1 - bulk * (s / denomP + (xi / denomP) * sp);
    const dpdQ = -bulk * (xi / denomP) * sq;
    const dqdP = -((shear * R * R * qS) / denomQ) * sp;
    const dqdQ = 1 / denomQ - ((shear * R * R * qS) / denomQ) * sq;
    tangentBulk = bulk * dpdP;
    meanFromShear = shear * dpdQ;
    shearFromVolume = bulk * dqdP;
    projection = shear * (dqdQ - factor);
  };

  const solveConeOrApex = () => {
    const pressureExcess = m * mean - radius;
    const excessAtTip = pressureExcess - (q / shear) * apexModulus;
    if (m > 0 && apexModulus > 0 && pressureExcess > 0 && excessAtTip >= 0) {
      branch = 'apex';
      multiplier = pressureExcess / apexModulus;
      factor = 0;
      dilation = n * multiplier;
      meanStress = (radius + h * multiplier) / m;
      tangentBulk = bulk * (h / apexModulus);
      return;
    }
    if (m > 0 && apexModulus === 0 && pressureExcess > threshold) {
      if (!hasTension)
        throw new InvalidDeformation('Tension exceeds the zero-dilation perfect-plastic apex');
      // Zero-dilation perfect plasticity with tension cutoff returns cleanly to the tensile apex.
      branch = 'tension';
      multiplier = q / shear;
      factor = 0;
      meanStress = pLim;
      dilation = (mean - pLim) / bulk;
      tensionInc = dilation;
      tangentBulk = 0;
      return;
    }
    const dLambdaC = fCone / coneDenom;
    const pCone = mean - bulk * n * dLambdaC;
    // Check if cone dilation pushed mean stress into a flat compressive cap.
    if (hasCap && R === 0 && -pCone - pcOld > threshold) {
      solveFlatCapCorner();
      return;
    }
    // Check if cone dilation pushed mean stress past the elliptical cap transition pa.
    if (hasCap && R > 0 && pCone < pa0 - threshold && mean >= pa0 - threshold) {
      const denomTr = bulk * n + (R * h) / (1 + R * m);
      if (denomTr > 0) {
        const dTr = Math.max(0, (mean - pa0) / denomTr);
        const pTr = mean - bulk * n * dTr;
        const rTr = radius + h * dTr;
        const qTr = Math.max(0, rTr - m * pTr);
        branch = 'capCorner';
        multiplier = dTr;
        dilation = n * dTr;
        meanStress = pTr;
        factor = q > 0 ? Math.min(1, qTr / q) : 0;
        tangentBulk = bulk * ((R * h) / (1 + R * m) / denomTr);
        meanFromShear = 0;
        shearFromVolume = bulk * (h / (1 + R * m) / denomTr);
        projection = -shear * factor;
        return;
      }
    }
    branch = 'cone';
    multiplier = dLambdaC;
    factor =
      m === 0
        ? (initial + hardening * (old + multiplier)) / q
        : Math.max(0, 1 - (shear * multiplier) / q);
    if (m > 0 && factor < Math.sqrt(Number.EPSILON))
      factor = Math.max(0, (-excessAtTip / q) * (shear / coneDenom));
    dilation = n * multiplier;
    meanStress = mean - bulk * dilation;
    tangentBulk = bulk * ((shear + h) / coneDenom);
    meanFromShear = -shear * ((n * bulk) / coneDenom);
    shearFromVolume = -shear * ((m * bulk) / coneDenom);
    projection = shear * (1 - factor - shear / coneDenom);
  };

  if (fCone > threshold || fCap > threshold || fTension > threshold) {
    if (hasTension && fTension > threshold) {
      const coneAtTension = q + m * pLim - radius;
      if (coneAtTension <= threshold) {
        branch = 'tension';
        meanStress = pLim;
        dilation = (mean - pLim) / bulk;
        tensionInc = dilation;
        tangentBulk = 0;
      } else {
        // Test whether pure cone/apex return already satisfies meanStress <= pLim.
        const canCheckCone = !(m > 0 && apexModulus === 0 && m * mean - radius > threshold);
        let coneWithinLimit = false;
        if (canCheckCone) {
          const pressureExcess = m * mean - radius;
          const excessAtTip = pressureExcess - (q / shear) * apexModulus;
          if (m > 0 && apexModulus > 0 && pressureExcess > 0 && excessAtTip >= 0) {
            const pApex = (radius + h * (pressureExcess / apexModulus)) / m;
            coneWithinLimit = pApex <= pLim + threshold;
          } else {
            const pCone = mean - bulk * n * (fCone / coneDenom);
            coneWithinLimit = pCone <= pLim + threshold;
          }
        }
        if (coneWithinLimit) {
          solveConeOrApex();
        } else {
          // Cone-tension corner (or zero-dilation apex at p = pLim).
          const denomT = shear + h;
          const dLambdaC = coneAtTension / denomT;
          const qRemain = q - shear * dLambdaC;
          if (qRemain > threshold) {
            branch = 'tensionCorner';
            multiplier = dLambdaC;
            factor = q > 0 ? Math.max(0, qRemain / q) : 0;
            meanStress = pLim;
            dilation = (mean - pLim) / bulk;
            tensionInc = Math.max(0, dilation - n * dLambdaC);
            tangentBulk = 0;
            projection = shear * (1 - factor - shear / denomT);
          } else {
            branch = 'tension';
            multiplier = h > 0 ? Math.max(0, (m * pLim - radius) / h) : q / shear;
            factor = 0;
            meanStress = pLim;
            dilation = (mean - pLim) / bulk;
            tensionInc = Math.max(0, dilation - n * multiplier);
            tangentBulk = 0;
          }
        }
      }
    } else if (hasCap && fCap > threshold) {
      if (R === 0) {
        const dCap = fCap / (bulk + Hc);
        const pCap = mean + bulk * dCap;
        if (q + m * pCap - radius <= threshold) {
          branch = 'cap';
          capInc = dCap;
          dilation = -dCap;
          meanStress = pCap;
          tangentBulk = bulk * (Hc / (bulk + Hc));
        } else if (
          fCone > threshold &&
          -(mean - bulk * n * (fCone / coneDenom)) - pcOld <= threshold
        ) {
          solveConeOrApex();
        } else {
          solveFlatCapCorner();
        }
      } else {
        solveEllipticalCap();
      }
    } else {
      solveConeOrApex();
    }
    if (!(
      Number.isFinite(multiplier) &&
      multiplier >= 0 &&
      Number.isFinite(capInc) &&
      capInc >= 0 &&
      Number.isFinite(tensionInc) &&
      tensionInc >= 0 &&
      factor >= 0
    ))
      throw new InvalidDeformation('Ill-conditioned Drucker-Prager return');
  }

  const increment = k * multiplier;
  const alpha = old + increment;
  const capPlasticStrain = cap0 + capInc;
  const tensionPlasticStrain = ten0 + tensionInc;
  const intercept = k * (initial + hardening * alpha);
  const pcNew = pc0 + Hc * capPlasticStrain;
  let capYieldFunction: number | undefined;
  if (hasCap) {
    if (R === 0) {
      capYieldFunction = -meanStress - pcNew;
    } else {
      const paNew = (R * intercept - pcNew) / (1 + R * m);
      const RqaNew = paNew + pcNew;
      capYieldFunction = Math.hypot(Math.min(0, meanStress - paNew), R * factor * q) - RqaNew;
    }
  }
  const diagnostic: DruckerPragerResponse = {
    branch,
    meanStress,
    plasticVolumetricStrain: plasticDilation(
      options,
      alpha,
      capPlasticStrain,
      tensionPlasticStrain
    ),
    yieldFunction: factor * q + m * meanStress - intercept,
    ...(capYieldFunction !== undefined && { capYieldFunction, capPressure: pcNew }),
  };
  const work = separate ? oldWork! + factor * q * multiplier : undefined;
  const capWork = hasCap && R > 0 ? capWork0 + capWorkInc : undefined;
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
    ...(hasCap && { capPlasticStrain }),
    ...(capWork !== undefined && { capPlasticWork: capWork }),
    ...(hasTension && { tensionPlasticStrain }),
  };
}
