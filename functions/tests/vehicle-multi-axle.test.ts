import { describe, expect, it } from 'bun:test';
import {
  addBody,
  addCollider,
  applyVehicle,
  checksum,
  createSoil,
  createVehicle,
  createWorld,
  detachVehicleSuspension,
  getAngularVelocity,
  getLinearVelocity,
  getPosition,
  getRotation,
  getVehicleRockerBogieState,
  getVehicleState,
  loadScenario,
  restoreScenario,
  serializeScenario,
  setLinearVelocity,
  setVehicleEnabled,
  setVehicleState,
  snapshotScenario,
  step,
  type MultiAxleVehicleOptions,
  type Scenario,
  type VehicleAxleOptions,
  type VehicleOptions,
  type VehicleRockerBogieOptions,
  type World,
} from '../src';
import { requireSlot } from '../src/world/handles';

const BASE_DRIVELINE = {
  track: 1.6,
  anchorY: 0,
  radius: 0.35,
  restLength: 0.4,
  stiffness: 35000,
  damping: 3500,
  friction: 1.2,
  cornering: 20000,
  maxSteer: 0.5,
  maxBrakeTorque: 6000,
  torqueCurve: [
    [0, 300],
    [1000, 300],
    [5000, 300],
  ],
  gears: [3, 2, 1],
  reverseRatio: 3,
  finalDrive: 4,
  efficiency: 1,
} as const;

function flatWorld(gravityY = -10): World {
  const world = createWorld({ dims: 3, gravity: [0, gravityY, 0] });
  const ground = addBody(world, { type: 'static', position: [0, 0, 0] });
  addCollider(world, ground, {
    shape: { type: 'halfSpace', normal: [0, 1, 0] },
    density: 1,
    friction: 1.2,
  });
  return world;
}

function addChassis(
  world: World,
  mass: number,
  y: number,
  inertia = [mass * 0.6, mass * 1.2, mass * 0.8]
) {
  return addBody(world, {
    type: 'dynamic',
    mass,
    inertia,
    position: [0, y, 0],
  });
}

function pitchFromQuaternion(q: readonly number[]): number {
  const [w, x, y, z] = [q[0]!, q[1]!, q[2]!, q[3]!];
  // Local +Z in world coordinates: (2*(xz + wy), 2*(yz - wx), 1 - 2*(xx + yy))
  const fy = 2 * (y * z - w * x);
  const fz = 1 - 2 * (x * x + y * y);
  // Positive rotation about +X pitches +Z toward -Y.
  return Math.atan2(-fy, fz);
}

