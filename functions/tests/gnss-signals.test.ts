import { describe, expect, it } from 'bun:test';
import {
  addBody,
  addCollider,
  createSensorManager,
  createWalkerConstellation,
  createWorld,
  drainSensorPackets,
  geodeticToEnu,
  propagateSatelliteEcef,
  readGnss,
  readGnssSignal,
  restore,
  restoreSensors,
  ros2NavSatFix,
  ros2SensorRecord,
  snapshot,
  snapshotSensors,
  step,
  updateSensors,
  type GnssSignalSample,
  type SatelliteEphemeris,
} from '../src/index';

const MADISON = { latitude: 43.0731, longitude: -89.4012, altitude: 264 };
const EARTH_MU = 3.986005e14;
const EARTH_RADIUS = 6_371_000;

describe('GNSS satellite signals and WLS navigation fix', () => {
  it('propagates circular and elliptical Keplerian orbits accurately in ECEF', () => {
    const a = 26_560_000;
    const inc = (55 * Math.PI) / 180;
    const period = 2 * Math.PI * Math.sqrt((a * a * a) / EARTH_MU);
    const circular: SatelliteEphemeris = {
      prn: 1,
      semiMajorAxis: a,
      eccentricity: 0,
      inclinationRad: inc,
      raanRad: 0,
      meanAnomaly0Rad: 0,
    };
    const s0 = propagateSatelliteEcef(circular, 0);
    expect(s0.positionEcef[0]).toBeCloseTo(a, 4);
    expect(s0.positionEcef[1]).toBeCloseTo(0, 4);
    expect(s0.positionEcef[2]).toBeCloseTo(0, 4);

    const sQuarter = propagateSatelliteEcef(circular, period / 4);
    expect(Math.hypot(...sQuarter.positionEcef)).toBeCloseTo(a, 3);
    expect(sQuarter.positionEcef[2]).toBeCloseTo(a * Math.sin(inc), 3);

    const elliptical: SatelliteEphemeris = {
      prn: 2,
      semiMajorAxis: a,
      eccentricity: 0.2,
      inclinationRad: inc,
      raanRad: 0.3,
      meanAnomaly0Rad: 0,
      clockBiasM: 12,
      clockDriftMps: -0.05,
    };
    const perigee = propagateSatelliteEcef(elliptical, 0);
    const apogee = propagateSatelliteEcef(elliptical, period / 2);
    expect(Math.hypot(...perigee.positionEcef)).toBeCloseTo(a * 0.8, 3);
    expect(Math.hypot(...apogee.positionEcef)).toBeCloseTo(a * 1.2, 3);
    expect(apogee.clockBiasM).toBeCloseTo(12 - 0.05 * (period / 2), 9);
  });

  it('recovers exact WGS84 position, velocity, clock bias and DOP invariants with zero errors', () => {
    const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
    const body = addBody(world, {
      type: 'dynamic',
      position: [125, 18.5, -80],
      linearVelocity: [4, 0.5, -3],
    });
    const ideal = readGnss(world, { body }, MADISON);
    const sample = readGnssSignal(world, { body }, MADISON, {
      receiverClockBiasM: 150.25,
    });

    expect(sample.fixValid).toBe(true);
    expect(sample.satellitesInView).toBeGreaterThanOrEqual(6);
    expect(sample.satellitesUsed).toBe(sample.satellitesInView);
    expect(sample.clockBiasM).toBeCloseTo(150.25, 4);

    const idealEnu = geodeticToEnu(MADISON, ideal);
    const sampleEnu = geodeticToEnu(MADISON, sample);
    expect(
      Math.hypot(
        sampleEnu[0]! - idealEnu[0]!,
        sampleEnu[1]! - idealEnu[1]!,
        sampleEnu[2]! - idealEnu[2]!
      )
    ).toBeLessThan(1e-4);
    for (let i = 0; i < 3; i++) {
      expect(sample.velocityEnu[i]).toBeCloseTo(ideal.velocityEnu[i]!, 6);
    }

    // Orthogonal rotation invariance: PDOP^2 = HDOP^2 + VDOP^2 and GDOP^2 = PDOP^2 + TDOP^2.
    expect(sample.hdop).toBeGreaterThan(0);
    expect(sample.vdop).toBeGreaterThan(0);
    expect(sample.tdop).toBeGreaterThan(0);
    expect(sample.hdop * sample.hdop + sample.vdop * sample.vdop).toBeCloseTo(
      sample.pdop * sample.pdop,
      9
    );
    expect(sample.pdop * sample.pdop + sample.tdop * sample.tdop).toBeCloseTo(
      sample.gdop * sample.gdop,
      9
    );
  });

  it('degrades DOP with narrower sky geometry and returns invalid fix below 4 usable satellites', () => {
    const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
    const body = addBody(world, { type: 'static', position: [0, 0, 0] });
    const fullConstellation = createWalkerConstellation();
    // The four highest satellites are almost singular: their GDOP is 4.6e4 at t = 0 and
    // 1.1e5, above the limit, 0.075 s earlier. Signals travel for about 0.075 s, so this
    // reception time keeps the satellites near their t = 0 positions.
    const timeSec = 0.075;
    const full = readGnssSignal(world, { body }, MADISON, {
      constellation: fullConstellation,
      elevationMaskDeg: 5,
      timeSec,
    });
    expect(full.fixValid).toBe(true);

    // Pick only the 4 highest-elevation visible satellites: strictly worse PDOP than full sky.
    const top4Prns = new Set(
      full.observations
        .filter((o) => o.used)
        .sort((a, b) => b.elevationDeg - a.elevationDeg)
        .slice(0, 4)
        .map((o) => o.prn)
    );
    const narrow = readGnssSignal(world, { body }, MADISON, {
      constellation: fullConstellation.filter((sv) => top4Prns.has(sv.prn)),
      elevationMaskDeg: 5,
      timeSec,
    });
    expect(narrow.fixValid).toBe(true);
    expect(narrow.satellitesUsed).toBe(4);
    expect(narrow.pdop).toBeGreaterThan(full.pdop);

    // Only 3 satellites cannot solve a 4-state fix.
    const threePrns = new Set(Array.from(top4Prns).slice(0, 3));
    const underdetermined = readGnssSignal(world, { body }, MADISON, {
      constellation: fullConstellation.filter((sv) => threePrns.has(sv.prn)),
      elevationMaskDeg: 5,
      timeSec,
    });
    expect(underdetermined.fixValid).toBe(false);
    expect(underdetermined.satellitesUsed).toBe(3);
    expect(Number.isNaN(underdetermined.latitude)).toBe(true);
    expect(underdetermined.gdop).toBe(Infinity);
  });

  it('returns an invalid fix for singular or ill-conditioned geometry', () => {
    const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
    const body = addBody(world, { type: 'static', position: [0, 0, 0] });
    const constellation = createWalkerConstellation();
    // The signals of these satellites travel for about 0.075 s, so the satellites send them near
    // t = 0. The cases below are close to the GDOP limit and were chosen for the sky of t = 0.
    const timeSec = 0.075;
    const full = readGnssSignal(world, { body }, MADISON, { constellation, timeSec });
    const top = full.observations
      .filter((o) => o.used)
      .sort((a, b) => b.elevationDeg - a.elevationDeg)
      .slice(0, 4)
      .map((o) => constellation.find((sv) => sv.prn === o.prn)!);
    const [a, b, c, d] = top as [
      SatelliteEphemeris,
      SatelliteEphemeris,
      SatelliteEphemeris,
      SatelliteEphemeris,
    ];
    const copy = (sv: SatelliteEphemeris, prn: number, offsetRad = 0): SatelliteEphemeris => ({
      ...sv,
      prn,
      meanAnomaly0Rad: sv.meanAnomaly0Rad + offsetRad,
    });
    const read = (sats: SatelliteEphemeris[]) =>
      readGnssSignal(world, { body }, MADISON, { constellation: sats, timeSec });

    const singular = [
      // rank 1: one line of sight four times
      [a, copy(a, 101), copy(a, 102), copy(a, 103)],
      // rank 2: two lines of sight
      [a, b, copy(a, 101), copy(b, 102)],
      // rank 3: three lines of sight
      [a, b, c, copy(c, 101)],
    ];
    // Fourth satellite about 3 m from the third: full rank on paper only.
    const illConditioned = [a, b, c, copy(c, 101, 1e-7)];
    for (const sats of [...singular, illConditioned]) {
      const sample = read(sats);
      expect(sample.satellitesUsed).toBe(4);
      expect(sample.fixValid).toBe(false);
      expect(Number.isNaN(sample.latitude)).toBe(true);
      expect(sample.gdop).toBe(Infinity);
    }

    // These pass the pivot floor; only the GDOP limit of 1e5 rejects them (GDOP about 1.2e5).
    const bySv = (prn: number) => constellation.find((sv) => sv.prn === prn)!;
    for (const [prns, offsetRad] of [
      [[6, 7, 13], 1e-5],
      [[7, 14, 21], 1e-4],
    ] as const) {
      const [p, q, r] = prns.map(bySv) as [
        SatelliteEphemeris,
        SatelliteEphemeris,
        SatelliteEphemeris,
      ];
      const sample = read([p, q, r, copy(r, 101, offsetRad)]);
      expect(sample.satellitesUsed).toBe(4);
      expect(sample.fixValid).toBe(false);
      expect(sample.gdop).toBe(Infinity);
    }
    // Below the limit the fix stays valid.
    for (const offsetRad of [1e-3, 1e-4]) {
      expect(read([a, b, c, copy(c, 101, offsetRad)]).fixValid).toBe(true);
    }

    // Four distinct satellites and the full sky still give a fix.
    expect(read([a, b, c, d]).fixValid).toBe(true);
    expect(full.fixValid).toBe(true);
    expect(full.gdop).toBeLessThan(5);
  });

  it('models elevation-monotonic ionospheric and tropospheric delays and broadcast correction', () => {
    const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
    const body = addBody(world, { type: 'static', position: [0, 0, 0] });
    const ideal = readGnss(world, { body }, MADISON);

    const uncorrected = readGnssSignal(world, { body }, MADISON, {
      ionosphere: { zenithDelayM: 4.0, shellHeightM: 350_000 },
      troposphere: { zenithDelayM: 2.3, scaleHeightM: 8_500 },
      applyAtmosphericCorrections: false,
    });
    expect(uncorrected.fixValid).toBe(true);
    const usedObs = uncorrected.observations
      .filter((o) => o.used)
      .sort((a, b) => a.elevationDeg - b.elevationDeg);
    expect(usedObs.length).toBeGreaterThanOrEqual(4);
    // Lowest-elevation satellite has strictly greater slant delay than highest-elevation satellite.
    expect(usedObs[0]!.ionoDelayM).toBeGreaterThan(usedObs[usedObs.length - 1]!.ionoDelayM);
    expect(usedObs[0]!.tropoDelayM).toBeGreaterThan(usedObs[usedObs.length - 1]!.tropoDelayM);
    expect(usedObs[usedObs.length - 1]!.ionoDelayM).toBeGreaterThanOrEqual(4.0);
    const idealEnu = geodeticToEnu(MADISON, ideal);
    const uncEnu = geodeticToEnu(MADISON, uncorrected);
    // Uncompensated atmospheric delays shift the WLS fix.
    expect(
      Math.hypot(uncEnu[0]! - idealEnu[0]!, uncEnu[1]! - idealEnu[1]!, uncEnu[2]! - idealEnu[2]!)
    ).toBeGreaterThan(0.2);

    const corrected = readGnssSignal(world, { body }, MADISON, {
      ionosphere: { zenithDelayM: 4.0, shellHeightM: 350_000 },
      troposphere: { zenithDelayM: 2.3, scaleHeightM: 8_500 },
      applyAtmosphericCorrections: true,
      atmosphereResidualFraction: 0,
    });
    expect(corrected.fixValid).toBe(true);
    const corrEnu = geodeticToEnu(MADISON, corrected);
    expect(
      Math.hypot(corrEnu[0]! - idealEnu[0]!, corrEnu[1]! - idealEnu[1]!, corrEnu[2]! - idealEnu[2]!)
    ).toBeLessThan(1e-4);
  });

  it('detects 3D scene occlusion, ignores sensor colliders, and supports NLOS bias mode', () => {
    const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
    const receiver = addBody(world, { type: 'static', position: [0, 1, 0] });

    // A trigger sensor overhead must NOT occlude satellites.
    const sensorRoof = addBody(world, { type: 'static', position: [0, 10, 0] });
    addCollider(world, sensorRoof, {
      shape: { type: 'box', halfExtents: [500, 0.5, 500] },
      density: 1,
      sensor: true,
    });
    const openSky = readGnssSignal(world, { body: receiver }, MADISON, {
      occlusion: { enabled: true },
    });
    expect(openSky.fixValid).toBe(true);
    expect(openSky.observations.every((o) => !o.occluded)).toBe(true);

    // Place a tall solid wall to the east (+X) blocking eastern-azimuth satellites.
    const wall = addBody(world, { type: 'static', position: [3, 50, 0] });
    addCollider(world, wall, {
      shape: { type: 'box', halfExtents: [0.5, 50, 500] },
      density: 1,
    });
    const blocked = readGnssSignal(world, { body: receiver }, MADISON, {
      occlusion: { enabled: true },
    });
    const occludedObs = blocked.observations.filter((o) => o.occluded);
    expect(occludedObs.length).toBeGreaterThan(0);
    expect(blocked.satellitesUsed).toBe(blocked.satellitesInView - occludedObs.length);
    for (const o of occludedObs) expect(o.used).toBe(false);

    // NLOS mode keeps occluded satellites with multipath bias and -12 dB-Hz C/N0 attenuation.
    const nlos = readGnssSignal(world, { body: receiver }, MADISON, {
      occlusion: { enabled: true, nlosBiasM: 15 },
    });
    expect(nlos.satellitesUsed).toBe(nlos.satellitesInView);
    for (const o of nlos.observations.filter((obs) => obs.occluded)) {
      expect(o.used).toBe(true);
      expect(o.multipathM).toBeCloseTo(15, 9);
      const openMatch = openSky.observations.find((m) => m.prn === o.prn)!;
      expect(openMatch.cn0DbHz - o.cn0DbHz).toBeCloseTo(12, 9);
    }

    // Solid roof blocks all satellites.
    const solidRoof = addBody(world, { type: 'static', position: [0, 12, 0] });
    addCollider(world, solidRoof, {
      shape: { type: 'box', halfExtents: [500, 0.5, 500] },
      density: 1,
    });
    const indoors = readGnssSignal(world, { body: receiver }, MADISON, {
      occlusion: { enabled: true },
    });
    expect(indoors.fixValid).toBe(false);
    expect(indoors.satellitesUsed).toBe(0);
  });

  it('integrates with clocked SensorManager and reproduces identically across checkpoints', () => {
    const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
    const body = addBody(world, {
      type: 'dynamic',
      position: [0, 1, 0],
      linearVelocity: [3, 0, -2],
    });
    const manager = createSensorManager(world, [
      {
        type: 'gnss',
        id: 'gps',
        mount: { body },
        reference: MADISON,
        rateHz: 5,
        seed: 42,
        signals: {
          ionosphere: { zenithDelayM: 3.5 },
          troposphere: { zenithDelayM: 2.1 },
          multipath: { sigmaM: 0.3, biasM: 0.2 },
          pseudorangeNoiseM: 0.8,
        },
      },
    ]);

    for (let i = 0; i < 4; i++) {
      step(world, 0.1);
      updateSensors(manager);
    }
    const worldSnap = snapshot(world);
    const sensorSnap = snapshotSensors(manager);

    const runA: GnssSignalSample[] = [];
    for (let i = 0; i < 6; i++) {
      step(world, 0.1);
      updateSensors(manager);
      for (const p of drainSensorPackets(manager)) {
        if (p.type === 'gnss') runA.push(p.sample as GnssSignalSample);
      }
    }
    expect(runA.length).toBeGreaterThanOrEqual(3);
    expect(runA.every((s) => s.fixValid && s.satellitesUsed >= 4)).toBe(true);

    restore(world, worldSnap);
    const resumed = restoreSensors(world, sensorSnap);
    const runB: GnssSignalSample[] = [];
    for (let i = 0; i < 6; i++) {
      step(world, 0.1);
      updateSensors(resumed);
      for (const p of drainSensorPackets(resumed)) {
        if (p.type === 'gnss') runB.push(p.sample as GnssSignalSample);
      }
    }
    expect(runB).toEqual(runA);
  });

  it('solves the Kepler equation on very eccentric orbits', () => {
    const a = 40_000_000;
    for (const e of [0.3, 0.79, 0.8, 0.98, 0.989])
      for (const mean of [-3, -0.2, -1e-3, 0, 1e-6, 0.01, 0.2, 1, 3, 2 * Math.PI + 0.2, -100]) {
        const { positionEcef } = propagateSatelliteEcef(
          {
            prn: 1,
            semiMajorAxis: a,
            eccentricity: e,
            inclinationRad: 0,
            raanRad: 0,
            meanAnomaly0Rad: mean,
          },
          0
        );
        const E = Math.atan2(
          positionEcef[1]! / (a * Math.sqrt(1 - e * e)),
          positionEcef[0]! / a + e
        );
        const residual = E - e * Math.sin(E) - mean;
        expect(Math.sin(residual)).toBeCloseTo(0, 11);
        expect(Math.cos(residual)).toBeCloseTo(1, 11);
      }
  });

  it('observes each satellite where it was when it sent the signal', () => {
    const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
    const body = addBody(world, { type: 'static' });
    const timeSec = 1000;
    const { observations, fixValid } = readGnssSignal(world, { body }, MADISON, { timeSec });
    expect(fixValid).toBe(true);
    // Receiver in WGS84 coordinates.
    const [lat, lon] = [MADISON.latitude, MADISON.longitude].map((x) => (x * Math.PI) / 180);
    const e2 = 6.69437999014e-3;
    const curvature = 6378137 / Math.sqrt(1 - e2 * Math.sin(lat!) ** 2);
    const across = (curvature + MADISON.altitude) * Math.cos(lat!);
    const receiver = [
      across * Math.cos(lon!),
      across * Math.sin(lon!),
      (curvature * (1 - e2) + MADISON.altitude) * Math.sin(lat!),
    ];
    const constellation = createWalkerConstellation();
    let largest = 0;
    for (const o of observations.filter((x) => x.used)) {
      const sv = constellation.find((x) => x.prn === o.prn)!;
      // Turn the satellite into the frame of the reception time and solve distance = c x delay.
      const distance = (delay: number) => {
        const [x, y, z] = propagateSatelliteEcef(sv, timeSec - delay).positionEcef;
        const turn = 7.2921151467e-5 * delay;
        return Math.hypot(
          x! * Math.cos(turn) + y! * Math.sin(turn) - receiver[0]!,
          y! * Math.cos(turn) - x! * Math.sin(turn) - receiver[1]!,
          z! - receiver[2]!
        );
      };
      let d = distance(0);
      for (let k = 0; k < 6; k++) d = distance(d / 299792458);
      expect(Math.abs(o.geometricRangeM + o.sagnacM - d)).toBeLessThan(0.005);
      const atReception = propagateSatelliteEcef(sv, timeSec).positionEcef;
      const instant = Math.hypot(...atReception.map((x, k) => x - receiver[k]!));
      largest = Math.max(largest, Math.abs(instant - o.geometricRangeM));
    }
    expect(largest).toBeGreaterThan(5);
  });

  it('does not count a collider behind a low satellite as an obstacle', () => {
    const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
    const body = addBody(world, { type: 'static' });
    const ceiling = addBody(world, { type: 'static', position: [0, 400_000, 0] });
    addCollider(world, ceiling, {
      shape: { type: 'box', halfExtents: [2e6, 10, 2e6] },
      density: 1,
    });
    const sample = readGnssSignal(world, { body }, MADISON, {
      constellation: createWalkerConstellation({
        planes: 24,
        satsPerPlane: 48,
        altitudeM: 200_000,
      }),
      elevationMaskDeg: 30,
      occlusion: { enabled: true },
    });
    expect(sample.satellitesInView).toBeGreaterThan(0);
    expect(sample.observations.some((o) => o.occluded)).toBe(false);
  });

  it('encodes a lost fix as a ROS message without a fix', () => {
    const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
    const body = addBody(world, { type: 'static' });
    const sensors = createSensorManager(world, [
      {
        type: 'gnss',
        id: 'gps',
        mount: { body },
        reference: MADISON,
        rateHz: 10,
        signals: { constellation: [] },
      },
    ]);
    step(world, 0.1);
    updateSensors(sensors);
    const packets = drainSensorPackets(sensors);
    expect(packets.length).toBeGreaterThan(0);
    const { message } = ros2SensorRecord(packets[0]!, '/gps', 'gps');
    const valid = ros2NavSatFix('gps', { ...MADISON, time: packets[0]!.sample.time });
    expect(message.data.length).toBe(valid.data.length);
    // Three coordinates, nine covariances and the covariance type end the message.
    const coordinates = message.data.length - 1 - 12 * 8;
    const view = new DataView(message.data.buffer, message.data.byteOffset);
    for (let k = 0; k < 3; k++) expect(view.getFloat64(coordinates + 8 * k, true)).toBeNaN();
    const changed = Array.from(message.data.subarray(0, coordinates)).flatMap((x, k) =>
      x === valid.data[k] ? [] : [[x, valid.data[k]]]
    );
    expect(changed).toEqual([[0xff, 0]]);
  });

  it('rejects orbital altitudes that round to the Earth radius', () => {
    expect(() =>
      createWalkerConstellation({ altitudeM: Number.EPSILON, planes: 1, satsPerPlane: 1 })
    ).toThrow('semiMajorAxis must exceed Earth radius');

    const [satellite] = createWalkerConstellation({
      altitudeM: 0.001,
      planes: 1,
      satsPerPlane: 1,
    });
    expect(satellite!.semiMajorAxis).toBeGreaterThan(EARTH_RADIUS);
    expect(() => propagateSatelliteEcef(satellite!, 0)).not.toThrow();
  });

  it('rejects invalid ephemeris and signal options', () => {
    expect(createWalkerConstellation({ planes: 1 })).toHaveLength(4);
    const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
    const body = addBody(world, { type: 'static' });
    expect(() => createWalkerConstellation({ planes: 0 })).toThrow(RangeError);
    expect(() => createWalkerConstellation({ planes: 4, phasing: 4 })).toThrow(RangeError);
    expect(() =>
      propagateSatelliteEcef(
        {
          prn: 1,
          semiMajorAxis: EARTH_RADIUS - 100,
          inclinationRad: 1,
          raanRad: 0,
          meanAnomaly0Rad: 0,
        },
        0
      )
    ).toThrow(RangeError);
    for (const options of [
      { troposphere: { scaleHeightM: 0 } },
      { ionosphere: { shellHeightM: -1 } },
    ])
      expect(() => readGnssSignal(world, { body }, MADISON, options)).toThrow(RangeError);
    expect(() => createWalkerConstellation({ altitudeM: 0 })).toThrow(RangeError);
    expect(() => readGnssSignal(world, { body }, MADISON, { elevationMaskDeg: 90 })).toThrow(
      RangeError
    );
    expect(() =>
      readGnssSignal(world, { body }, MADISON, { atmosphereResidualFraction: 1.5 })
    ).toThrow(RangeError);
  });
});
