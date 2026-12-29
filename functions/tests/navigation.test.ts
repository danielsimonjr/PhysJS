import { expect, it } from 'bun:test';
import {
  addBody,
  createWorld,
  enuToGeodetic,
  geodeticToEnu,
  readGnss,
  readMagnetometer,
  checksum,
} from '../src/index';

// pyproj 3.7.1, PROJ 9.6.0. Inverse of WGS84 cartesian then topocentric.
// [lat,lon,h], [east,north,up], [lat,lon,h]. Includes the antimeridian,
// both polar regions, and a long offset whose arc/chord difference matters.
const examples = [
  [
    [43.0731, -89.4012, 264],
    [500, -250, 18.5],
    [43.070849591484, -89.39506132631378, 282.52447598893195],
  ],
  [
    [-33.8568, 151.2153, 8],
    [-251, 630, 3],
    [-33.851120198059306, 151.21258782958543, 11.036159857176244],
  ],
  [
    [1, 179.9999, 4],
    [500, 0, 12],
    [0.9999999969062904, -179.99560775524455, 16.01959813013673],
  ],
  [
    [89.99, 47, 120],
    [20, 1100, -4],
    [89.99976522924914, 96.70196813602614, 116.09456678759307],
  ],
  [
    [-90, 80, 0],
    [10, 20, 30],
    [-89.9997998050115, 106.56505117662894, 30.00003906339407],
  ],
  [
    [25, -60, 1000],
    [100000, -200000, 900],
    [23.19240013446441, -59.02405957076068, 5832.565074414015],
  ],
] as const;
const reference = { latitude: 0, longitude: 0, altitude: 0 };

it('matches independent WGS84 topocentric conversions and recovers ENU offsets', () => {
  for (const [[latitude, longitude, altitude], enu, [lat, lon, h]] of examples) {
    const origin = { latitude, longitude, altitude };
    const fix = enuToGeodetic(origin, enu);
    expect(fix.latitude).toBeCloseTo(lat, 9);
    expect(fix.longitude).toBeCloseTo(lon, 9);
    expect(fix.altitude).toBeCloseTo(h, 5);
    const recovered = geodeticToEnu(origin, fix);
    enu.forEach((v, k) => expect(recovered[k]).toBeCloseTo(v, 7));
  }
});

it('projects the antenna offset, spin and tangent velocity into the actual fix frame', () => {
  const w = createWorld({ dims: 3 });
  const body = addBody(w, {
    type: 'kinematic-velocity',
    position: [1000, 20, -30],
    angularVelocity: [0, 2, 0],
    linearVelocity: [1, 2, 3],
  });
  const before = checksum(w);
  const fix = readGnss(w, { body, offset: [2, 0, 0] }, reference);
  const offset = geodeticToEnu(reference, fix);
  [1002, 30, 20].forEach((x, k) => expect(offset[k]).toBeCloseTo(x, 7));
  // At the equator and prime meridian, antenna velocity [1,2,-1]
  // maps to ECEF [2,1,1]. Resolve it in the receiver tangent frame.
  const lon = (fix.longitude * Math.PI) / 180,
    lat = (fix.latitude * Math.PI) / 180;
  const horizontal = 2 * Math.cos(lon) + Math.sin(lon);
  expect(fix.velocityEnu[0]).toBeCloseTo(-2 * Math.sin(lon) + Math.cos(lon), 11);
  expect(fix.velocityEnu[1]).toBeCloseTo(Math.cos(lat) - horizontal * Math.sin(lat), 11);
  expect(fix.velocityEnu[2]).toBeCloseTo(Math.sin(lat) + horizontal * Math.cos(lat), 11);
  expect(checksum(w)).toBe(before);
});

it('resolves the prescribed magnetic field in composed instrument axes', () => {
  const q = [Math.SQRT1_2, 0, 0, Math.SQRT1_2];
  const w = createWorld({ dims: 3 });
  const body = addBody(w, { type: 'static', rotation: q });
  const field = readMagnetometer(w, { body, rotation: q }, [1e-5, 2e-5, -3e-5]);
  [-1e-5, -2e-5, -3e-5].forEach((v, k) => expect(field.magneticField[k]).toBeCloseTo(v, 14));
  expect(() => readMagnetometer(w, { body }, [0, NaN, 0])).toThrow();
});

it('preserves the polar meridian and rejects invalid geography and planar use', () => {
  const pole = { latitude: 90, longitude: 123, altitude: 16 };
  expect(enuToGeodetic(pole, [0, 0, 0])).toEqual(pole);
  for (const patch of [
    { latitude: 91 },
    { longitude: -181 },
    { altitude: NaN },
    { altitude: -7e6 },
  ]) {
    expect(() => enuToGeodetic({ ...reference, ...patch }, [0, 0, 0])).toThrow();
  }
  expect(() => enuToGeodetic(reference, [0, 0, -6378137])).toThrow();
  expect(() => enuToGeodetic(reference, [1, 2])).toThrow();
  const w = createWorld({ dims: 2 });
  const mount = { body: addBody(w, { type: 'static' }) };
  expect(() => readGnss(w, mount, reference)).toThrow();
  expect(() => readMagnetometer(w, mount, [0, 0, 1])).toThrow();
});