describe('multi-axle wheeled vehicles (6x6, 8x8, 4WS, crab)', () => {
  it('balances static weight and distributes drive/brake torque across 6x6, 6x4 and 8x8 layouts', () => {
    // Symmetric 6x6: 1800 kg, g = -10 m/s^2 -> 3000 N per wheel at rest.
    const w6 = flatWorld(-10);
    const k = 30000;
    const eqComp = 3000 / k; // 0.1 m
    const chassis6 = addChassis(w6, 1800, 0.35 + 0.4 - eqComp);
    const axles6: readonly VehicleAxleOptions[] = [
      { z: 1.5, steerRatio: 1 },
      { z: 0, steerRatio: 0 },
      { z: -1.5, steerRatio: 0 },
    ];
    const v6 = createVehicle(w6, chassis6, {
      ...BASE_DRIVELINE,
      stiffness: k,
      axles: axles6,
    });
    expect(v6.options.wheelbase).toBeCloseTo(3.0, 12);
    const dt = 1 / 120;
    const t6 = applyVehicle(w6, v6, { throttle: 1, brake: 0, steering: 0, gear: 1 }, dt);
    expect(t6.wheels.length).toBe(6);
    const totalAxleTorque = 300 * 3 * 4; // 3600 N m
    for (const wheel of t6.wheels) {
      expect(wheel.contact).toBeDefined();
      expect(wheel.contact!.normalLoad).toBeCloseTo(3000, 6);
      expect(wheel.driveTorque).toBeCloseTo(totalAxleTorque / 6, 8);
    }
    step(w6, dt);
    expect(Math.abs(getLinearVelocity(w6, chassis6)[1]!)).toBeLessThan(1e-6);
    expect(getLinearVelocity(w6, chassis6)[2]!).toBeCloseTo(
      (dt * totalAxleTorque) / (0.35 * 1800),
      6
    );

    // 6x4 rear-tandem drive (drive weights [0, 0.5, 0.5], brake weights [0.4, 0.3, 0.3]).
    const w64 = flatWorld(-10);
    const c64 = addChassis(w64, 1800, 0.35 + 0.4 - eqComp);
    const v64 = createVehicle(w64, c64, {
      ...BASE_DRIVELINE,
      stiffness: k,
      axles: [
        { z: 1.5, steerRatio: 1, drive: 0, brake: 0.4 },
        { z: 0, steerRatio: 0, drive: 0.5, brake: 0.3 },
        { z: -1.5, steerRatio: 0, drive: 0.5, brake: 0.3 },
      ],
    });
    const t64 = applyVehicle(w64, v64, { throttle: 1, brake: 0, steering: 0, gear: 1 }, dt);
    expect(t64.wheels[0]!.driveTorque).toBe(0);
    expect(t64.wheels[1]!.driveTorque).toBe(0);
    for (let i = 2; i < 6; i++) {
      expect(t64.wheels[i]!.driveTorque).toBeCloseTo(totalAxleTorque / 4, 8);
    }

    // Symmetric 8x8: 2400 kg -> 3000 N per wheel, T / 8 drive per wheel.
    const w8 = flatWorld(-10);
    const c8 = addChassis(w8, 2400, 0.35 + 0.4 - eqComp);
    const v8 = createVehicle(w8, c8, {
      ...BASE_DRIVELINE,
      stiffness: k,
      axles: [
        { z: 2.4, steerRatio: 1 },
        { z: 0.8, steerRatio: 1 / 3 },
        { z: -0.8, steerRatio: -1 / 3 },
        { z: -2.4, steerRatio: -1 },
      ],
    });
    const t8 = applyVehicle(w8, v8, { throttle: 1, brake: 0, steering: 0, gear: 1 }, dt);
    expect(t8.wheels.length).toBe(8);
    for (const wheel of t8.wheels) {
      expect(wheel.contact!.normalLoad).toBeCloseTo(3000, 6);
      expect(wheel.driveTorque).toBeCloseTo(totalAxleTorque / 8, 8);
    }

    // Asymmetric 6x6 settles with zero net pitch moment and total normal load = m*g.
    const wa = flatWorld(-10);
    const ca = addChassis(wa, 1800, 0.68);
    const va = createVehicle(wa, ca, {
      ...BASE_DRIVELINE,
      stiffness: 40000,
      damping: 5000,
      axles: [
        { z: 2.0, steerRatio: 1 },
        { z: -0.5, steerRatio: 0 },
        { z: -1.5, steerRatio: 0 },
      ],
    });
    let last = applyVehicle(wa, va, { throttle: 0, brake: 0, steering: 0, gear: 0 }, dt);
    for (let s = 0; s < 360; s++) {
      last = applyVehicle(wa, va, { throttle: 0, brake: 0, steering: 0, gear: 0 }, dt);
      step(wa, dt);
    }
    const sumFn = last.wheels.reduce((sum, w) => sum + (w.contact?.normalLoad ?? 0), 0);
    const sumMz = last.wheels.reduce(
      (sum, w) => sum + w.anchor[2]! * (w.contact?.normalLoad ?? 0),
      0
    );
    expect(sumFn).toBeCloseTo(18000, -1);
    expect(Math.abs(sumMz)).toBeLessThan(15);
  });

  it('computes exact shared-ICR Ackermann angles for 4WS/6x6/8x8, halves turning radius in 4WS, and crab-steers with zero yaw', () => {
    const dt = 1 / 120;

    // Exact shared-ICR check on 8x8 all-axle steering: axles at [+2.4, +0.8, -0.8, -2.4], ratios [1, 1/3, -1/3, -1].
    const w8 = flatWorld(-10);
    const c8 = addChassis(w8, 2400, 0.65);
    const v8 = createVehicle(w8, c8, {
      ...BASE_DRIVELINE,
      axles: [
        { z: 2.4, steerRatio: 1 },
        { z: 0.8, steerRatio: 1 / 3 },
        { z: -0.8, steerRatio: -1 / 3 },
        { z: -2.4, steerRatio: -1 },
      ],
    });
    const steerCmd = 0.6;
    const t8 = applyVehicle(w8, v8, { throttle: 0, brake: 0, steering: steerCmd, gear: 0 }, dt);
    // Z_icr = 0, X_icr = z_0 / tan(maxSteer * steerCmd)
    const xIcr = 2.4 / Math.tan(0.5 * steerCmd);
    for (const w of t8.wheels) {
      const expectedAngle = Math.atan2(w.anchor[2]!, xIcr - w.anchor[0]!);
      expect(w.steering).toBeCloseTo(expectedAngle, 12);
    }

    // Dynamic comparison: 2WS vs symmetric 4WS (rearSteerRatio: -1) in the linear tire regime ->
    // exact Ackermann curvature (tan(delta)/L vs 2*tan(delta)/L, half turning radius).
    const runTurn = (opts: Partial<VehicleOptions>) => {
      const w = flatWorld(-10);
      const c = addBody(w, {
        type: 'dynamic',
        mass: 1200,
        inertia: [600, 1200, 800],
        position: [0, 0.65, 0],
        linearVelocity: [0, 0, 2],
      });
      const v = createVehicle(w, c, {
        ...BASE_DRIVELINE,
        wheelbase: 2.8,
        frontDrive: 0.5,
        frontBrake: 0.5,
        cornering: 20000,
        ...opts,
      });
      for (let i = 0; i < 240; i++) {
        applyVehicle(w, v, { throttle: 0.05, brake: 0, steering: 0.15, gear: 2 }, dt);
        step(w, dt);
      }
      return {
        yawRate: getAngularVelocity(w, c)[1]!,
        speed: Math.hypot(...getLinearVelocity(w, c)),
      };
    };
    const twoWs = runTurn({});
    const fourWs = runTurn({ rearSteerRatio: -1 });
    const k2 = twoWs.yawRate / twoWs.speed;
    const k4 = fourWs.yawRate / fourWs.speed;
    const theory2 = Math.tan(0.5 * 0.15) / 2.8;
    expect(k2).toBeCloseTo(theory2, 4);
    expect(k4).toBeCloseTo(2 * theory2, 4);
    expect(k4 / k2).toBeCloseTo(2, 2);

    // Explicit 2-axle axles array matches the rearSteerRatio shorthand to 12 places.
    const wShort = flatWorld(-10);
    const cShort = addChassis(wShort, 1200, 0.65);
    const vShort = createVehicle(wShort, cShort, {
      ...BASE_DRIVELINE,
      wheelbase: 2.8,
      frontDrive: 0.5,
      frontBrake: 0.5,
      rearSteerRatio: -0.5,
    });
    const wExpl = flatWorld(-10);
    const cExpl = addChassis(wExpl, 1200, 0.65);
    const vExpl = createVehicle(wExpl, cExpl, {
      ...BASE_DRIVELINE,
      axles: [
        { z: 1.4, steerRatio: 1, drive: 0.5, brake: 0.5 },
        { z: -1.4, steerRatio: -0.5, drive: 0.5, brake: 0.5 },
      ],
    });
    const ts = applyVehicle(
      wShort,
      vShort,
      { throttle: 0.5, brake: 0, steering: 0.4, gear: 1 },
      dt
    );
    const te = applyVehicle(wExpl, vExpl, { throttle: 0.5, brake: 0, steering: 0.4, gear: 1 }, dt);
    for (let i = 0; i < 4; i++) {
      expect(ts.wheels[i]!.steering).toBeCloseTo(te.wheels[i]!.steering, 12);
    }

    // Runtime crab steering: all steerable wheels turn identically -> diagonal translation with ~0 yaw.
    const wCrab = flatWorld(-10);
    const cCrab = addChassis(wCrab, 1200, 0.65);
    const vCrab = createVehicle(wCrab, cCrab, {
      ...BASE_DRIVELINE,
      wheelbase: 2.8,
      frontDrive: 0.5,
      frontBrake: 0.5,
      rearSteerRatio: -1,
    });
    const crabSteer = 0.5;
    const expectedCrab = 0.5 * crabSteer;
    for (let i = 0; i < 180; i++) {
      const tel = applyVehicle(
        wCrab,
        vCrab,
        { throttle: 0.4, brake: 0, steering: crabSteer, steeringMode: 'crab', gear: 1 },
        dt
      );
      if (i === 0) {
        for (const wheel of tel.wheels) expect(wheel.steering).toBeCloseTo(expectedCrab, 12);
      }
      step(wCrab, dt);
    }
    const vel = getLinearVelocity(wCrab, cCrab);
    const yawRate = getAngularVelocity(wCrab, cCrab)[1]!;
    expect(Math.abs(yawRate)).toBeLessThan(1e-3);
    expect(vel[2]!).toBeGreaterThan(1.0);
    expect(vel[0]! / vel[2]!).toBeCloseTo(Math.tan(expectedCrab), 2);
  });

  it('supports inertial tires, spinTransport and getVehicleState/setVehicleState on 6x6', () => {
    const dt = 1 / 120;
    const w = flatWorld(-10);
    const c = addChassis(w, 1800, 0.68);
    const v = createVehicle(w, c, {
      ...BASE_DRIVELINE,
      axles: [
        { z: 1.5, steerRatio: 1, limitedSlipTorque: 200 },
        { z: 0, steerRatio: 0 },
        { z: -1.5, steerRatio: -1 },
      ],
      tire: { model: 'fiala', lateralStiffness: 30000, longitudinalStiffness: 50000 },
      wheelInertia: 1.5,
      spinTransport: true,
    });
    const s0 = getVehicleState(v);
    expect(s0.wheelSpeeds.length).toBe(6);
    expect(s0.wheelAngles.length).toBe(6);
    expect(s0.spinAxes?.length).toBe(6 * 3 + 3);

    for (let i = 0; i < 40; i++) {
      applyVehicle(w, v, { throttle: 0.6, brake: 0, steering: 0.3, gear: 1 }, dt);
      step(w, dt);
    }
    const s1 = getVehicleState(v);
    expect(s1.wheelSpeeds.every((omega) => omega > 1)).toBe(true);
    setVehicleState(v, s0);
    expect(getVehicleState(v).wheelSpeeds).toEqual(s0.wheelSpeeds);
  });
});

