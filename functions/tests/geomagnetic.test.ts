import { expect, it } from 'bun:test';
import {
  addBody,
  createSensorManager,
  createWorld,
  drainSensorPackets,
  geomagneticField,
  getSensorStatus,
  readGeomagneticField,
  restore,
  restoreSensors,
  setPosition,
  snapshot,
  snapshotSensors,
  step,
  updateSensors,
  type SensorDescriptor,
} from '../src/index';
import values from './fixtures/wmm2025.json';

const reference = { latitude: 43.07, longitude: -89.4, altitude: 264 };
const model = { type: 'wmm2025', decimalYear: 2027.5 } as const;

it('agrees with the 100 NOAA WMM2025 test points in both hemispheres over five years', () => {
  expect(values).toHaveLength(100);
  for (const row of values) {
    const yr = row[0]!,
      altitude = row[1]! * 1000,
      latitude = row[2]!,
      longitude = row[3]!;
    const f = geomagneticField(
      { latitude, longitude, altitude },
      { type: 'wmm2025', decimalYear: yr }
    );
    expect(Math.abs(f.declination - row[4]!)).toBeLessThan(0.005);
    expect(Math.abs(f.inclination - row[5]!)).toBeLessThan(0.005);
    [f.horizontal, f.north, f.east, f.down, f.total].forEach((v, i) => {
      expect(Math.abs(v * 1e9 - row[i + 6]!)).toBeLessThan(0.001);
    });
  }
});

it('retains a finite, longitude-consistent vector at the geographic poles', () => {
  for (const sign of [-1, 1]) {
    const point = { latitude: 90 * sign, longitude: 0, altitude: 0 };
    const a = geomagneticField(point, model);
    const b = geomagneticField({ ...point, longitude: 90 }, model);
    expect(a.total).toBeGreaterThan(4e-5);
    expect(a.down).toBeCloseTo(b.down, 16);
    expect(b.north).toBeCloseTo(-sign * a.east, 16);
    expect(b.east).toBeCloseTo(sign * a.north, 16);
    expect(geomagneticField({ ...point, latitude: 89.999999 * sign }, model).total).toBeCloseTo(
      a.total,
      10
    );
  }
});

it('reproduces the Chrono 10 dipole filter before mount rotation and noise, converting gauss to tesla', () => {
  const rows = [
    [
      43.07, -89.400000000000006, 264, 0.19095374538124363, 0.047450966719168181,
      0.46599119196754196,
    ],
    [-31, 137, 7500, 0.24366567744340192, -0.04289914948623938, 0.35302883756981762],
    [0, 60, 0, 0.29906728484822082, -0.033591325921661586, 0.099103621656079388],
    [
      78.5, -72.200000000000003, 100, 0.011706811812158817, 0.00041509987714888666,
      0.6095211823701242,
    ],
    [84, -67, 13000, 0.034232805836895155, 0.0048743625510789795, 0.60232397408940141],
    [
      -89.200000000000003, 23, 1123, 0.30327370175310697, -0.0049016693579900785,
      0.060916744710183754,
    ],
  ] as const;
  for (const [latitude, longitude, altitude, x, y, z] of rows) {
    const f = geomagneticField({ latitude, longitude, altitude }, { type: 'dipole' });
    expect(f.north * 1e4).toBeCloseTo(x, 13);
    expect(f.east * 1e4).toBeCloseTo(y, 13);
    expect(f.down * 1e4).toBeCloseTo(z, 13);
  }
});

it('resolves the geographic axes and a mounted instrument after offset and rotation', () => {
  const w = createWorld({ dims: 3 });
  const body = addBody(w, { type: 'kinematic-velocity', position: [10, 0, 0] });
  const mount = { body, offset: [-10, 0, 0] };
  const { north, east, down } = geomagneticField(reference, model);
  const source = { reference, model };
  const a = readGeomagneticField(w, mount, source);
  [east, -down, -north].forEach((v, i) => expect(a.magneticField[i]).toBeCloseTo(v, 16));
  const b = readGeomagneticField(
    w,
    { ...mount, rotation: [Math.SQRT1_2, 0, Math.SQRT1_2, 0] },
    source
  );
  [north, -down, east].forEach((v, i) => expect(b.magneticField[i]).toBeCloseTo(v, 16));
  setPosition(w, body, [250010, 0, 0]);
  const shifted = readGeomagneticField(w, mount, source);
  expect(Math.abs(shifted.magneticField[0]! - east)).toBeGreaterThan(1e-7);
});

it('preserves queued modeled readings, location and noisy drift across checkpoints', () => {
  const w = createWorld({ dims: 3 });
  const body = addBody(w, { type: 'kinematic-velocity', linearVelocity: [20, 0, -3] });
  const manager = createSensorManager(w, [
    {
      type: 'magnetometer',
      id: 'earth',
      mount: { body },
      rateHz: 10,
      lag: 0.05,
      geomagnetic: { reference, model },
      noise: { randomWalk: 1e-8, standardDeviation: 1e-9 },
    },
  ]);
  step(w, 0.1);
  updateSensors(manager);
  const s = snapshot(w),
    a = snapshotSensors(manager);
  step(w, 0.2);
  updateSensors(manager);
  const wanted = drainSensorPackets(manager);
  expect(wanted).toHaveLength(1);
  restore(w, s);
  const copy = restoreSensors(w, a);
  step(w, 0.2);
  updateSensors(copy);
  expect(drainSensorPackets(copy)).toEqual(wanted);
  expect(snapshotSensors(copy)).toEqual(snapshotSensors(manager));
});

it('validates model epochs, field source and altitude before committing observations', () => {
  for (const decimalYear of [2024, 2030.01, NaN])
    expect(() => geomagneticField(reference, { ...model, decimalYear })).toThrow();
  for (const altitude of [-1001, 850001])
    expect(() => geomagneticField({ ...reference, altitude }, model)).toThrow();
  const w = createWorld({ dims: 3 });
  const body = addBody(w, { type: 'kinematic-velocity' });
  const desc = {
    type: 'magnetometer',
    id: 'earth',
    mount: { body },
    rateHz: 1,
    geomagnetic: { reference, model },
  } as const;
  expect(() =>
    createSensorManager(w, [{ ...desc, fieldWorld: [0, 0, 1] } as unknown as SensorDescriptor])
  ).toThrow();
  const manager = createSensorManager(w, [desc]);
  setPosition(w, body, [0, 900000, 0]);
  step(w, 1);
  expect(() => updateSensors(manager)).toThrow();
  expect(getSensorStatus(manager, 'earth').captured).toBe(0);
  setPosition(w, body, [0, 0, 0]);
  expect(updateSensors(manager)).toBe(1);
});
