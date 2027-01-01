/** Local magnetic interference: hard/soft iron, world & body-attached dipoles, vehicle currents. */
import {
  magneticConstant,
  mat3Inverse,
  mat3MulVec,
  mat3Transpose,
} from '@danielsimonjr/mathts-functions';
import type { BodyHandle, NumericInput, World } from '@danielsimonjr/physjs-core';
import { bodyPose, directionToWorld, pointToWorld } from './collision/pose';
import { add, dot, length, scale, sub } from './collision/vector';
import { fields, scalar, vector } from './continuum/common';
import { readValue } from './world/validate';

const mu0 = magneticConstant.toNumeric('N A^-2');
if (typeof mu0 !== 'number') throw new TypeError('Expected magnetic constant in N A^-2');
/** Vacuum permeability over 4 pi, in T m^3 / (A m^2). */
const MU0_OVER_4PI = mu0 / (4 * Math.PI);

/** World-frame magnetic anomaly added to the background geomagnetic field. */
export type WorldMagneticAnomaly =
  | {
      readonly type: 'uniform';
      /** Additive magnetic flux density in world coordinates, tesla. */
      readonly field: NumericInput;
    }
  | {
      readonly type: 'dipole';
      /** Dipole position in world coordinates, metres. */
      readonly position: NumericInput;
      /** Magnetic dipole moment vector in world coordinates, A m^2. */
      readonly moment: NumericInput;
      /** Softening distance floor to prevent singularity near the dipole centre, metres. Default 1e-3. */
      readonly minDistance?: number;
    }
  | {
      readonly type: 'bodyDipole';
      /** Host body carrying the dipole source. */
      readonly body: BodyHandle;
      /** Optional offset from body origin in body coordinates, metres. Default [0, 0, 0]. */
      readonly offset?: NumericInput;
      /** Magnetic dipole moment vector in body coordinates, A m^2. */
      readonly moment: NumericInput;
      /** Softening distance floor, metres. Default 1e-3. */
      readonly minDistance?: number;
    };

/** Current-induced magnetic field in instrument axes (e.g. traction motor or battery bus). */
export interface CurrentMagneticSource {
  /** Coupling sensitivity vector in instrument axes, tesla per ampere. */
  readonly sensitivity: NumericInput;
  /** Instantaneous electrical current, amperes. */
  readonly currentAmps: number;
}

/** Instrument-frame hard-iron and soft-iron distortion parameters. */
export interface MagneticCalibration {
  /** Permanent additive magnetic offset in instrument axes, tesla. */
  readonly hardIron?: NumericInput;
  /** 3x3 row-major soft-iron distortion matrix (flat 9-element or 3x3 array) in instrument axes. */
  readonly softIron?: NumericInput | readonly (readonly number[])[];
}

/** Complete local magnetic interference specification. */
export interface MagneticInterference extends MagneticCalibration {
  /** Additive world-frame anomalies (crustal bias, fixed dipoles, moving body-attached dipoles). */
  readonly worldAnomalies?: readonly WorldMagneticAnomaly[];
  /** Instrument-frame magnetic fields induced by vehicle electrical currents. */
  readonly vehicleCurrents?: readonly CurrentMagneticSource[];
}

function isNestedMatrix3(value: unknown): value is readonly (readonly number[])[] {
  return Array.isArray(value) && value.length === 3 && Array.isArray(value[0]);
}

function readRowMajorMat3(
  name: string,
  value: NumericInput | readonly (readonly number[])[]
): number[] {
  if (isNestedMatrix3(value)) {
    const out: number[] = [];
    for (let r = 0; r < 3; r++) {
      const row = value[r];
      if (!Array.isArray(row) || row.length !== 3) throw new RangeError('invalid ' + name);
      for (let c = 0; c < 3; c++) out.push(scalar(name, row[c]!, 'finite'));
    }
    return out;
  }
  return readValue(name, value, { components: 9, rule: 'finite' });
}