describe('physical 6-wheel rocker-bogie wheeled rover', () => {
  const ROVER_AXLES: readonly VehicleAxleOptions[] = [
    { z: 1.0, steerRatio: 1 },
    { z: 0.0, steerRatio: 0 },
    { z: -1.0, steerRatio: -1 },
  ];
  const ROVER_LINKAGE: VehicleRockerBogieOptions = {
    bogieAxles: 'midRear',
    rocker: {
      mass: 10,
      inertia: [0.8, 0.8, 0.8],
      pivot: [0, 0],
      damping: 25,
    },
    bogie: {
      mass: 6,
      inertia: [0.4, 0.4, 0.4],
      pivot: [-0.15, -0.5],
      damping: 15,
    },
  };

  function makeRoverOptions(
    overrides: Partial<MultiAxleVehicleOptions> = {}
  ): MultiAxleVehicleOptions {
    return {
      ...BASE_DRIVELINE,
      track: 1.4,
      anchorY: 0,
      restLength: 0.4,
      radius: 0.25,
      stiffness: 15000,
      damping: 150,
      cornering: 4000,
      axles: ROVER_AXLES,
      rockerBogie: ROVER_LINKAGE,
      ...overrides,
    };
  }

  it('equalizes all 6 wheel loads on flat terrain with zero differential bar residual', () => {
    const dt = 1 / 240;
    const world = flatWorld(-10);
    // Chassis 148 kg + 2*(10+6) kg = 180 kg -> total weight 1800 N -> 300 N per wheel.
    const chassis = addChassis(world, 148, 0.63, [30, 50, 40]);
    const rover = createVehicle(world, chassis, makeRoverOptions());
    expect(rover.rockerBogie).toBeDefined();

    let tel = applyVehicle(world, rover, { throttle: 0, brake: 0, steering: 0, gear: 0 }, dt);
    for (let i = 0; i < 960; i++) {
      tel = applyVehicle(world, rover, { throttle: 0, brake: 0, steering: 0, gear: 0 }, dt);
      step(world, dt);
    }
    // Exact static equilibrium: chassis (148 kg) + rockers (20 kg) at z=0 split 1/3 front (280 N each)
    // and 2/3 bogie pivot (280 N per mid/rear wheel); bogies (6 kg each) at z=-0.5 add +30 N per mid/rear wheel -> 310 N.
    expect(tel.wheels[0]!.contact!.normalLoad).toBeCloseTo(280, 0);
    expect(tel.wheels[1]!.contact!.normalLoad).toBeCloseTo(280, 0);
    for (let i = 2; i < 6; i++) {
      expect(tel.wheels[i]!.contact!.normalLoad).toBeCloseTo(310, 0);
    }
    const totalLoad = tel.wheels.reduce((s, w) => s + w.contact!.normalLoad, 0);
    expect(totalLoad).toBeCloseTo(1800, 0);
    const rb = getVehicleRockerBogieState(world, rover);
    expect(Math.abs(rb.differentialError)).toBeLessThan(1e-3);
    expect(Math.abs(rb.left.rockerAngle)).toBeLessThan(1e-2);
    expect(Math.abs(rb.right.rockerAngle)).toBeLessThan(1e-2);
    expect(Math.abs(rb.left.bogieAngle)).toBeLessThan(1e-2);
    expect(Math.abs(rb.right.bogieAngle)).toBeLessThan(1e-2);
  });

  it('averages chassis pitch via the differential bar over an asymmetric front-left step', () => {
    const dt = 1 / 240;
    const world = flatWorld(-10);
    const stepHeight = 0.14;
    // Place a static step under front-left wheel (-0.7, y, +1.0) only.
    const bump = addBody(world, { type: 'static', position: [-0.7, stepHeight / 2, 1.0] });
    addCollider(world, bump, {
      shape: { type: 'box', halfExtents: [0.35, stepHeight / 2, 0.35] },
      density: 1,
      friction: 1.2,
    });
    const chassis = addChassis(world, 148, 0.72, [30, 50, 40]);
    const rover = createVehicle(world, chassis, makeRoverOptions());

    let tel = applyVehicle(world, rover, { throttle: 0, brake: 0, steering: 0, gear: 0 }, dt);
    for (let i = 0; i < 840; i++) {
      tel = applyVehicle(world, rover, { throttle: 0, brake: 0, steering: 0, gear: 0 }, dt);
      step(world, dt);
    }
    // All 6 wheels remain grounded!
    for (const w of tel.wheels) {
      expect(w.contact).toBeDefined();
      expect(w.contact!.normalLoad).toBeGreaterThan(150);
    }
    const rb = getVehicleRockerBogieState(world, rover);
    // Differential bar closure: theta_L_rel + theta_R_rel ≈ 0.
    expect(Math.abs(rb.differentialError)).toBeLessThan(2e-3);
    // Left rocker pitches nose-up (negative angle about +X) while right pitches opposite relative to chassis.
    expect(rb.left.rockerAngle).toBeLessThan(-0.02);
    expect(rb.right.rockerAngle).toBeGreaterThan(0.02);
    // Chassis pitch is half the sum of world rocker pitches -> magnitude is roughly half of left rocker's world pitch.
    const chassisPitch = pitchFromQuaternion(getRotation(world, chassis));
    const leftWorldPitch = pitchFromQuaternion(getRotation(world, rover.rockerBogie!.left.rocker));
    const rightWorldPitch = pitchFromQuaternion(
      getRotation(world, rover.rockerBogie!.right.rocker)
    );
    expect(chassisPitch).toBeCloseTo(0.5 * (leftWorldPitch + rightWorldPitch), 2);
    expect(Math.abs(chassisPitch)).toBeLessThan(Math.abs(leftWorldPitch) * 0.7);
    expect(rb.chassisDifferentialTorque).toBeCloseTo(-2 * rb.differentialTorque, 9);
  });

  it('equalizes middle and rear wheel loads via bogie pivot over a middle-left step while keeping all 6 wheels grounded', () => {
    const dt = 1 / 240;
    const stepHeight = 0.14;
    const makeBumpWorld = () => {
      const world = flatWorld(-10);
      const bump = addBody(world, { type: 'static', position: [-0.7, stepHeight / 2, 0.0] });
      addCollider(world, bump, {
        shape: { type: 'box', halfExtents: [0.35, stepHeight / 2, 0.35] },
        density: 1,
        friction: 1.2,
      });
      return world;
    };

    const world = makeBumpWorld();
    const chassis = addChassis(world, 148, 0.72, [30, 50, 40]);
    const rover = createVehicle(world, chassis, makeRoverOptions());
    let tel = applyVehicle(world, rover, { throttle: 0, brake: 0, steering: 0, gear: 0 }, dt);
    for (let i = 0; i < 840; i++) {
      tel = applyVehicle(world, rover, { throttle: 0, brake: 0, steering: 0, gear: 0 }, dt);
      step(world, dt);
    }
    const midLeft = tel.wheels[2]!.contact!.normalLoad;
    const rearLeft = tel.wheels[4]!.contact!.normalLoad;
    const meanBogie = 0.5 * (midLeft + rearLeft);
    // All 6 wheels remain grounded, and the pitched bogie obeys exact finite-rotation moment balance
    // about its live pivot (F_mid * dz_mid + F_rear * dz_rear ≈ 0), whereas a rigid 6x6 loses ground contact!
    for (const w of tel.wheels) {
      expect(w.contact).toBeDefined();
      expect(w.contact!.normalLoad).toBeGreaterThan(150);
    }
    const rb = getVehicleRockerBogieState(world, rover);
    expect(Math.abs(rb.left.bogieAngle)).toBeGreaterThan(0.08);
    const bogiePivotZ = getPosition(world, rb.left.bogie)[2]!;
    const dzMid = rb.left.wheelCenters[1]![2]! - bogiePivotZ;
    const dzRear = rb.left.wheelCenters[2]![2]! - bogiePivotZ;
    const netBogieMoment = midLeft * dzMid + rearLeft * dzRear;
    expect(Math.abs(netBogieMoment) / (meanBogie * 0.5)).toBeLessThan(0.02);

    // Apples-to-apples rigid 6x6 comparison on the exact same 0.14 m middle-left step: unloads an adjacent wheel!
    const rigidWorld = makeBumpWorld();
    const rigidChassis = addChassis(rigidWorld, 180, 0.72, [30, 50, 40]);
    const { rockerBogie: _, ...rigidOpts } = makeRoverOptions();
    const rigid6 = createVehicle(rigidWorld, rigidChassis, rigidOpts);
    let rigidTel = applyVehicle(
      rigidWorld,
      rigid6,
      { throttle: 0, brake: 0, steering: 0, gear: 0 },
      dt
    );
    for (let i = 0; i < 840; i++) {
      rigidTel = applyVehicle(
        rigidWorld,
        rigid6,
        { throttle: 0, brake: 0, steering: 0, gear: 0 },
        dt
      );
      step(rigidWorld, dt);
    }
    const minRigidLoad = Math.min(...rigidTel.wheels.map((w) => w.contact?.normalLoad ?? 0));
    expect(minRigidLoad).toBe(0);
  });

  it('supports frontMid (Sojourner) layout, inertial tires, driving, pause/resume, detach and scenario/snapshot round-trip', () => {
    const dt = 1 / 120;

    // frontMid layout with Fiala inertial tires driving & counter-steering.
    const wFm = flatWorld(-10);
    const cFm = addChassis(wFm, 148, 0.63, [30, 50, 40]);
    const vFm = createVehicle(wFm, cFm, {
      ...makeRoverOptions({
        tire: { model: 'fiala', lateralStiffness: 15000, longitudinalStiffness: 25000 },
        wheelInertia: 1.0,
        rockerBogie: {
          bogieAxles: 'frontMid',
          rocker: { mass: 10, inertia: [0.8, 0.8, 0.8], pivot: [0, 0], damping: 20 },
          bogie: { mass: 6, inertia: [0.4, 0.4, 0.4], pivot: [-0.15, 0.5], damping: 10 },
          tireDamping: 120,
        },
      }),
    });
    expect(vFm.rockerBogie!.bogieAxles).toBe('frontMid');
    for (let i = 0; i < 120; i++) {
      applyVehicle(wFm, vFm, { throttle: 0.4, brake: 0, steering: 0.25, gear: 1 }, dt);
      step(wFm, dt);
    }
    expect(getPosition(wFm, cFm)[2]!).toBeGreaterThan(0.3);

    // Pause / resume leaves rover bodies untouched, then detach removes linkage cleanly.
    setVehicleEnabled(wFm, vFm, false);
    const posBefore = getPosition(wFm, cFm);
    step(wFm, dt);
    expect(getPosition(wFm, cFm)).toEqual(posBefore);
    setVehicleEnabled(wFm, vFm, true);
    detachVehicleSuspension(wFm, vFm);
    expect(() => getVehicleRockerBogieState(wFm, vFm)).toThrow();

    // Scenario JSON & YAML round-trip + snapshotScenario/restoreScenario deterministic replay.
    const scenario: Scenario = {
      version: 1,
      world: { dims: 3, gravity: [0, -10, 0] },
      assets: [
        {
          id: 'ground',
          body: { type: 'static' },
          colliders: [
            { shape: { type: 'halfSpace', normal: [0, 1, 0] }, density: 1, friction: 1.2 },
          ],
        },
        {
          id: 'chassis',
          body: { type: 'dynamic', mass: 148, inertia: [30, 50, 40] },
        },
      ],
      instances: [
        { id: 'floor', asset: 'ground', position: [0, 0, 0] },
        { id: 'rover', asset: 'chassis', position: [0, 0.66, 0] },
      ],
      controllers: [
        {
          id: 'drive',
          type: 'wheeled',
          chassis: 'rover',
          options: makeRoverOptions(),
        },
      ],
    };
    const yaml = serializeScenario(scenario, 'yaml');
    const loaded = loadScenario(yaml, 'yaml');
    const ctrl = loaded.controllers.get('drive')!;
    expect(ctrl.type).toBe('wheeled');
    const veh = (ctrl as Extract<typeof ctrl, { type: 'wheeled' }>).vehicle;

    for (let i = 0; i < 20; i++) {
      applyVehicle(loaded.world, veh, { throttle: 0.3, brake: 0, steering: 0.2, gear: 1 }, dt);
      step(loaded.world, dt);
    }
    const snap = snapshotScenario(loaded);
    for (let i = 0; i < 30; i++) {
      applyVehicle(loaded.world, veh, { throttle: 0.5, brake: 0, steering: -0.3, gear: 1 }, dt);
      step(loaded.world, dt);
    }
    const p1 = getPosition(loaded.world, veh.chassis);
    const rb1 = getVehicleRockerBogieState(loaded.world, veh);

    const restored = restoreScenario(snap);
    const rCtrl = restored.controllers.get('drive')!;
    const rVeh = (rCtrl as Extract<typeof rCtrl, { type: 'wheeled' }>).vehicle;
    for (let i = 0; i < 30; i++) {
      applyVehicle(restored.world, rVeh, { throttle: 0.5, brake: 0, steering: -0.3, gear: 1 }, dt);
      step(restored.world, dt);
    }
    expect(getPosition(restored.world, rVeh.chassis)).toEqual(p1);
    expect(getVehicleRockerBogieState(restored.world, rVeh).left.rockerAngle).toBe(
      rb1.left.rockerAngle
    );
  });

  it('rejects invalid multi-axle, steeringMode and rockerBogie options atomically', () => {
    const w = flatWorld(-10);
    const c = addChassis(w, 1000, 0.65);

    // Fewer than 2 axles.
    expect(() => createVehicle(w, c, { ...BASE_DRIVELINE, axles: [{ z: 1.0 }] })).toThrow();
    // Identical axle z stations (zero wheelbase).
    expect(() => createVehicle(w, c, { ...BASE_DRIVELINE, axles: [{ z: 0 }, { z: 0 }] })).toThrow();
    // rearSteerRatio + axles mutually exclusive.
    expect(() =>
      createVehicle(w, c, {
        ...BASE_DRIVELINE,
        wheelbase: 2.8,
        frontDrive: 0.5,
        frontBrake: 0.5,
        rearSteerRatio: -1,
        axles: [{ z: 1.4, steerRatio: 1 }, { z: -1.4 }],
      })
    ).toThrow();
    // Invalid steeringMode.
    expect(() =>
      createVehicle(w, c, {
        ...BASE_DRIVELINE,
        wheelbase: 2.8,
        frontDrive: 0.5,
        frontBrake: 0.5,
        steeringMode: 'diagonal' as never,
      })
    ).toThrow();
    // All-zero drive weights.
    expect(() =>
      createVehicle(w, c, {
        ...BASE_DRIVELINE,
        axles: [
          { z: 1.4, drive: 0 },
          { z: -1.4, drive: 0 },
        ],
      })
    ).toThrow();
    // Rocker-bogie requires 3 axles.
    expect(() =>
      createVehicle(w, c, {
        ...BASE_DRIVELINE,
        axles: [{ z: 1 }, { z: -1 }],
        rockerBogie: ROVER_LINKAGE,
      })
    ).toThrow();
    // Rocker-bogie out-of-range bogie pivot.
    expect(() =>
      createVehicle(w, c, {
        ...BASE_DRIVELINE,
        axles: ROVER_AXLES,
        rockerBogie: {
          ...ROVER_LINKAGE,
          bogie: { ...ROVER_LINKAGE.bogie, pivot: [-0.15, -1.5] },
        },
      })
    ).toThrow();
    // Rocker-bogie + suspension mutually exclusive.
    expect(() =>
      createVehicle(w, c, {
        ...BASE_DRIVELINE,
        axles: ROVER_AXLES,
        tire: {
          model: 'tmsimple',
          nominalLoad: 3000,
          maxLoad: 6000,
          referenceFriction: 1,
          radialStiffness: 100000,
          longitudinal: {
            stiffness: [40000, 70000],
            peakForce: [3200, 6000],
            slidingForce: [2600, 4800],
          },
          lateral: {
            stiffness: [35000, 60000],
            peakForce: [3000, 5600],
            slidingForce: [2400, 4400],
          },
        },
        wheelInertia: 1,
        suspension: { unsprungMass: 20, inertia: [1, 1, 1], limits: [0.1, 0.6] },
        rockerBogie: ROVER_LINKAGE,
      })
    ).toThrow();
    // Wrong wheelSpeeds length on 6x6.
    const v6 = createVehicle(w, c, {
      ...BASE_DRIVELINE,
      axles: ROVER_AXLES,
      tire: { model: 'fiala', lateralStiffness: 20000, longitudinalStiffness: 30000 },
      wheelInertia: 1,
    });
    expect(() =>
      setVehicleState(v6, { wheelSpeeds: [0, 0, 0, 0], wheelAngles: [0, 0, 0, 0] })
    ).toThrow();
  });
});

