/** Multi-axle wheel layout normalization, Ackermann/4WS/crab steering, and per-axle load helpers. */
import { fields, scalar } from './continuum/common';

/** Multi-axle steering kinematics mode. */
export type VehicleSteeringMode = 'ackermann' | 'counter' | 'crab';

const STEERING_MODES: readonly VehicleSteeringMode[] = ['ackermann', 'counter', 'crab'];

/** Configuration of one left/right wheel axle in chassis coordinates (+Z forward, +Y up). */
export interface VehicleAxleOptions {
  /** Longitudinal station in chassis local +Z, m. */
  readonly z: number;
  /** Left-to-right wheel centre distance, m. Defaults to vehicle.track. */
  readonly track?: number;
  /** Suspension mount height relative to chassis origin, m. Defaults to vehicle.anchorY. */
  readonly anchorY?: number;
  /** Wheel radius, m. Defaults to vehicle.radius. */
  readonly radius?: number;
  /** Suspension free length, m. Defaults to vehicle.restLength. */
  readonly restLength?: number;
  /** Suspension or radial spring stiffness, N/m. Defaults to vehicle.stiffness. */
  readonly stiffness?: number;
  /** Suspension or radial damping, N s/m. Defaults to vehicle.damping. */
  readonly damping?: number;
  /** Steering gain relative to maxSteer (+1 front, 0 unsteered, -1 counter-steer rear). Defaults to 0. */
  readonly steerRatio?: number;
  /** Nonnegative drive torque split weight (normalized across axles). Defaults to equal split. */
  readonly drive?: number;
  /** Nonnegative brake torque split weight (normalized across axles). Defaults to equal split. */
  readonly brake?: number;
  /** Optional cross-axle limited-slip torque cap for inertial tires without shaftDrive, N m. */
  readonly limitedSlipTorque?: number;
}

/** Validated, fully resolved axle layout used internally by createVehicle and applyVehicle. */
export interface ResolvedVehicleAxle {
  readonly z: number;
  readonly track: number;
  readonly anchorY: number;
  readonly radius: number;
  readonly restLength: number;
  readonly stiffness: number;
  readonly damping: number;
  readonly steerRatio: number;
  readonly driveShare: number;
  readonly brakeShare: number;
  readonly limitedSlipTorque: number;
}

export interface AxleFallbackDefaults {
  readonly wheelbase?: number;
  readonly track: number;
  readonly anchorY: number;
  readonly radius: number;
  readonly restLength: number;
  readonly stiffness: number;
  readonly damping: number;
  readonly frontDrive?: number;
  readonly frontBrake?: number;
  readonly rearSteerRatio?: number;
  readonly axles?: readonly VehicleAxleOptions[];
}

export function checkedSteeringMode(mode: unknown): VehicleSteeringMode {
  if (mode === undefined) return 'ackermann';
  if (typeof mode !== 'string' || !STEERING_MODES.includes(mode as VehicleSteeringMode))
    throw new RangeError('unknown vehicle steeringMode');
  return mode as VehicleSteeringMode;
}

function normalizeWeights(name: string, raw: readonly (number | undefined)[]): number[] {
  const anySpecified = raw.some((v) => v !== undefined);
  if (!anySpecified) {
    const share = 1 / raw.length;
    return raw.map(() => share);
  }
  const weights = raw.map((v) => (v === undefined ? 0 : scalar(name, v, 'nonNegative')));
  const sum = weights.reduce((total, w) => total + w, 0);
  if (!(sum > 0)) throw new RangeError(`${name} weights must sum to a positive value`);
  return weights.map((w) => w / sum);
}