function det3RowMajor(m: readonly number[]): number {
  const m0 = m[0]!,
    m1 = m[1]!,
    m2 = m[2]!,
    m3 = m[3]!,
    m4 = m[4]!,
    m5 = m[5]!,
    m6 = m[6]!,
    m7 = m[7]!,
    m8 = m[8]!;
  return m0 * (m4 * m8 - m5 * m7) - m1 * (m3 * m8 - m5 * m6) + m2 * (m3 * m7 - m4 * m6);
}

function dipoleField(
  point: readonly number[],
  origin: readonly number[],
  moment: readonly number[],
  minDistance: number
): number[] {
  const rVec = sub(point, origin);
  const r = length(rVec);
  if (r === 0) return [0, 0, 0];
  const rHat = scale(rVec, 1 / r);
  const d = Math.max(r, minDistance);
  const k = MU0_OVER_4PI / (d * d * d);
  const mDotR = dot(moment, rHat);
  return scale(sub(scale(rHat, 3 * mDotR), moment), k);
}

/** Validate a magnetic interference configuration, optionally checking body handles against a world. */
export function validateMagneticInterference(
  interference: MagneticInterference,
  world?: World
): void {
  fields('magnetic interference', interference, [
    'hardIron',
    'softIron',
    'worldAnomalies',
    'vehicleCurrents',
  ]);
  if (interference.hardIron !== undefined) vector('hardIron', interference.hardIron);
  if (interference.softIron !== undefined) readRowMajorMat3('softIron', interference.softIron);
  if (interference.worldAnomalies !== undefined) {
    if (!Array.isArray(interference.worldAnomalies))
      throw new TypeError('expected worldAnomalies array');
    for (const anomaly of interference.worldAnomalies) {
      if (!anomaly || typeof anomaly !== 'object')
        throw new TypeError('expected magnetic anomaly object');
      if (anomaly.type === 'uniform') {
        fields('uniform magnetic anomaly', anomaly, ['type', 'field']);
        vector('field', anomaly.field);
      } else if (anomaly.type === 'dipole') {
        fields('dipole magnetic anomaly', anomaly, ['type', 'position', 'moment', 'minDistance']);
        vector('position', anomaly.position);
        vector('moment', anomaly.moment);
        if (anomaly.minDistance !== undefined) scalar('minDistance', anomaly.minDistance);
      } else if (anomaly.type === 'bodyDipole') {
        fields('body dipole magnetic anomaly', anomaly, [
          'type',
          'body',
          'offset',
          'moment',
          'minDistance',
        ]);
        if (world) bodyPose(world, anomaly.body);
        if (anomaly.offset !== undefined) vector('offset', anomaly.offset);
        vector('moment', anomaly.moment);
        if (anomaly.minDistance !== undefined) scalar('minDistance', anomaly.minDistance);
      } else {
        throw new RangeError('unknown magnetic anomaly type');
      }
    }
  }
  if (interference.vehicleCurrents !== undefined) {
    if (!Array.isArray(interference.vehicleCurrents))
      throw new TypeError('expected vehicleCurrents array');
    for (const src of interference.vehicleCurrents) {
      fields('vehicle current source', src, ['sensitivity', 'currentAmps']);
      vector('sensitivity', src.sensitivity);
      scalar('currentAmps', src.currentAmps, 'finite');
    }
  }
}

