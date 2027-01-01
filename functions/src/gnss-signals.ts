/** GNSS satellite ephemeris propagation, visibility/occlusion, pseudorange budget and WLS fix. */
import { defaultRng, speedOfLight } from '@danielsimonjr/mathts-functions';
import type { InteractionGroups, NumericInput, World } from '@danielsimonjr/physjs-core';
import { raycast } from './collision/queries';
import { add, length, sub } from './collision/vector';
import { fields, scalar, vector } from './continuum/common';
import { velocityAtPoint } from './dynamics/actions';
import { instrumentPose, type InstrumentMount } from './instruments';
import {
  ecefToGeodetic,
  frame,
  validateGnssReference,
  type GnssReference,
  type GnssSample,
} from './navigation';

const lightSpeed = speedOfLight.toNumeric('m/s');
if (typeof lightSpeed !== 'number') throw new TypeError('Expected speed of light in m/s');
const c: number = lightSpeed;
if (typeof c !== 'number') throw new TypeError('Expected speed of light in m/s');

// WGS84 gravitational parameter (m^3/s^2), Earth rotation rate (rad/s), mean Earth radius (m).
const EARTH_MU = 3.986005e14;
const EARTH_OMEGA = 7.2921151467e-5;
const EARTH_RADIUS = 6_371_000;
const RAD = Math.PI / 180;

/** Keplerian broadcast ephemeris for one GNSS satellite. */
export interface SatelliteEphemeris {
  /** Positive integer PRN identifier. */
  readonly prn: number;
  /** Orbital semi-major axis, metres (must exceed Earth radius). */
  readonly semiMajorAxis: number;
  /** Orbital eccentricity in [0, 0.99). Default 0. */
  readonly eccentricity?: number;
  /** Orbital inclination, radians. */
  readonly inclinationRad: number;
  /** Right ascension of ascending node at epoch in ECEF, radians. */
  readonly raanRad: number;
  /** Argument of perigee, radians. Default 0. */
  readonly argPerigeeRad?: number;
  /** Mean anomaly at epoch, radians. */
  readonly meanAnomaly0Rad: number;
  /** Reference epoch time, seconds. Default 0. */
  readonly epochSec?: number;
  /** Satellite clock bias in equivalent range, metres. Default 0. */
  readonly clockBiasM?: number;
  /** Satellite clock drift rate, m/s. Default 0. */
  readonly clockDriftMps?: number;
}

/** Propagated satellite state in Earth-centred Earth-fixed coordinates. */
export interface SatelliteEcefState {
  readonly prn: number;
  readonly positionEcef: number[];
  readonly velocityEcef: number[];
  readonly clockBiasM: number;
}

/** Configuration for a Walker-Delta GNSS constellation (defaults to a 24-SV GPS-like constellation). */
export interface WalkerConstellationOptions {
  /** Number of orbital planes (>= 1). Default 6. */
  readonly planes?: number;
  /** Satellites per orbital plane (>= 1). Default 4. */
  readonly satsPerPlane?: number;
  /** Walker phasing integer F in [0, planes - 1]. Default 1, or 0 with a single plane. */
  readonly phasing?: number;
  /** Orbital altitude above mean Earth radius, metres. Default 20_189_000 (a = 26_560_000 m). */
  readonly altitudeM?: number;
  /** Orbital inclination, degrees. Default 55. */
  readonly inclinationDeg?: number;
  /** Reference epoch time, seconds. Default 0. */
  readonly epochSec?: number;
}

/** Thin-shell ionospheric delay model. */
export interface IonosphereOptions {
  /** Vertical (zenith) group delay, metres (>= 0). Default 4.0. */
  readonly zenithDelayM?: number;
  /** Effective single-layer shell height, metres (> 0). Default 350_000. */
  readonly shellHeightM?: number;
}

/** Tropospheric hydrostatic/wet delay model. */
export interface TroposphereOptions {
  /** Sea-level zenith delay, metres (>= 0). Default 2.3. */
  readonly zenithDelayM?: number;
  /** Atmospheric pressure scale height, metres (> 0). Default 8_500. */
  readonly scaleHeightM?: number;
}

/** Elevation-dependent multipath error model. */
export interface MultipathOptions {
  /** Zero-mean elevation-weighted multipath std dev at zenith, metres (>= 0). Default 0. */
  readonly sigmaM?: number;
  /** Positive multipath bias at zenith, metres (>= 0). Default 0. */
  readonly biasM?: number;
}

/** Physical 3D scene raycast occlusion along satellite lines of sight. */
export interface GnssOcclusionOptions {
  /** Enable raycast occlusion tests against world colliders. Default true when object is passed. */
  readonly enabled?: boolean;
  /** Maximum raycast distance in world units, metres. Default 1e6. */
  readonly maxDistance?: number;
  /** Optional collision groups mask for occluders. */
  readonly groups?: InteractionGroups;
  /** If defined (>= 0), occluded satellites remain tracked as NLOS with this additional range bias (m). */
  readonly nlosBiasM?: number;
}