/** Resolve either a legacy 2-axle descriptor or an arbitrary N-axle descriptor into normalized axles. */
export function resolveVehicleAxles(o: AxleFallbackDefaults): {
  readonly axles: readonly ResolvedVehicleAxle[];
  readonly wheelbase: number;
  readonly frontDrive: number;
  readonly frontBrake: number;
} {
  if (o.axles === undefined) {
    const wheelbase = scalar('wheelbase', o.wheelbase);
    const frontDrive = scalar('frontDrive', o.frontDrive, 'unitInterval');
    const frontBrake = scalar('frontBrake', o.frontBrake, 'unitInterval');
    const rearSteer =
      o.rearSteerRatio === undefined ? 0 : scalar('rearSteerRatio', o.rearSteerRatio, 'finite');
    return {
      wheelbase,
      frontDrive,
      frontBrake,
      axles: Object.freeze([
        Object.freeze({
          z: wheelbase / 2,
          track: o.track,
          anchorY: o.anchorY,
          radius: o.radius,
          restLength: o.restLength,
          stiffness: o.stiffness,
          damping: o.damping,
          steerRatio: 1,
          driveShare: frontDrive,
          brakeShare: frontBrake,
          limitedSlipTorque: 0,
        }),
        Object.freeze({
          z: -wheelbase / 2,
          track: o.track,
          anchorY: o.anchorY,
          radius: o.radius,
          restLength: o.restLength,
          stiffness: o.stiffness,
          damping: o.damping,
          steerRatio: rearSteer,
          driveShare: 1 - frontDrive,
          brakeShare: 1 - frontBrake,
          limitedSlipTorque: 0,
        }),
      ]),
    };
  }
  if (o.rearSteerRatio !== undefined)
    throw new RangeError('rearSteerRatio cannot be combined with axles');
  if (!Array.isArray(o.axles) || o.axles.length < 2)
    throw new TypeError('Expected at least two vehicle axles');
  const allowed = [
    'z',
    'track',
    'anchorY',
    'radius',
    'restLength',
    'stiffness',
    'damping',
    'steerRatio',
    'drive',
    'brake',
    'limitedSlipTorque',
  ];
  const rawDrives: (number | undefined)[] = [];
  const rawBrakes: (number | undefined)[] = [];
  const parsed = o.axles.map((raw) => {
    fields('vehicle axle', raw, allowed);
    const z = scalar('axle z', raw.z, 'finite');
    const track = raw.track === undefined ? o.track : scalar('axle track', raw.track);
    const anchorY =
      raw.anchorY === undefined ? o.anchorY : scalar('axle anchorY', raw.anchorY, 'finite');
    const radius = raw.radius === undefined ? o.radius : scalar('axle radius', raw.radius);
    const restLength =
      raw.restLength === undefined ? o.restLength : scalar('axle restLength', raw.restLength);
    const stiffness =
      raw.stiffness === undefined ? o.stiffness : scalar('axle stiffness', raw.stiffness);
    const damping =
      raw.damping === undefined ? o.damping : scalar('axle damping', raw.damping, 'nonNegative');
    const steerRatio =
      raw.steerRatio === undefined ? 0 : scalar('axle steerRatio', raw.steerRatio, 'finite');
    const limitedSlipTorque =
      raw.limitedSlipTorque === undefined
        ? 0
        : scalar('axle limitedSlipTorque', raw.limitedSlipTorque, 'nonNegative');
    rawDrives.push(raw.drive);
    rawBrakes.push(raw.brake);
    return {
      z,
      track,
      anchorY,
      radius,
      restLength,
      stiffness,
      damping,
      steerRatio,
      limitedSlipTorque,
    };
  });
  let zMin = Infinity,
    zMax = -Infinity;
  for (const a of parsed) {
    if (a.z < zMin) zMin = a.z;
    if (a.z > zMax) zMax = a.z;
  }
  const wheelbase = zMax - zMin;
  if (!(wheelbase > 0)) throw new RangeError('Vehicle axles must span a positive wheelbase');
  if (o.wheelbase !== undefined) scalar('wheelbase', o.wheelbase);
  const drives = normalizeWeights('axle drive', rawDrives);
  const brakes = normalizeWeights('axle brake', rawBrakes);
  const axles = Object.freeze(
    parsed.map((a, i) =>
      Object.freeze({
        ...a,
        driveShare: drives[i]!,
        brakeShare: brakes[i]!,
      })
    )
  );
  return {
    axles,
    wheelbase,
    frontDrive: drives[0]!,
    frontBrake: brakes[0]!,
  };
}

function effectiveRatios(
  axles: readonly ResolvedVehicleAxle[],
  mode: VehicleSteeringMode
): readonly number[] {
  if (mode === 'ackermann') return axles.map((a) => a.steerRatio);
  if (mode === 'crab') return axles.map((a) => (a.steerRatio === 0 ? 0 : 1));
  let zMin = Infinity,
    zMax = -Infinity;
  for (const a of axles) {
    if (a.z < zMin) zMin = a.z;
    if (a.z > zMax) zMax = a.z;
  }
  const zMid = 0.5 * (zMin + zMax);
  return axles.map((a) => {
    if (a.steerRatio === 0) return 0;
    const dz = a.z - zMid;
    return Math.abs(dz) <= 1e-9 ? 0 : Math.sign(dz) * Math.abs(a.steerRatio);
  });
}

function turnCenterZ(
  axles: readonly ResolvedVehicleAxle[],
  ratios: readonly number[],
  explicitCenterZ?: number
): number | undefined {
  if (explicitCenterZ !== undefined) return explicitCenterZ;
  let unsteeredSum = 0,
    unsteeredCount = 0;
  for (let i = 0; i < axles.length; i++) {
    if (ratios[i] === 0) {
      unsteeredSum += axles[i]!.z;
      unsteeredCount++;
    }
  }
  if (unsteeredCount > 0) return unsteeredSum / unsteeredCount;
  // All axles steered: fit k(z) = m * z + b to locate the shared neutral line k(Z_icr) = 0.
  const n = axles.length;
  let zBar = 0,
    kBar = 0;
  for (let i = 0; i < n; i++) {
    zBar += axles[i]!.z;
    kBar += ratios[i]!;
  }
  zBar /= n;
  kBar /= n;
  let varZ = 0,
    cov = 0;
  for (let i = 0; i < n; i++) {
    const dz = axles[i]!.z - zBar;
    varZ += dz * dz;
    cov += dz * (ratios[i]! - kBar);
  }
  if (varZ <= 1e-18) return undefined;
  const slope = cov / varZ;
  if (Math.abs(slope) <= 1e-9) return undefined;
  const intercept = kBar - slope * zBar;
  return -intercept / slope;
}