/** Evaluate the total world-frame magnetic anomaly field (tesla) at a world position. */
export function worldMagneticAnomalyField(
  world: World,
  positionWorld: NumericInput,
  anomalies: readonly WorldMagneticAnomaly[]
): number[] {
  if (world.dims !== 3) throw new RangeError('magnetic anomalies require a 3D world');
  if (!Array.isArray(anomalies)) throw new TypeError('expected worldAnomalies array');
  const pos = vector('world position', positionWorld);
  let total = [0, 0, 0];
  for (const anomaly of anomalies) {
    if (!anomaly || typeof anomaly !== 'object')
      throw new TypeError('expected magnetic anomaly object');
    if (anomaly.type === 'uniform') {
      fields('uniform magnetic anomaly', anomaly, ['type', 'field']);
      total = add(total, vector('field', anomaly.field));
    } else if (anomaly.type === 'dipole') {
      fields('dipole magnetic anomaly', anomaly, ['type', 'position', 'moment', 'minDistance']);
      const origin = vector('position', anomaly.position);
      const moment = vector('moment', anomaly.moment);
      const minDistance =
        anomaly.minDistance === undefined ? 1e-3 : scalar('minDistance', anomaly.minDistance);
      total = add(total, dipoleField(pos, origin, moment, minDistance));
    } else if (anomaly.type === 'bodyDipole') {
      fields('body dipole magnetic anomaly', anomaly, [
        'type',
        'body',
        'offset',
        'moment',
        'minDistance',
      ]);
      const pose = bodyPose(world, anomaly.body);
      const origin =
        anomaly.offset === undefined
          ? pose.position
          : pointToWorld(pose, vector('offset', anomaly.offset));
      const moment = directionToWorld(pose, vector('moment', anomaly.moment));
      const minDistance =
        anomaly.minDistance === undefined ? 1e-3 : scalar('minDistance', anomaly.minDistance);
      total = add(total, dipoleField(pos, origin, moment, minDistance));
    } else {
      throw new RangeError('unknown magnetic anomaly type');
    }
  }
  return vector('magnetic anomaly field', total);
}

/** Apply instrument-frame soft-iron distortion, hard-iron bias and current-induced fields. */
export function applyMagneticInterference(
  localField: NumericInput,
  interference: MagneticInterference
): number[] {
  validateMagneticInterference(interference);
  let field = vector('local magnetic field', localField);
  if (interference.softIron !== undefined) {
    const rowMajor = readRowMajorMat3('softIron', interference.softIron);
    const colMajor = new Array<number>(9);
    mat3Transpose(colMajor, rowMajor);
    const distorted = new Array<number>(3);
    mat3MulVec(distorted, colMajor, field);
    field = distorted;
  }
  if (interference.hardIron !== undefined) {
    field = add(field, vector('hardIron', interference.hardIron));
  }
  if (interference.vehicleCurrents !== undefined) {
    for (const src of interference.vehicleCurrents) {
      const sensitivity = vector('sensitivity', src.sensitivity);
      const current = scalar('currentAmps', src.currentAmps, 'finite');
      field = add(field, scale(sensitivity, current));
    }
  }
  return vector('magnetic field', field);
}

/** Invert hard-iron and soft-iron calibration: S^-1 * (B_measured - b_hard). A complete
 * interference object is accepted, but its anomalies and current fields stay in the result. */
export function compensateMagnetometer(
  measuredField: NumericInput,
  calibration: MagneticInterference
): number[] {
  fields('magnetic calibration', calibration, [
    'hardIron',
    'softIron',
    'worldAnomalies',
    'vehicleCurrents',
  ]);
  let field = vector('measured magnetic field', measuredField);
  if (calibration.hardIron !== undefined) {
    field = sub(field, vector('hardIron', calibration.hardIron));
  }
  if (calibration.softIron !== undefined) {
    const rowMajor = readRowMajorMat3('softIron', calibration.softIron);
    const maxAbs = rowMajor.reduce((m, x) => Math.max(m, Math.abs(x)), 0);
    const det = det3RowMajor(rowMajor);
    if (maxAbs === 0 || Math.abs(det) <= 1e-12 * maxAbs * maxAbs * maxAbs)
      throw new RangeError('singular softIron calibration matrix');
    const colMajor = new Array<number>(9);
    mat3Transpose(colMajor, rowMajor);
    const invCol = new Array<number>(9);
    mat3Inverse(invCol, colMajor);
    if (!invCol.every(Number.isFinite))
      throw new RangeError('singular softIron calibration matrix');
    const corrected = new Array<number>(3);
    mat3MulVec(corrected, invCol, field);
    field = corrected;
  }
  return vector('compensated magnetic field', field);
}