const REVIEW_AXLES: readonly VehicleAxleOptions[] = [
  { z: 1.0, steerRatio: 1 },
  { z: 0.0, steerRatio: 0, radius: 0.27 },
  { z: -1.0, steerRatio: -1 },
];

function reviewRover(overrides: Partial<MultiAxleVehicleOptions> = {}): MultiAxleVehicleOptions {
  return {
    ...BASE_DRIVELINE,
    track: 1.4,
    radius: 0.25,
    stiffness: 15000,
    damping: 150,
    cornering: 4000,
    axles: REVIEW_AXLES,
    rockerBogie: {
      bogieAxles: 'midRear',
      rocker: { mass: 10, inertia: [0.8, 0.8, 0.8], pivot: [0, 0], damping: 25 },
      bogie: { mass: 6, inertia: [0.4, 0.4, 0.4], pivot: [-0.15, -0.5], damping: 15 },
      tireDamping: 500,
    },
    wheelInertia: 1.2,
    tireContact: 'envelope',
    tireIntegration: 'explicit',
    tire: {
      model: 'tmeasy',
      width: 0.195,
      nominalLoad: 4000,
      maxLoad: 10000,
      referenceFriction: 0.8,
      radialStiffness: 200000,
      rollingResistance: 0.015,
      longitudinal: {
        stiffness: [80000, 140000],
        peakSlip: [0.12, 0.14],
        peakForce: [4000, 7500],
        slidingSlip: [0.6, 0.65],
        slidingForce: [3000, 5400],
      },
      lateral: {
        stiffness: [60000, 110000],
        peakSlip: [0.16, 0.2],
        peakForce: [3600, 6800],
        slidingSlip: [0.75, 0.8],
        slidingForce: [2950, 5100],
      },
      trail: { fraction: [0.18, 0.135], zeroSlip: [0.14, 0.19], endSlip: [0.8, 0.9] },
    },
    ...overrides,
  };
}