/** Options for satellite-based GNSS signal simulation and WLS fix estimation. */
export interface GnssSignalOptions {
  /** Satellite constellation. Defaults to a 24-SV GPS-like Walker-Delta constellation. */
  readonly constellation?: readonly SatelliteEphemeris[];
  /** Reception time, seconds. Satellites are evaluated when they sent the signal. Defaults to world.time. */
  readonly timeSec?: number;
  /** Minimum satellite elevation angle, degrees in [0, 90). Default 5. */
  readonly elevationMaskDeg?: number;
  /** Receiver clock bias in equivalent range, metres. Default 0. */
  readonly receiverClockBiasM?: number;
  /** Include Sagnac Earth-rotation range correction. Default true. */
  readonly sagnac?: boolean;
  /** Optional thin-shell ionospheric delay. Omitted disables ionosphere. */
  readonly ionosphere?: IonosphereOptions;
  /** Optional tropospheric delay. Omitted disables troposphere. */
  readonly troposphere?: TroposphereOptions;
  /** Apply broadcast atmospheric corrections in the WLS receiver model. Default false. */
  readonly applyAtmosphericCorrections?: boolean;
  /** Fraction of atmospheric delay left unmodeled when applyAtmosphericCorrections is true, in [0, 1]. Default 0. */
  readonly atmosphereResidualFraction?: number;
  /** Optional elevation-dependent multipath error model. */
  readonly multipath?: MultipathOptions;
  /** Per-satellite white pseudorange thermal noise standard deviation, metres (>= 0). Default 0. */
  readonly pseudorangeNoiseM?: number;
  /** Optional world raycast occlusion along satellite line of sight. */
  readonly occlusion?: GnssOcclusionOptions;
  /** WLS weighting scheme: 'elevation' (sin^2(E)) or 'uniform'. Default 'elevation'. */
  readonly weighting?: 'elevation' | 'uniform';
  /** Unsigned 32-bit seed for deterministic pseudorange noise/multipath draws. Default 1. */
  readonly seed?: number;
  /** Monotonic sample sequence index for deterministic seeded draws. Default 1. */
  readonly sequence?: number;
}

/** Per-satellite measurement and tracking status. */
export interface GnssObservation {
  readonly prn: number;
  readonly elevationDeg: number;
  readonly azimuthDeg: number;
  readonly geometricRangeM: number;
  readonly sagnacM: number;
  readonly ionoDelayM: number;
  readonly tropoDelayM: number;
  readonly multipathM: number;
  readonly noiseM: number;
  readonly pseudorangeM: number;
  readonly cn0DbHz: number;
  readonly occluded: boolean;
  readonly used: boolean;
}

/** GNSS sample augmented with WLS fix status, receiver clock bias, DOPs and satellite observations. */
export interface GnssSignalSample extends GnssSample {
  /** True when at least 4 usable satellites yield a well-conditioned 3D+clock WLS fix. */
  readonly fixValid: boolean;
  /** Satellites above the elevation mask (including occluded ones). */
  readonly satellitesInView: number;
  /** Satellites actually used in the WLS solution. */
  readonly satellitesUsed: number;
  readonly gdop: number;
  readonly pdop: number;
  readonly hdop: number;
  readonly vdop: number;
  readonly tdop: number;
  /** Estimated receiver clock bias in equivalent range, metres. */
  readonly clockBiasM: number;
  readonly observations: readonly GnssObservation[];
}

function validateInteger(name: string, value: number, min = 0): number {
  if (!Number.isSafeInteger(value) || value < min) throw new RangeError('invalid ' + name);
  return value;
}

function validateSatellite(sv: SatelliteEphemeris): void {
  fields('satellite ephemeris', sv, [
    'prn',
    'semiMajorAxis',
    'eccentricity',
    'inclinationRad',
    'raanRad',
    'argPerigeeRad',
    'meanAnomaly0Rad',
    'epochSec',
    'clockBiasM',
    'clockDriftMps',
  ]);
  validateInteger('prn', sv.prn, 1);
  const a = scalar('semiMajorAxis', sv.semiMajorAxis);
  if (a <= EARTH_RADIUS) throw new RangeError('semiMajorAxis must exceed Earth radius');
  if (sv.eccentricity !== undefined) {
    const e = scalar('eccentricity', sv.eccentricity, 'nonNegative');
    if (e >= 0.99) throw new RangeError('eccentricity must be < 0.99');
  }
  scalar('inclinationRad', sv.inclinationRad, 'finite');
  scalar('raanRad', sv.raanRad, 'finite');
  if (sv.argPerigeeRad !== undefined) scalar('argPerigeeRad', sv.argPerigeeRad, 'finite');
  scalar('meanAnomaly0Rad', sv.meanAnomaly0Rad, 'finite');
  if (sv.epochSec !== undefined) scalar('epochSec', sv.epochSec, 'finite');
  if (sv.clockBiasM !== undefined) scalar('clockBiasM', sv.clockBiasM, 'finite');
  if (sv.clockDriftMps !== undefined) scalar('clockDriftMps', sv.clockDriftMps, 'finite');
}