/** Validate that full-lock steering does not turn any inner wheel past ±90 degrees. */
export function validateMultiAxleSteering(
  axles: readonly ResolvedVehicleAxle[],
  maxSteer: number,
  mode: VehicleSteeringMode,
  explicitCenterZ?: number
): void {
  if (maxSteer >= Math.PI / 2)
    throw new RangeError('Steering would turn an inner wheel past 90 degrees');
  if (mode === 'crab') return;
  const ratios = effectiveRatios(axles, mode);
  const zIcr = turnCenterZ(axles, ratios, explicitCenterZ);
  if (zIcr === undefined) return;
  const tanMax = Math.tan(maxSteer);
  for (let i = 0; i < axles.length; i++) {
    const k = ratios[i]!;
    if (k === 0) continue;
    const dz = axles[i]!.z - zIcr;
    if (Math.abs(dz) <= 1e-9) continue;
    const curvature = Math.abs((k * tanMax) / dz);
    if (curvature * (axles[i]!.track / 2) >= 1)
      throw new RangeError('Steering would turn an inner wheel past 90 degrees');
  }
}

/**
 * Two-axle Ackermann angles without rear steering. The floating-point operations
 * match the four-wheel controller, so existing vehicles replay unchanged.
 */
export function legacySteerAngles(
  wheelbase: number,
  track: number,
  maxSteer: number,
  steering: number
): number[] {
  const curvature = Math.tan(maxSteer * steering) / wheelbase;
  const x = track / 2;
  return [
    Math.atan2(wheelbase * curvature, 1 - -x * curvature),
    Math.atan2(wheelbase * curvature, 1 - x * curvature),
    0,
    0,
  ];
}

/** Compute per-wheel steering angles (radians, positive toward +X) for all 2N wheels. */
export function computeWheelSteerAngles(
  axles: readonly ResolvedVehicleAxle[],
  maxSteer: number,
  steering: number,
  mode: VehicleSteeringMode,
  explicitCenterZ?: number
): number[] {
  const angles = new Array<number>(axles.length * 2).fill(0);
  if (steering === 0) return angles;
  if (mode === 'crab') {
    const angle = maxSteer * steering;
    for (let a = 0; a < axles.length; a++) {
      if (axles[a]!.steerRatio !== 0) {
        angles[2 * a] = angle;
        angles[2 * a + 1] = angle;
      }
    }
    return angles;
  }
  const ratios = effectiveRatios(axles, mode);
  const zIcr = turnCenterZ(axles, ratios, explicitCenterZ);
  const tanCmd = Math.tan(maxSteer * steering);
  for (let a = 0; a < axles.length; a++) {
    const k = ratios[a]!;
    if (k === 0) continue;
    const t = k * tanCmd;
    const dz = zIcr === undefined ? 0 : axles[a]!.z - zIcr;
    if (zIcr === undefined || Math.abs(dz) <= 1e-9) {
      const parallel = Math.atan(t);
      angles[2 * a] = parallel;
      angles[2 * a + 1] = parallel;
      continue;
    }
    const curvature = t / dz;
    const halfTrack = axles[a]!.track / 2;
    angles[2 * a] = Math.atan2(t, 1 + halfTrack * curvature);
    angles[2 * a + 1] = Math.atan2(t, 1 - halfTrack * curvature);
  }
  return angles;
}

/** Compute zero-sum cross-axle limited-slip torque biases for 2N inertial wheels. */
export function computeLimitedSlipBiases(
  axles: readonly ResolvedVehicleAxle[],
  wheelSpeeds: ArrayLike<number>,
  wheelInertia: number,
  dt: number
): number[] {
  const biases = new Array<number>(axles.length * 2).fill(0);
  const gain = wheelInertia / (2 * dt);
  for (let a = 0; a < axles.length; a++) {
    const cap = axles[a]!.limitedSlipTorque;
    if (cap <= 0) continue;
    const left = wheelSpeeds[2 * a]!;
    const right = wheelSpeeds[2 * a + 1]!;
    const transfer = Math.max(-cap, Math.min(cap, gain * (right - left)));
    biases[2 * a] = transfer;
    biases[2 * a + 1] = -transfer;
  }
  return biases;
}
