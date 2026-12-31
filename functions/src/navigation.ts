/** Navigation in a right-handed local tangent frame. +X east, +Y up, -Z north. */
import type { NumericInput, World } from '@danielsimonjr/physjs-core';
import { directionToLocal } from './collision/pose';
import { add, dot, scale, sub } from './collision/vector';
import { fields, scalar, vector } from './continuum/common';
import { velocityAtPoint } from './dynamics/actions';
import { instrumentPose, type InstrumentMount } from './instruments';
import {
  applyMagneticInterference,
  worldMagneticAnomalyField,
  type MagneticInterference,
} from './magnetic-interference';

/** WGS84 geodetic latitude and longitude in degrees. Height above the ellipsoid in metres. */
export interface GnssReference {
  readonly latitude: number;
  readonly longitude: number;
  readonly altitude: number;
}

/** Geodetic reading from the navigation sensor. */
export interface GnssSample extends GnssReference {
  readonly time: number;
  /** Antenna velocity resolved in the local east, north and up axes at the fix, m/s. */
  readonly velocityEnu: number[];
}

/** Magnetic field measurement at the sensor. */
export interface MagnetometerSample {
  readonly time: number;
  /** Magnetic flux density in instrument axes, tesla. */
  readonly magneticField: number[];
}

// WGS84 semi-major axis and inverse flattening.
const a = 6378137;
const f = 1 / 298.257223563;
const e2 = f * (2 - f);
const rad = Math.PI / 180;

/** Validate the geodetic reference point. */
export function validateGnssReference(point: GnssReference) {
  fields('WGS84 point', point, ['latitude', 'longitude', 'altitude']);
  const lat = scalar('latitude', point.latitude, 'finite');
  const lon = scalar('longitude', point.longitude, 'finite');
  const h = scalar('altitude', point.altitude, 'finite');
  if (Math.abs(lat) > 90 || Math.abs(lon) > 180 || h <= -a * (1 - e2))
    throw new RangeError('invalid WGS84 coordinates');
  return { lat, lon, h };
}

/** Build the local geographic frame for a reference point. */
export function frame(point: GnssReference) {
  const { lat, lon, h } = validateGnssReference(point);
  const sin = Math.sin(lat * rad),
    cos = Math.cos(lat * rad);
  const u = Math.cos(lon * rad),
    v = Math.sin(lon * rad);
  const n = a / Math.sqrt(1 - e2 * sin * sin);
  const origin = [(n + h) * cos * u, (n + h) * cos * v, (n * (1 - e2) + h) * sin];
  const east = [-v, u, 0],
    north = [-sin * u, -sin * v, cos],
    up = [cos * u, cos * v, sin];
  return {
    origin,
    toEcef: (enu: number[]) =>
      add(add(scale(east, enu[0]!), scale(north, enu[1]!)), scale(up, enu[2]!)),
    toEnu: (xyz: number[]) => [dot(east, xyz), dot(north, xyz), dot(up, xyz)],
  };
}

/** Solve for latitude using the ellipsoid normal. Project onto up for a pole-safe altitude. */
export function ecefToGeodetic(xyz: number[], meridian: number): GnssReference {
  const [x, y, z] = vector('Earth-centred position', xyz) as [number, number, number];
  const r = Math.hypot(x, y);
  if (Math.hypot(r, z) <= a * e2) throw new RangeError('ambiguous fix near Earth centre');
  let lat = Math.atan2(z, r * (1 - e2));
  for (let i = 0; i < 32; i++) {
    const sin = Math.sin(lat);
    const n = a / Math.sqrt(1 - e2 * sin * sin);
    const next = Math.atan2(z + n * e2 * sin, r);
    if (Math.abs(next - lat) <= 1e-15) {
      const s = Math.sin(next);
      const altitude = r * Math.cos(next) + z * s - a * Math.sqrt(1 - e2 * s * s);
      return {
        latitude: next / rad,
        longitude: r < 1e-9 ? meridian : Math.atan2(y, x) / rad,
        altitude: scalar('altitude', altitude, 'finite'),
      };
    }
    lat = next;
  }
  throw new RangeError('WGS84 latitude did not converge');
}

/** Convert metres along a fixed reference tangent plane to an ellipsoidal fix. */
export function enuToGeodetic(reference: GnssReference, enu: NumericInput): GnssReference {
  const base = frame(reference);
  return ecefToGeodetic(
    add(base.origin, base.toEcef(vector('ENU offset', enu))),
    reference.longitude
  );
}

/** East, north and up displacements in metres, measured in the reference tangent frame. */
export function geodeticToEnu(reference: GnssReference, point: GnssReference): number[] {
  const base = frame(reference);
  // A GnssSample can be passed directly, including its velocity and timestamp.
  const { latitude, longitude, altitude } = point;
  return vector(
    'ENU offset',
    base.toEnu(sub(frame({ latitude, longitude, altitude }).origin, base.origin))
  );
}

const enu = (v: readonly number[]) => [v[0]!, -v[2]!, v[1]!];

/** Sample the antenna position and rigid point velocity. Optional ENU position error in metres. */
export function readGnss(
  world: World,
  mount: InstrumentMount,
  reference: GnssReference,
  positionErrorEnu?: NumericInput
): GnssSample {
  const pose = instrumentPose(world, mount);
  const base = frame(reference);
  const offset = enu(pose.position);
  const measured =
    positionErrorEnu === undefined
      ? offset
      : add(offset, vector('position error', positionErrorEnu));
  const fix = ecefToGeodetic(add(base.origin, base.toEcef(measured)), reference.longitude);
  const velocity = base.toEcef(enu(velocityAtPoint(world, mount.body, pose.position)));
  const velocityEnu = vector('ENU velocity', frame(fix).toEnu(velocity));
  return { time: world.time, ...fix, velocityEnu };
}

/** Resolve an imposed world magnetic field (tesla) in instrument axes, with optional local interference. */
export function readMagnetometer(
  world: World,
  mount: InstrumentMount,
  fieldWorld: NumericInput,
  interference?: MagneticInterference
): MagnetometerSample {
  const pose = instrumentPose(world, mount);
  let totalWorld = vector('world field', fieldWorld);
  if (interference?.worldAnomalies !== undefined) {
    totalWorld = add(
      totalWorld,
      worldMagneticAnomalyField(world, pose.position, interference.worldAnomalies)
    );
  }
  const local = directionToLocal(pose, totalWorld);
  return {
    time: world.time,
    magneticField:
      interference === undefined
        ? vector('magnetic field', local)
        : applyMagneticInterference(local, interference),
  };
}