/** Validate GNSS signal simulation options up front. */
export function validateGnssSignalOptions(options: GnssSignalOptions): void {
  fields('GNSS signal options', options, [
    'constellation',
    'timeSec',
    'elevationMaskDeg',
    'receiverClockBiasM',
    'sagnac',
    'ionosphere',
    'troposphere',
    'applyAtmosphericCorrections',
    'atmosphereResidualFraction',
    'multipath',
    'pseudorangeNoiseM',
    'occlusion',
    'weighting',
    'seed',
    'sequence',
  ]);
  if (options.constellation !== undefined) {
    if (!Array.isArray(options.constellation)) throw new TypeError('expected constellation array');
    for (const sv of options.constellation) validateSatellite(sv);
  }
  if (options.timeSec !== undefined) scalar('timeSec', options.timeSec, 'finite');
  if (options.elevationMaskDeg !== undefined) {
    const mask = scalar('elevationMaskDeg', options.elevationMaskDeg, 'nonNegative');
    if (mask >= 90) throw new RangeError('elevationMaskDeg must be < 90');
  }
  if (options.receiverClockBiasM !== undefined)
    scalar('receiverClockBiasM', options.receiverClockBiasM, 'finite');
  if (options.sagnac !== undefined && typeof options.sagnac !== 'boolean')
    throw new TypeError('expected boolean sagnac');
  if (options.ionosphere !== undefined) {
    fields('ionosphere', options.ionosphere, ['zenithDelayM', 'shellHeightM']);
    if (options.ionosphere.zenithDelayM !== undefined)
      scalar('zenithDelayM', options.ionosphere.zenithDelayM, 'nonNegative');
    if (options.ionosphere.shellHeightM !== undefined)
      scalar('shellHeightM', options.ionosphere.shellHeightM);
  }
  if (options.troposphere !== undefined) {
    fields('troposphere', options.troposphere, ['zenithDelayM', 'scaleHeightM']);
    if (options.troposphere.zenithDelayM !== undefined)
      scalar('zenithDelayM', options.troposphere.zenithDelayM, 'nonNegative');
    if (options.troposphere.scaleHeightM !== undefined)
      scalar('scaleHeightM', options.troposphere.scaleHeightM);
  }
  if (
    options.applyAtmosphericCorrections !== undefined &&
    typeof options.applyAtmosphericCorrections !== 'boolean'
  )
    throw new TypeError('expected boolean applyAtmosphericCorrections');
  if (options.atmosphereResidualFraction !== undefined) {
    const frac = scalar(
      'atmosphereResidualFraction',
      options.atmosphereResidualFraction,
      'nonNegative'
    );
    if (frac > 1) throw new RangeError('atmosphereResidualFraction must be in [0, 1]');
  }
  if (options.multipath !== undefined) {
    fields('multipath', options.multipath, ['sigmaM', 'biasM']);
    if (options.multipath.sigmaM !== undefined)
      scalar('sigmaM', options.multipath.sigmaM, 'nonNegative');
    if (options.multipath.biasM !== undefined)
      scalar('biasM', options.multipath.biasM, 'nonNegative');
  }
  if (options.pseudorangeNoiseM !== undefined)
    scalar('pseudorangeNoiseM', options.pseudorangeNoiseM, 'nonNegative');
  if (options.occlusion !== undefined) {
    fields('occlusion', options.occlusion, ['enabled', 'maxDistance', 'groups', 'nlosBiasM']);
    if (options.occlusion.enabled !== undefined && typeof options.occlusion.enabled !== 'boolean')
      throw new TypeError('expected boolean occlusion.enabled');
    if (options.occlusion.maxDistance !== undefined)
      scalar('maxDistance', options.occlusion.maxDistance);
    if (options.occlusion.nlosBiasM !== undefined)
      scalar('nlosBiasM', options.occlusion.nlosBiasM, 'nonNegative');
  }
  if (
    options.weighting !== undefined &&
    options.weighting !== 'elevation' &&
    options.weighting !== 'uniform'
  )
    throw new RangeError('unknown weighting scheme');
  if (options.seed !== undefined) {
    const seed = validateInteger('seed', options.seed, 0);
    if (seed > 0xffffffff) throw new RangeError('expected a 32-bit seed');
  }
  if (options.sequence !== undefined) validateInteger('sequence', options.sequence, 0);
}