const REVIEW_SOIL = {
  origin: [-1.6, 0, -1.6],
  columns: 81,
  rows: 81,
  cellSize: 0.04,
  bekkerKphi: 2e6,
  bekkerKc: 0,
  exponent: 1.1,
  cohesion: 350,
  frictionAngle: Math.PI / 6,
  shearLength: 0.01,
  elasticStiffness: 2e8,
};

const COAST = { throttle: 0, brake: 0, steering: 0, gear: 0 } as const;

describe('rocker-bogie loads on soil and tread strips', () => {
  it('keeps the lever arm of each soil force about the arm centre', () => {
    const dt = 0.001;
    const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
    const chassis = addChassis(world, 148, 0.62, [30, 50, 40]);
    const rover = createVehicle(world, chassis, reviewRover());
    const hubs = Array.from({ length: 6 }, (_, i) => {
      const axle = REVIEW_AXLES[Math.floor(i / 2)]!;
      return [i % 2 === 0 ? -0.7 : 0.7, 0.62 - BASE_DRIVELINE.restLength, axle.z];
    });
    const soil = createSoil(REVIEW_SOIL);
    const tel = applyVehicle(world, rover, COAST, dt, soil);

    const bodies = new Set(rover.rockerBogie!.wheels.map((w) => w.body));
    let offCentre = 0;
    for (const body of bodies) {
      const com = getPosition(world, body);
      const force = [0, 0, 0];
      const torque = [0, 0, 0];
      rover.rockerBogie!.wheels.forEach((wheel, i) => {
        if (wheel.body !== body) return;
        const report = tel.wheels[i]!;
        const f = report.soil!.force;
        const r = hubs[i]!.map((v, k) => v - com[k]!);
        const lever = [
          r[1]! * f[2]! - r[2]! * f[1]!,
          r[2]! * f[0]! - r[0]! * f[2]!,
          r[0]! * f[1]! - r[1]! * f[0]!,
        ];
        offCentre = Math.max(offCentre, Math.abs(lever[0]!));
        const spin = (-1.2 * report.angularSpeed!) / dt;
        for (let k = 0; k < 3; k++) {
          force[k]! += f[k]!;
          torque[k]! += lever[k]! + report.soil!.torque[k]! + (k === 0 ? spin : 0);
        }
      });
      const slot = 3 * requireSlot(world.bodies, body);
      for (let k = 0; k < 3; k++) {
        expect(world.bodies.fields.force[slot + k]!).toBeCloseTo(force[k]!, 8);
        expect(world.bodies.fields.torque[slot + k]!).toBeCloseTo(torque[k]!, 8);
      }
    }
    // The case is vacuous unless a hub load has a real moment about its arm.
    expect(offCentre).toBeGreaterThan(10);
  });

  it('loads treadStrips hubs through the tire only, with tire damping and axle radius', () => {
    const dt = 0.001;
    const run = (treadStrips: number | undefined, mixed: boolean) => {
      const world = flatWorld(0);
      const chassis = addChassis(world, 148, 0.64, [30, 50, 40]);
      const rover = createVehicle(
        world,
        chassis,
        reviewRover(treadStrips === undefined ? {} : { treadStrips, mixedTerrain: mixed })
      );
      for (const body of [chassis, ...rover.rockerBogie!.wheels.map((w) => w.body)])
        setLinearVelocity(world, body, [0, -0.1, 0]);
      // The bed lies under the pavement, so every support is the road.
      const soil = mixed ? createSoil({ ...REVIEW_SOIL, origin: [-1.6, -0.5, -1.6] }) : undefined;
      return applyVehicle(world, rover, COAST, dt, soil).wheels;
    };
    const disc = run(undefined, false);
    const strips = run(3, true);
    strips.forEach((w, i) =>
      expect(w.contact!.normalLoad).toBeCloseTo(disc[i]!.contact!.normalLoad, 6)
    );
    // Load = k * depth + tire damping * closing speed. The depth is the envelope's,
    // close to axle radius minus hub height (0.24 m).
    for (const [i, depth] of [
      [0, 0.01],
      [2, 0.03],
    ] as const) {
      const w = strips[i]!;
      expect(w.contact!.normalLoad).toBeCloseTo(200000 * w.tire!.deflection! + 500 * 0.1, 6);
      expect(Math.abs(w.tire!.deflection! / depth - 1)).toBeLessThan(0.02);
    }
  });
});

