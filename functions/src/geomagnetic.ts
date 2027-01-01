/** Position-dependent main field of the Earth. Angles in degrees, flux density in tesla. */
import type { World } from '@danielsimonjr/physjs-core';
import { instrumentPose, type InstrumentMount } from './instruments';
import { directionToLocal } from './collision/pose';
import { add } from './collision/vector';
import { fields, scalar } from './continuum/common';
import {
  applyMagneticInterference,
  worldMagneticAnomalyField,
  type MagneticInterference,
} from './magnetic-interference';
import {
  enuToGeodetic,
  frame,
  validateGnssReference,
  type MagnetometerSample,
  type GnssReference,
} from './navigation';
import { coefficients } from './wmm2025';

/** Model inputs for a geomagnetic field calculation. */
export type MagneticModel =
  { readonly type: 'wmm2025'; readonly decimalYear: number } | { readonly type: 'dipole' };

/** Magnetic field expressed in geographic coordinates. */
export interface GeographicMagneticField {
  readonly reference: GnssReference;
  readonly model: MagneticModel;
}

/** Directional and strength components of the magnetic field. */
export interface MagneticElements {
  readonly north: number;
  readonly east: number;
  readonly down: number;
  readonly horizontal: number;
  readonly total: number;
  /** Positive east of true north. */
  readonly declination: number;
  /** Positive downwards. */
  readonly inclination: number;
}

const rad = Math.PI / 180;

// Schmidt scale for the positive (no Condon-Shortley phase) associated Legendre functions.
const harmonics = coefficients.map(([n, m, g, h, dg, dh]) => {
  let square = m ? 2 : 1;
  for (let k = n - m + 1; k <= n + m; k++) square /= k;
  return { n, m, g, h, dg, dh, factor: Math.sqrt(square) };
});

function elements(north: number, east: number, down: number): MagneticElements {
  const horizontal = Math.hypot(north, east);
  return {
    north,
    east,
    down,
    horizontal,
    total: Math.hypot(horizontal, down),
    declination: Math.atan2(east, north) / rad,
    inclination: Math.atan2(down, horizontal) / rad,
  };
}

// Angular convention and pole of the Chrono 10 instrument filter. The projected
// horizontal component times sin(bearing) has a finite limit at the model pole.
function dipole(latitude: number, longitude: number, altitude: number) {
  const pole = 80.65 * rad;
  const delta = longitude + 72.68 * rad;
  const axis =
    Math.cos(latitude) * Math.cos(pole) + Math.sin(latitude) * Math.sin(pole) * Math.cos(delta);
  const field = 30.5e-6 * (6371000 / (6371000 + altitude)) ** 3;
  const east = Math.cos(pole) * (axis > Math.sin(pole) ? Math.sin(delta) : Math.cos(delta));
  // Roundoff at the boundary and the reference model's antipodal singularity.
  const x2 = 1 - axis * axis - east * east;
  if (x2 < -1e-14) throw new RangeError('undefined dipole bearing');
  return elements(field * Math.sqrt(Math.max(0, x2)), field * east, 2 * field * axis);
}

/** NED vector and field elements at a WGS84 ellipsoidal position. */
export function geomagneticField(point: GnssReference, model: MagneticModel): MagneticElements {
  const { lat, lon, h } = validateGnssReference({
    latitude: point.latitude,
    longitude: point.longitude,
    altitude: point.altitude,
  });
  fields('magnetic model', model, ['type', 'decimalYear']);
  const latitude = lat * rad,
    longitude = lon * rad;
  if (model.type === 'dipole') {
    fields('dipole', model, ['type']);
    return dipole(latitude, longitude, h);
  }
  if (model.type !== 'wmm2025') throw new RangeError('unknown magnetic model');
  const elapsed = scalar('decimal year', model.decimalYear, 'finite') - 2025;
  if (elapsed < 0 || elapsed > 5 || h < -1000 || h > 850000)
    throw new RangeError('outside WMM2025 date or height interval');

  // Convert the ellipsoid normal to geocentric co-latitude. Use sin(theta)
  // directly, keeping the longitude-dependent limiting vector at either pole.
  const f = 1 / 298.257223563;
  const e2 = f * (2 - f);
  const nu = 6378137 / Math.sqrt(1 - e2 * Math.sin(latitude) ** 2);
  const rho = (nu + h) * Math.cos(latitude);
  const z = (nu * (1 - e2) + h) * Math.sin(latitude);
  const radius = Math.hypot(rho, z);
  const s = rho / radius,
    c = z / radius;
  const q = 6371200 / radius;
  // Triangular rows in degree order. Recurring P/sin(theta) separately avoids
  // division by zero in the longitude derivative of the potential.
  const p = new Float64Array(91),
    dp = new Float64Array(91),
    divided = new Float64Array(91);
  p[0] = 1;
  let north = 0,
    east = 0,
    down = 0;
  for (const { n, m, g, h: hm, dg, dh, factor } of harmonics) {
    const i = (n * (n + 1)) / 2 + m;
    if (n === m) {
      const prev = i - n - 1;
      divided[i] = (2 * n - 1) * p[prev]!;
      p[i] = s * divided[i]!;
      dp[i] = (2 * n - 1) * (c * p[prev]! + s * dp[prev]!);
    } else {
      const prev = i - n,
        prev2 = prev - n + 1;
      const a = (2 * n - 1) / (n - m);
      const b = n > m + 1 ? (n + m - 1) / (n - m) : 0;
      p[i] = a * c * p[prev]! - b * p[prev2]!;
      dp[i] = a * (c * dp[prev]! - s * p[prev]!) - b * dp[prev2]!;
      if (m) divided[i] = a * c * divided[prev]! - b * divided[prev2]!;
    }
    const G = g + elapsed * dg,
      H = hm + elapsed * dh;
    const cos = Math.cos(m * longitude),
      sin = Math.sin(m * longitude);
    const k = factor * q ** (n + 2) * 1e-9;
    const term = k * (G * cos + H * sin);
    north += term * dp[i]!;
    east += k * m * (G * sin - H * cos) * divided[i]!;
    down -= (n + 1) * term * p[i]!;
  }
  const angle = latitude - Math.atan2(z, rho);
  const u = Math.cos(angle),
    v = Math.sin(angle);
  return elements(north * u + down * v, east, down * u - north * v);
}

/** Resolve the local magnetic field through ECEF into the fixed world and then the mount. */
export function readGeomagneticField(
  world: World,
  mount: InstrumentMount,
  source: GeographicMagneticField,
  interference?: MagneticInterference
): MagnetometerSample {
  fields('geographic field', source, ['reference', 'model']);
  const pose = instrumentPose(world, mount);
  const p = pose.position;
  // Preserve exact epoch-model bounds at a zero offset.
  const point =
    p[0] === 0 && p[1] === 0 && p[2] === 0
      ? source.reference
      : enuToGeodetic(source.reference, [p[0]!, -p[2]!, p[1]!]);
  const { north, east, down } = geomagneticField(point, source.model);
  const ecef = frame(point).toEcef([east, north, -down]);
  const enu = frame(source.reference).toEnu(ecef);
  let totalWorld = [enu[0]!, enu[2]!, -enu[1]!];
  if (interference?.worldAnomalies !== undefined) {
    totalWorld = add(totalWorld, worldMagneticAnomalyField(world, p, interference.worldAnomalies));
  }
  const local = directionToLocal(pose, totalWorld);
  return {
    time: world.time,
    magneticField:
      interference === undefined ? local : applyMagneticInterference(local, interference),
  };
}