/** Generate a symmetric Walker-Delta GNSS constellation (default: 24-SV GPS-like 6x4 at 55 deg). */
export function createWalkerConstellation(
  options: WalkerConstellationOptions = {}
): SatelliteEphemeris[] {
  fields('Walker constellation', options, [
    'planes',
    'satsPerPlane',
    'phasing',
    'altitudeM',
    'inclinationDeg',
    'epochSec',
  ]);
  const planes = options.planes === undefined ? 6 : validateInteger('planes', options.planes, 1);
  const satsPerPlane =
    options.satsPerPlane === undefined
      ? 4
      : validateInteger('satsPerPlane', options.satsPerPlane, 1);
  const phasing =
    options.phasing === undefined
      ? Math.min(1, planes - 1)
      : validateInteger('phasing', options.phasing, 0);
  if (phasing >= planes) throw new RangeError('phasing must be < planes');
  const altitudeM =
    options.altitudeM === undefined ? 20_189_000 : scalar('altitudeM', options.altitudeM);
  const inclinationDeg =
    options.inclinationDeg === undefined
      ? 55
      : scalar('inclinationDeg', options.inclinationDeg, 'finite');
  const epochSec =
    options.epochSec === undefined ? 0 : scalar('epochSec', options.epochSec, 'finite');
  const total = planes * satsPerPlane;
  const semiMajorAxis = EARTH_RADIUS + altitudeM;
  const inclinationRad = inclinationDeg * RAD;
  const result: SatelliteEphemeris[] = [];
  let prn = 1;
  for (let p = 0; p < planes; p++) {
    const raanRad = (2 * Math.PI * p) / planes;
    for (let s = 0; s < satsPerPlane; s++) {
      const meanAnomaly0Rad =
        (2 * Math.PI * s) / satsPerPlane + (2 * Math.PI * phasing * p) / total;
      result.push({
        prn: prn++,
        semiMajorAxis,
        eccentricity: 0,
        inclinationRad,
        raanRad,
        argPerigeeRad: 0,
        meanAnomaly0Rad,
        epochSec,
      });
    }
  }
  return result;
}

const DEFAULT_CONSTELLATION: readonly SatelliteEphemeris[] = createWalkerConstellation();

/** Solve E - e sin E = M for the eccentric anomaly of an elliptic orbit. */
function eccentricAnomaly(meanAnomaly: number, e: number): number {
  const M = meanAnomaly - 2 * Math.PI * Math.round(meanAnomaly / (2 * Math.PI));
  // From M, Newton's method can jump far away on a very eccentric orbit. From pi it is monotone.
  let E = e < 0.8 ? M : M < 0 ? -Math.PI : Math.PI;
  for (let iter = 0; iter < 64; iter++) {
    const dE = (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E));
    E -= dE;
    if (Math.abs(dE) <= 1e-13) return E;
  }
  // Rounding can keep the last step just above the limit, so accept a solved equation.
  if (Math.abs(E - e * Math.sin(E) - M) <= 1e-12) return E;
  throw new RangeError('eccentric anomaly did not converge');
}

/** Propagate a Keplerian satellite ephemeris into ECEF position, velocity and clock bias. */
export function propagateSatelliteEcef(
  sv: SatelliteEphemeris,
  timeSec: number
): SatelliteEcefState {
  validateSatellite(sv);
  const t = scalar('timeSec', timeSec, 'finite');
  const dt = t - (sv.epochSec ?? 0);
  const a = sv.semiMajorAxis;
  const e = sv.eccentricity ?? 0;
  const n = Math.sqrt(EARTH_MU / (a * a * a));
  const M = sv.meanAnomaly0Rad + n * dt;
  const E = e > 0 ? eccentricAnomaly(M, e) : M;
  const cosE = Math.cos(E);
  const sinE = Math.sin(E);
  const sqrtOneMinusE2 = Math.sqrt(1 - e * e);
  const nu = Math.atan2(sqrtOneMinusE2 * sinE, cosE - e);
  const r = a * (1 - e * cosE);
  const u = (sv.argPerigeeRad ?? 0) + nu;
  const cosU = Math.cos(u);
  const sinU = Math.sin(u);
  const xp = r * cosU;
  const yp = r * sinU;

  // Orbital-plane velocity via vis-viva angular momentum h = sqrt(mu * a * (1 - e^2)).
  const hOrb = Math.sqrt(EARTH_MU * a * (1 - e * e));
  const vr = (EARTH_MU / hOrb) * e * Math.sin(nu);
  const vt = hOrb / r;
  const vxp = vr * cosU - vt * sinU;
  const vyp = vr * sinU + vt * cosU;

  const inc = sv.inclinationRad;
  const cosI = Math.cos(inc);
  const sinI = Math.sin(inc);
  const omegaE = sv.raanRad - EARTH_OMEGA * dt;
  const cosO = Math.cos(omegaE);
  const sinO = Math.sin(omegaE);

  const x = xp * cosO - yp * cosI * sinO;
  const y = xp * sinO + yp * cosI * cosO;
  const z = yp * sinI;

  // d/dt [R_z(-EARTH_OMEGA * dt) * r_eci] = R_z * v_eci + [EARTH_OMEGA * y, -EARTH_OMEGA * x, 0].
  const vx = vxp * cosO - vyp * cosI * sinO + EARTH_OMEGA * y;
  const vy = vxp * sinO + vyp * cosI * cosO - EARTH_OMEGA * x;
  const vz = vyp * sinI;

  const clockBiasM = (sv.clockBiasM ?? 0) + (sv.clockDriftMps ?? 0) * dt;
  return {
    prn: sv.prn,
    positionEcef: [x, y, z],
    velocityEcef: [vx, vy, vz],
    clockBiasM,
  };
}

