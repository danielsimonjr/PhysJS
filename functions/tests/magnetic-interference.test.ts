import { describe, expect, it } from 'bun:test';
import { magneticConstant } from '@danielsimonjr/mathts-functions';
import {
  addBody,
  applyMagneticInterference,
  compensateMagnetometer,
  createSensorManager,
  createWorld,
  drainSensorPackets,
  readGeomagneticField,
  readMagnetometer,
  restore,
  restoreSensors,
  setPosition,
  setRotation,
  snapshot,
  snapshotSensors,
  step,
  updateSensors,
  worldMagneticAnomalyField,
} from '../src/index';

const MU0_OVER_4PI = (magneticConstant.toNumeric('N A^-2') as number) / (4 * Math.PI);
const MADISON = { latitude: 43.0731, longitude: -89.4012, altitude: 264 };

describe('Local magnetic interference and magnetometer calibration', () => {
  it('evaluates exact analytical dipole fields on-axis, equatorially, and with minDistance softening', () => {
    const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
    const dipole = {
      type: 'dipole' as const,
      position: [0, 0, 0],
      moment: [0, 0, 100],
      minDistance: 0.5,
    };

    // On-axis: B = +2 * (mu0 / 4pi) * m / r^3
    const onAxis = worldMagneticAnomalyField(world, [0, 0, 2], [dipole]);
    expect(onAxis[0]).toBeCloseTo(0, 15);
    expect(onAxis[1]).toBeCloseTo(0, 15);
    expect(onAxis[2]).toBeCloseTo((2 * MU0_OVER_4PI * 100) / 8, 15);

    // Equatorial: B = -(mu0 / 4pi) * m / r^3
    const equatorial = worldMagneticAnomalyField(world, [2, 0, 0], [dipole]);
    expect(equatorial[0]).toBeCloseTo(0, 15);
    expect(equatorial[1]).toBeCloseTo(0, 15);
    expect(equatorial[2]).toBeCloseTo((-MU0_OVER_4PI * 100) / 8, 15);

    // Softening floor inside minDistance = 0.5 m.
    const softened = worldMagneticAnomalyField(world, [0, 0, 0.25], [dipole]);
    const atFloor = worldMagneticAnomalyField(world, [0, 0, 0.5], [dipole]);
    for (let i = 0; i < 3; i++) expect(softened[i]).toBeCloseTo(atFloor[i]!, 15);

    // Exact coincidence returns zero vector without NaN.
    expect(worldMagneticAnomalyField(world, [0, 0, 0], [dipole])).toEqual([0, 0, 0]);
  });

  it('tracks moving and rotating body-attached magnetic dipoles dynamically', () => {
    const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
    const sensorBody = addBody(world, { type: 'static', position: [0, 0, 0] });
    const ferrous = addBody(world, { type: 'kinematic-position', position: [2, 0, 0] });
    const bgWorld = [0, -45e-6, -20e-6];

    const interference = {
      worldAnomalies: [
        {
          type: 'bodyDipole' as const,
          body: ferrous,
          offset: [0, 0, 0],
          moment: [0, 0, 500],
        },
      ],
    };

    const s0 = readMagnetometer(world, { body: sensorBody }, bgWorld, interference);
    const baseline = readMagnetometer(world, { body: sensorBody }, bgWorld);
    // Equatorial at r = 2 m gives -500 * (mu0/4pi) / 8 along Z.
    const expectedDeltaZ = (-500 * MU0_OVER_4PI) / 8;
    expect(s0.magneticField[2]! - baseline.magneticField[2]!).toBeCloseTo(expectedDeltaZ, 13);

    // Rotate ferrous body 90 deg about +Y: local +Z moment maps to world +X (now on-axis!).
    const s = Math.SQRT1_2;
    setRotation(world, ferrous, [s, 0, s, 0]);
    const sRot = readMagnetometer(world, { body: sensorBody }, bgWorld, interference);
    const expectedDeltaX = (2 * 500 * MU0_OVER_4PI) / 8;
    expect(sRot.magneticField[0]! - baseline.magneticField[0]!).toBeCloseTo(expectedDeltaX, 13);
    expect(sRot.magneticField[2]! - baseline.magneticField[2]!).toBeCloseTo(0, 13);

    // Move ferrous body twice as far away: 1/r^3 decay reduces perturbation by 8x.
    setPosition(world, ferrous, [4, 0, 0]);
    const sFar = readMagnetometer(world, { body: sensorBody }, bgWorld, interference);
    expect(sFar.magneticField[0]! - baseline.magneticField[0]!).toBeCloseTo(expectedDeltaX / 8, 13);
  });

  it('applies asymmetric row-major soft-iron, hard-iron, and vehicle currents and inverts exactly', () => {
    const local = [12e-6, -42e-6, 19e-6];
    const hardIron = [3.5e-6, -2.1e-6, 1.4e-6];
    // Asymmetric 3x3 row-major matrix to verify row-major ordering (not transposed).
    const softNested = [
      [1.08, 0.05, -0.02],
      [-0.01, 0.94, 0.04],
      [0.03, -0.02, 1.03],
    ];
    const softFlat = softNested.flat();

    const distortedNested = applyMagneticInterference(local, {
      hardIron,
      softIron: softNested,
    });
    const distortedFlat = applyMagneticInterference(local, {
      hardIron,
      softIron: softFlat,
    });
    for (let i = 0; i < 3; i++) {
      const manual =
        softNested[i]![0]! * local[0]! +
        softNested[i]![1]! * local[1]! +
        softNested[i]![2]! * local[2]! +
        hardIron[i]!;
      expect(distortedNested[i]).toBeCloseTo(manual, 15);
      expect(distortedFlat[i]).toBeCloseTo(manual, 15);
    }

    // Exact round-trip compensation.
    const recovered = compensateMagnetometer(distortedFlat, { hardIron, softIron: softNested });
    for (let i = 0; i < 3; i++) expect(recovered[i]).toBeCloseTo(local[i]!, 14);

    // Vehicle current-induced field adds sensitivity * currentAmps linearly.
    const withCurrent = applyMagneticInterference(local, {
      hardIron,
      softIron: softFlat,
      vehicleCurrents: [
        { sensitivity: [1e-7, -2e-7, 0.5e-7], currentAmps: 40 },
        { sensitivity: [0, 1e-7, 0], currentAmps: -10 },
      ],
    });
    expect(withCurrent[0]! - distortedFlat[0]!).toBeCloseTo(4e-6, 15);
    expect(withCurrent[1]! - distortedFlat[1]!).toBeCloseTo(-9e-6, 15);
    expect(withCurrent[2]! - distortedFlat[2]!).toBeCloseTo(2e-6, 15);

    // Singular soft-iron matrix is rejected during compensation.
    expect(() =>
      compensateMagnetometer(local, {
        softIron: [1, 0, 0, 2, 0, 0, 0, 0, 1],
      })
    ).toThrow(RangeError);
  });

  it('integrates with readGeomagneticField (WMM2025) and SensorManager checkpoints', () => {
    const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
    const vehicle = addBody(world, {
      type: 'dynamic',
      position: [0, 0, 0],
      linearVelocity: [1, 0, 0],
    });
    const source = {
      reference: MADISON,
      model: { type: 'wmm2025' as const, decimalYear: 2026.5 },
    };
    const interference = {
      hardIron: [2e-6, -1e-6, 0.5e-6],
      softIron: [1.05, 0.02, 0, 0, 0.97, 0, 0, 0, 1.01],
      worldAnomalies: [{ type: 'uniform' as const, field: [1e-6, 0, -0.5e-6] }],
      vehicleCurrents: [{ sensitivity: [0, 5e-8, 0], currentAmps: 30 }],
    };

    const clean = readGeomagneticField(world, { body: vehicle }, source);
    const disturbed = readGeomagneticField(world, { body: vehicle }, source, interference);
    expect(disturbed.magneticField).not.toEqual(clean.magneticField);

    // Subtracting current and compensating hard/soft iron recovers clean + uniform anomaly.
    const withoutCurrent = [
      disturbed.magneticField[0]!,
      disturbed.magneticField[1]! - 1.5e-6,
      disturbed.magneticField[2]!,
    ];
    const unwarped = compensateMagnetometer(withoutCurrent, {
      hardIron: interference.hardIron,
      softIron: interference.softIron,
    });
    expect(unwarped[0]).toBeCloseTo(clean.magneticField[0]! + 1e-6, 13);
    expect(unwarped[1]).toBeCloseTo(clean.magneticField[1]!, 13);
    expect(unwarped[2]).toBeCloseTo(clean.magneticField[2]! - 0.5e-6, 13);

    // Clocked SensorManager checkpoint round-trip.
    const manager = createSensorManager(world, [
      {
        type: 'magnetometer',
        id: 'mag',
        mount: { body: vehicle },
        rateHz: 10,
        geomagnetic: source,
        interference,
        noise: { standardDeviation: 1e-7 },
      },
    ]);
    step(world, 0.1);
    updateSensors(manager);
    const wSnap = snapshot(world);
    const sSnap = snapshotSensors(manager);

    step(world, 0.1);
    updateSensors(manager);
    const packetsA = drainSensorPackets(manager);

    restore(world, wSnap);
    const resumed = restoreSensors(world, sSnap);
    step(world, 0.1);
    updateSensors(resumed);
    const packetsB = drainSensorPackets(resumed);

    expect(packetsB).toEqual(packetsA);
  });

  it('compensates with a complete interference object and refuses a softening distance of zero or less', () => {
    const interference = {
      hardIron: [1e-6, 2e-6, -3e-6],
      softIron: [1.1, 0, 0, 0, 0.9, 0.1, 0, 0, 1],
      worldAnomalies: [{ type: 'uniform' as const, field: [1e-6, 0, 0] }],
      vehicleCurrents: [{ sensitivity: [1e-8, 0, 0], currentAmps: 10 }],
    };
    const { hardIron, softIron } = interference;
    const measured = [2e-5, -4e-5, 1e-5];
    // The type also accepts a complete object that is written in place.
    expect(compensateMagnetometer(measured, { hardIron, softIron, worldAnomalies: [] })).toEqual(
      compensateMagnetometer(measured, { hardIron, softIron })
    );
    expect(compensateMagnetometer(measured, interference)).toEqual(
      compensateMagnetometer(measured, { hardIron, softIron })
    );

    const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
    const body = addBody(world, { type: 'static' });
    for (const minDistance of [0, -1]) {
      const source = { moment: [0, 0, 1], minDistance };
      for (const anomaly of [
        { type: 'dipole' as const, position: [0, 0, 0], ...source },
        { type: 'bodyDipole' as const, body, ...source },
      ])
        expect(() => worldMagneticAnomalyField(world, [1, 0, 0], [anomaly])).toThrow('minDistance');
    }
  });
});