describe('two-axle vehicles keep the four-wheel arithmetic', () => {
  it('steers and reports engine speed exactly as the wheelbase formulas do', () => {
    const wheelbase = 2.7;
    const frontDrive = 0.3;
    const radius = 0.33;
    const options = { ...BASE_DRIVELINE, radius, wheelbase, frontDrive, frontBrake: 0.5 };
    const world = flatWorld(-10);
    const chassis = addChassis(world, 1200, 0.65);
    const vehicle = createVehicle(world, chassis, options);
    let differs = 0;
    for (let i = -100; i <= 100; i++) {
      const steering = i / 100;
      setLinearVelocity(world, chassis, [0, 0, 3 + i / 7]);
      const tel = applyVehicle(world, vehicle, { ...COAST, steering, gear: 1 }, 1 / 120);
      const curvature = Math.tan(options.maxSteer * steering) / wheelbase;
      for (const [k, side] of [-1, 1].entries()) {
        const x = (side * options.track) / 2;
        expect(tel.wheels[k]!.steering).toBe(Math.atan2(wheelbase * curvature, 1 - x * curvature));
      }
      const road = tel.wheels.reduce(
        (speed, w, k) => speed + w.speed * ((k < 2 ? frontDrive : 1 - frontDrive) / 2),
        0
      );
      const ratio = options.finalDrive * options.gears[0];
      expect(tel.rpm).toBe(Math.max(0, (Math.abs(road * ratio) * 30) / (Math.PI * radius)));
      if (wheelbase * curvature !== Math.tan(options.maxSteer * steering)) differs++;
    }
    expect(differs).toBeGreaterThan(0);
    expect(radius * frontDrive + radius * (1 - frontDrive)).not.toBe(radius);
  });

  it('rejects invalid soilShear before the linkage adds bodies', () => {
    const world = flatWorld(-10);
    const chassis = addChassis(world, 148, 0.63, [30, 50, 40]);
    const before = checksum(world);
    expect(() =>
      createVehicle(
        world,
        chassis,
        reviewRover({ soilShear: { areaRatio: -1, cohesion: 1, frictionAngle: 0, shearLength: 1 } })
      )
    ).toThrow(RangeError);
    expect(checksum(world)).toBe(before);
  });

  it('replays an inertial-tire rover from a snapshot with every arm and the chassis pose', () => {
    const dt = 1 / 480;
    const rover = reviewRover();
    const scenario: Scenario = {
      version: 1,
      world: { dims: 3, gravity: [0, -10, 0] },
      assets: [
        {
          id: 'ground',
          body: { type: 'static' },
          colliders: [
            { shape: { type: 'halfSpace', normal: [0, 1, 0] }, density: 1, friction: 1.2 },
          ],
        },
        { id: 'chassis', body: { type: 'dynamic', mass: 148, inertia: [30, 50, 40] } },
      ],
      instances: [
        { id: 'floor', asset: 'ground', position: [0, 0, 0] },
        { id: 'rover', asset: 'chassis', position: [0, 0.64, 0] },
      ],
      controllers: [{ id: 'drive', type: 'wheeled', chassis: 'rover', options: rover }],
    };
    const drive = (scene: ReturnType<typeof loadScenario>, steps: number, steering: number) => {
      const c = scene.controllers.get('drive')!;
      const v = (c as Extract<typeof c, { type: 'wheeled' }>).vehicle;
      for (let i = 0; i < steps; i++) {
        applyVehicle(scene.world, v, { throttle: 0.2, brake: 0, steering, gear: 1 }, dt);
        step(scene.world, dt);
      }
      const arms = getVehicleRockerBogieState(scene.world, v);
      return {
        position: getPosition(scene.world, v.chassis),
        rotation: getRotation(scene.world, v.chassis),
        angles: [
          arms.left.rockerAngle,
          arms.left.bogieAngle,
          arms.right.rockerAngle,
          arms.right.bogieAngle,
        ],
      };
    };
    const loaded = loadScenario(serializeScenario(scenario, 'yaml'), 'yaml');
    drive(loaded, 20, 0.2);
    const snap = snapshotScenario(loaded);
    const expected = drive(loaded, 40, -0.3);
    expect(Math.max(...expected.angles.map(Math.abs))).toBeGreaterThan(0);
    expect(drive(restoreScenario(snap), 40, -0.3)).toEqual(expected);
  });
});