/**
 * Smallest accepted elimination pivot, relative to the largest diagonal entry of the normal matrix.
 * The rows are unit line-of-sight vectors and a clock column of ones, so rounding leaves a
 * rank-deficient matrix with pivots near 1e-14 (hundreds of epsilons), not exact zeros. A ratio of
 * 1e-10 rejects that noise. It does not bound the conditioning, because row pivoting can split one
 * small eigenvalue across two pivots; MAX_GDOP does that.
 */
const MIN_PIVOT_RATIO = 1e-10;

/** Largest accepted GDOP. At 1e5, 1 m of pseudorange error can move the fix by about 100 km. */
const MAX_GDOP = 1e5;

/**
 * Step length in metres that ends the iteration. Rounding of a range is near 1e-8 m and the GDOP
 * multiplies it, so near MAX_GDOP no step gets below about 1e-3 m. The error after the last step
 * is far below this length: each iteration reduces the error by a factor of 1e5 or more.
 */
const FINAL_STEP = 1e-2;

const minPivot = (a: readonly number[]) =>
  MIN_PIVOT_RATIO * Math.max(Math.abs(a[0]!), Math.abs(a[5]!), Math.abs(a[10]!), Math.abs(a[15]!));

/** Solve 4x4 linear system A * x = b via Gaussian elimination with partial pivoting. */
function solve4x4(aIn: readonly number[], bIn: readonly number[]): number[] | undefined {
  const m = [
    [aIn[0]!, aIn[1]!, aIn[2]!, aIn[3]!, bIn[0]!],
    [aIn[4]!, aIn[5]!, aIn[6]!, aIn[7]!, bIn[1]!],
    [aIn[8]!, aIn[9]!, aIn[10]!, aIn[11]!, bIn[2]!],
    [aIn[12]!, aIn[13]!, aIn[14]!, aIn[15]!, bIn[3]!],
  ];
  const floor = minPivot(aIn);
  for (let col = 0; col < 4; col++) {
    let pivotRow = col;
    let pivotAbs = Math.abs(m[col]![col]!);
    for (let r = col + 1; r < 4; r++) {
      const v = Math.abs(m[r]![col]!);
      if (v > pivotAbs) {
        pivotAbs = v;
        pivotRow = r;
      }
    }
    if (!Number.isFinite(pivotAbs) || pivotAbs <= floor) return undefined;
    if (pivotRow !== col) {
      const tmp = m[col]!;
      m[col] = m[pivotRow]!;
      m[pivotRow] = tmp;
    }
    const diag = m[col]![col]!;
    for (let r = col + 1; r < 4; r++) {
      const factor = m[r]![col]! / diag;
      for (let k = col; k < 5; k++) m[r]![k] = m[r]![k]! - factor * m[col]![k]!;
    }
  }
  const x = [0, 0, 0, 0];
  for (let r = 3; r >= 0; r--) {
    let sum = m[r]![4]!;
    for (let k = r + 1; k < 4; k++) sum -= m[r]![k]! * x[k]!;
    x[r] = sum / m[r]![r]!;
    if (!Number.isFinite(x[r])) return undefined;
  }
  return x;
}

/** Invert a 4x4 matrix via Gauss-Jordan with partial pivoting. Returns flat 16-entry row-major array. */
function invert4x4(aIn: readonly number[]): number[] | undefined {
  const m = [
    [aIn[0]!, aIn[1]!, aIn[2]!, aIn[3]!, 1, 0, 0, 0],
    [aIn[4]!, aIn[5]!, aIn[6]!, aIn[7]!, 0, 1, 0, 0],
    [aIn[8]!, aIn[9]!, aIn[10]!, aIn[11]!, 0, 0, 1, 0],
    [aIn[12]!, aIn[13]!, aIn[14]!, aIn[15]!, 0, 0, 0, 1],
  ];
  const floor = minPivot(aIn);
  for (let col = 0; col < 4; col++) {
    let pivotRow = col;
    let pivotAbs = Math.abs(m[col]![col]!);
    for (let r = col + 1; r < 4; r++) {
      const v = Math.abs(m[r]![col]!);
      if (v > pivotAbs) {
        pivotAbs = v;
        pivotRow = r;
      }
    }
    if (!Number.isFinite(pivotAbs) || pivotAbs <= floor) return undefined;
    if (pivotRow !== col) {
      const tmp = m[col]!;
      m[col] = m[pivotRow]!;
      m[pivotRow] = tmp;
    }
    const diag = m[col]![col]!;
    for (let k = 0; k < 8; k++) m[col]![k] = m[col]![k]! / diag;
    for (let r = 0; r < 4; r++) {
      if (r === col) continue;
      const factor = m[r]![col]!;
      for (let k = 0; k < 8; k++) m[r]![k] = m[r]![k]! - factor * m[col]![k]!;
    }
  }
  const inv: number[] = [];
  for (let r = 0; r < 4; r++) {
    for (let k = 4; k < 8; k++) {
      const v = m[r]![k]!;
      if (!Number.isFinite(v)) return undefined;
      inv.push(v);
    }
  }
  return inv;
}

const worldToEnu = (v: readonly number[]) => [v[0]!, -v[2]!, v[1]!];

function seededNormal(seed: number, sequence: number, prn: number, channel: number): number {
  const arr = defaultRng([seed, channel, sequence >>> 0, prn]).standardNormal(1) as Float64Array;
  return arr[0]!;
}

/**
 * State of a satellite when it sent the signal that arrives at `timeSec`. The Sagnac term takes
 * the rotation of the Earth during the travel, because both positions are in the rotating frame.
 */
function transmittingSatellite(
  sv: SatelliteEphemeris,
  timeSec: number,
  receiver: readonly number[],
  useSagnac: boolean
) {
  let travelM = 0;
  // Each pass reduces the error by the satellite speed over the speed of light, about 1e-5.
  for (let pass = 0; ; pass++) {
    const state = propagateSatelliteEcef(sv, timeSec - travelM / c);
    const [x, y] = state.positionEcef;
    const diffEcef = sub(state.positionEcef, receiver);
    const geometricRangeM = length(diffEcef);
    const sagnacM = useSagnac ? (EARTH_OMEGA / c) * (x! * receiver[1]! - y! * receiver[0]!) : 0;
    if (pass === 4) return { state, diffEcef, geometricRangeM, sagnacM };
    travelM = geometricRangeM + sagnacM;
  }
}

/**
 * Simulate GNSS satellite visibility, raycast occlusion, atmospheric/multipath pseudorange errors,
 * and solve a 4-state (ECEF position + receiver clock bias) weighted least-squares navigation fix.
 */
export function readGnssSignal(
  world: World,
  mount: InstrumentMount,
  reference: GnssReference,
  options: GnssSignalOptions = {},
  positionErrorEnu?: NumericInput
): GnssSignalSample {
  validateGnssReference(reference);
  validateGnssSignalOptions(options);
  const pose = instrumentPose(world, mount);
  const base = frame(reference);
  const trueOffsetEnu = worldToEnu(pose.position);
  const trueEcef = add(base.origin, base.toEcef(trueOffsetEnu));
  const trueFix = ecefToGeodetic(trueEcef, reference.longitude);
  const rxFrame = frame(trueFix);

  const constellation = options.constellation ?? DEFAULT_CONSTELLATION;
  const timeSec = options.timeSec ?? world.time;
  const elevationMaskDeg = options.elevationMaskDeg ?? 5;
  const receiverClockBiasM = options.receiverClockBiasM ?? 0;
  const useSagnac = options.sagnac !== false;
  const applyAtmCorr = options.applyAtmosphericCorrections === true;
  const atmResidualFrac = options.atmosphereResidualFraction ?? 0;
  const weighting = options.weighting ?? 'elevation';
  const seed = options.seed ?? 1;
  const sequence = options.sequence ?? 1;
  const noiseSigma = options.pseudorangeNoiseM ?? 0;

  const occlusionEnabled = options.occlusion !== undefined && options.occlusion.enabled !== false;
  const occlusionMaxDist = options.occlusion?.maxDistance ?? 1e6;
  const occlusionGroups = options.occlusion?.groups;
  const nlosBiasM = options.occlusion?.nlosBiasM;

  interface UsedSat {
    readonly satPos: number[];
    readonly svClockBiasM: number;
    readonly pseudorangeM: number;
    readonly atmCorrectionM: number;
    readonly sinEl: number;
  }

  const observations: GnssObservation[] = [];
  const usedSats: UsedSat[] = [];
  let satellitesInView = 0;

  for (const sv of constellation) {
    const { state, diffEcef, geometricRangeM, sagnacM } = transmittingSatellite(
      sv,
      timeSec,
      trueEcef,
      useSagnac
    );
    const losEnu = rxFrame.toEnu(diffEcef);
    const sinEl = Math.max(-1, Math.min(1, losEnu[2]! / geometricRangeM));
    const elevationRad = Math.asin(sinEl);
    const elevationDeg = elevationRad / RAD;
    let azimuthDeg = Math.atan2(losEnu[0]!, losEnu[1]!) / RAD;
    if (azimuthDeg < 0) azimuthDeg += 360;

    const aboveMask = elevationDeg >= elevationMaskDeg;
    if (!aboveMask) {
      observations.push({
        prn: sv.prn,
        elevationDeg,
        azimuthDeg,
        geometricRangeM,
        sagnacM: 0,
        ionoDelayM: 0,
        tropoDelayM: 0,
        multipathM: 0,
        noiseM: 0,
        pseudorangeM: NaN,
        cn0DbHz: 0,
        occluded: false,
        used: false,
      });
      continue;
    }

    satellitesInView++;

    let occluded = false;
    if (occlusionEnabled) {
      // Map receiver-frame ENU unit LOS into world tangent coordinates (+X east, +Y up, -Z north).
      const losWorldEnu = base.toEnu(diffEcef);
      const worldDir = [
        losWorldEnu[0]! / geometricRangeM,
        losWorldEnu[2]! / geometricRangeM,
        -losWorldEnu[1]! / geometricRangeM,
      ];
      const filter =
        occlusionGroups !== undefined
          ? { excludeBody: mount.body, excludeSensors: true, groups: occlusionGroups }
          : { excludeBody: mount.body, excludeSensors: true };
      // A collider behind the satellite does not block it.
      const reach = Math.min(occlusionMaxDist, geometricRangeM);
      const hit = raycast(world, pose.position, worldDir, reach, filter);
      occluded = hit !== undefined;
    }

    const used = !occluded || nlosBiasM !== undefined;

    let ionoDelayM = 0;
    if (options.ionosphere !== undefined) {
      const zIono = options.ionosphere.zenithDelayM ?? 4.0;
      const hIon = options.ionosphere.shellHeightM ?? 350_000;
      const ratio = (EARTH_RADIUS * Math.cos(elevationRad)) / (EARTH_RADIUS + hIon);
      const obliquity = 1 / Math.sqrt(Math.max(1e-6, 1 - ratio * ratio));
      ionoDelayM = zIono * obliquity;
    }

    let tropoDelayM = 0;
    if (options.troposphere !== undefined) {
      const zTropo = options.troposphere.zenithDelayM ?? 2.3;
      const scaleH = options.troposphere.scaleHeightM ?? 8_500;
      const altitudeDecay = Math.exp(-Math.max(0, trueFix.altitude) / scaleH);
      const tanE = Math.tan(Math.max(elevationRad, 1e-4));
      const mapping = 1 / (Math.max(sinEl, 1e-4) + 0.00143 / (tanE + 0.0445));
      tropoDelayM = zTropo * altitudeDecay * mapping;
    }

    let multipathM = occluded && nlosBiasM !== undefined ? nlosBiasM : 0;
    if (options.multipath !== undefined) {
      const sinFloor = Math.max(sinEl, 0.05);
      const mpBias = options.multipath.biasM ?? 0;
      const mpSigma = options.multipath.sigmaM ?? 0;
      multipathM += mpBias / sinFloor;
      if (mpSigma > 0) multipathM += (mpSigma / sinFloor) * seededNormal(seed, sequence, sv.prn, 2);
    }

    const noiseM = noiseSigma > 0 ? noiseSigma * seededNormal(seed, sequence, sv.prn, 1) : 0;
    const pseudorangeM =
      geometricRangeM +
      sagnacM +
      receiverClockBiasM -
      state.clockBiasM +
      ionoDelayM +
      tropoDelayM +
      multipathM +
      noiseM;
    const cn0DbHz = Math.max(10, 48 - 10 * (1 - Math.max(0, sinEl)) - (occluded ? 12 : 0));

    observations.push({
      prn: sv.prn,
      elevationDeg,
      azimuthDeg,
      geometricRangeM,
      sagnacM,
      ionoDelayM,
      tropoDelayM,
      multipathM,
      noiseM,
      pseudorangeM,
      cn0DbHz,
      occluded,
      used,
    });

    if (used) {
      usedSats.push({
        satPos: state.positionEcef,
        svClockBiasM: state.clockBiasM,
        pseudorangeM,
        atmCorrectionM: applyAtmCorr ? (1 - atmResidualFrac) * (ionoDelayM + tropoDelayM) : 0,
        sinEl,
      });
    }
  }

  const invalidSample = (): GnssSignalSample => ({
    time: world.time,
    latitude: NaN,
    longitude: NaN,
    altitude: NaN,
    velocityEnu: [NaN, NaN, NaN],
    fixValid: false,
    satellitesInView,
    satellitesUsed: usedSats.length,
    gdop: Infinity,
    pdop: Infinity,
    hdop: Infinity,
    vdop: Infinity,
    tdop: Infinity,
    clockBiasM: NaN,
    observations,
  });

  if (usedSats.length < 4) return invalidSample();

  // Weighted least-squares Gauss-Newton over [x, y, z, b_rx] initialized at reference origin.
  const est = [base.origin[0]!, base.origin[1]!, base.origin[2]!, 0];
  let converged = false;
  let lastHth: number[] | undefined;

  for (let iter = 0; iter < 16; iter++) {
    const nMat = new Array<number>(16).fill(0);
    const hth = new Array<number>(16).fill(0);
    const rhs = [0, 0, 0, 0];

    for (const sat of usedSats) {
      const dx = sat.satPos[0]! - est[0]!;
      const dy = sat.satPos[1]! - est[1]!;
      const dz = sat.satPos[2]! - est[2]!;
      const rho = Math.hypot(dx, dy, dz);
      if (rho <= 1) return invalidSample();
      const sagnacHat = useSagnac
        ? (EARTH_OMEGA / c) * (sat.satPos[0]! * est[1]! - sat.satPos[1]! * est[0]!)
        : 0;
      const predicted = rho + sagnacHat + est[3]! - sat.svClockBiasM + sat.atmCorrectionM;
      const residual = sat.pseudorangeM - predicted;
      const row = [-dx / rho, -dy / rho, -dz / rho, 1];
      const sinFloor = Math.max(sat.sinEl, 0.05);
      const w = weighting === 'uniform' ? 1 : sinFloor * sinFloor;

      for (let r = 0; r < 4; r++) {
        rhs[r] = rhs[r]! + w * row[r]! * residual;
        for (let k = 0; k < 4; k++) {
          const prod = row[r]! * row[k]!;
          nMat[r * 4 + k] = nMat[r * 4 + k]! + w * prod;
          hth[r * 4 + k] = hth[r * 4 + k]! + prod;
        }
      }
    }

    lastHth = hth;
    const step = solve4x4(nMat, rhs);
    if (!step) return invalidSample();
    est[0] = est[0]! + step[0]!;
    est[1] = est[1]! + step[1]!;
    est[2] = est[2]! + step[2]!;
    est[3] = est[3]! + step[3]!;
    if (Math.hypot(step[0]!, step[1]!, step[2]!, step[3]!) < FINAL_STEP) {
      converged = true;
      break;
    }
  }

  if (!converged || !lastHth) return invalidSample();

  const qEcef = invert4x4(lastHth);
  if (!qEcef) return invalidSample();

  let solvedEcef = [est[0]!, est[1]!, est[2]!];
  if (positionErrorEnu !== undefined) {
    solvedEcef = add(solvedEcef, base.toEcef(vector('position error', positionErrorEnu)));
  }

  let fix: GnssReference;
  try {
    fix = ecefToGeodetic(solvedEcef, reference.longitude);
  } catch {
    return invalidSample();
  }

  const fixFrame = frame(fix);
  // Rotate top-left 3x3 of Q_ecef into local ENU to compute HDOP and VDOP.
  const eVec = fixFrame.toEcef([1, 0, 0]);
  const nVec = fixFrame.toEcef([0, 1, 0]);
  const uVec = fixFrame.toEcef([0, 0, 1]);
  const quad = (v: readonly number[]) => {
    let sum = 0;
    for (let r = 0; r < 3; r++) {
      for (let k = 0; k < 3; k++) sum += v[r]! * qEcef[r * 4 + k]! * v[k]!;
    }
    return sum;
  };
  const qE = quad(eVec);
  const qN = quad(nVec);
  const qU = quad(uVec);
  const qT = qEcef[15]!;
  // A covariance diagonal is positive; anything else means the inversion lost all precision.
  if (![qE, qN, qU, qT].every((q) => q > 0)) return invalidSample();
  const hdop = Math.sqrt(Math.max(0, qE + qN));
  const vdop = Math.sqrt(Math.max(0, qU));
  const pdop = Math.sqrt(Math.max(0, qEcef[0]! + qEcef[5]! + qEcef[10]!));
  const tdop = Math.sqrt(Math.max(0, qT));
  const gdop = Math.sqrt(Math.max(0, pdop * pdop + tdop * tdop));
  if (!(gdop <= MAX_GDOP)) return invalidSample();

  const velocityEcef = base.toEcef(worldToEnu(velocityAtPoint(world, mount.body, pose.position)));
  const velocityEnu = vector('ENU velocity', fixFrame.toEnu(velocityEcef));

  return {
    time: world.time,
    ...fix,
    velocityEnu,
    fixValid: true,
    satellitesInView,
    satellitesUsed: usedSats.length,
    gdop,
    pdop,
    hdop,
    vdop,
    tdop,
    clockBiasM: est[3]!,
    observations,
  };
}
