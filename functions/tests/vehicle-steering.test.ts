import { expect, it } from 'bun:test';
import document from '../../examples/vehicle-steering.json' with { type: 'json' };
import {
  addBody,
  addCollider,
  applyForce,
  applyVehicle,
  bodyCount,
  checksum,
  createVehicle,
  createWorld,
  detachVehicleSuspension,
  getAngularVelocity,
  getLinearVelocity,
  getMass,
  getPosition,
  getVehicleState,
  getVehicleSteeringState,
  getVehicleSuspensionState,
  isBodyEnabled,
  loadScenario,
  removeJoint,
  restoreScenario,
  serializeScenario,
  setAxisLocks,
  setBodyEnabled,
  setJointAxisMotor,
  setJointServo,
  setPosition,
  setRotation,
  setVehicleEnabled,
  setVehicleState,
  setVehicleSteering,
  snapshotScenario,
  step,
  velocityAtPoint,
  type LoadedScenario,
  type VehicleOptions,
  type VehicleSteeringOptions,
} from '../src/index';

const options = document.controllers[0]!.options as unknown as VehicleOptions;
const steering: VehicleSteeringOptions = {
  span: 0.8,
  mount: [0, -0.15],
  arm: [-0.055, 0, -0.15],
  mass: 8,
  inertia: [0.1, 0.45, 0.45],
  pinionRadius: 0.02,
  stiffness: 36000,
  damping: 2300,
  maxForce: 5000,
};
const strut = {
  unsprungMass: 40,
  inertia: [2, 1.5, 1.2],
  initialLength: 0.3,
  limits: [0.12, 0.48],
};
const mass = { type: 'dynamic', mass: 1200, inertia: [800, 1500, 600] } as const;
const coast = { gear: 0, throttle: 0, steering: 0, brake: 0 };
const zero = [0, 0, 0],
  dt = 0.001;
function bench(spec = steering, overrides: Partial<VehicleOptions> = {}, hubY = 0) {
  const w = createWorld({ dims: 3, gravity: zero, solver: { iterations: 192 } });
  const c = addBody(w, { ...mass, position: [0, 0.3 + hubY, -1.3] });
  setAxisLocks(w, c, { translation: [true, true, true], rotation: true });
  const v = createVehicle(w, c, {
    ...options,
    restLength: 0.3,
    suspension: { ...strut, steering: spec },
    ...overrides,
  });
  return { w, c, v };
}

it('reflects both upright inertias into a capped rack, with equal input and output power', () => {
  const { w, v } = bench();
  const r = v.rack!;
  setJointServo(w, r.joint, 0, steering.stiffness, steering.damping, 120);
  setVehicleSteering(w, v, 1);
  const initial = getVehicleSteeringState(w, v);
  expect(initial.target).toBe(r.travel);
  expect(initial.position).toBeCloseTo(0, 13);
  expect(initial.left.angle).toBeCloseTo(0, 13);
  step(w, dt);
  const s = getVehicleSteeringState(w, v);
  const effective = 8 + (2 * 1.5) / 0.15 ** 2;
  const speed = (-120 * dt) / effective;
  expect(s.force).toBeCloseTo(-120, 10);
  expect(s.speed).toBeCloseTo(speed, 9);
  expect(s.position).toBeCloseTo(dt * speed, 12);
  expect(s.pinionTorque).toBeCloseTo(2.4, 12);
  expect(s.pinionAngle).toBeCloseTo(-s.position / 0.02, 12);
  expect(s.pinionTorque * s.pinionSpeed).toBeCloseTo(s.force * s.speed, 12);
  expect(s.force + s.tieForce).toBeCloseTo((8 * speed) / dt, 7);
  for (const rod of [s.left, s.right]) {
    expect(rod.speed).toBeCloseTo(-speed / 0.15, 8);
    expect(-0.15 * rod.force[0]!).toBeCloseTo((1.5 * rod.speed) / dt, 7);
    expect(rod.torque).toBeGreaterThan(0);
  }
});

// Solve for each wheel from its actual rod length, independently of the
// implementation's assembly triangle and mean steering calibration.
function endpointYaw(sign: number, x: number, z: number, q: number) {
  const gap = (angle: number) => {
    const X = sign * (0.4 + x * Math.cos(angle)) + z * Math.sin(angle) - q;
    const Z = z * (Math.cos(angle) - 1) - sign * x * Math.sin(angle);
    return Math.hypot(X, Z) - (0.4 + x);
  };
  let lo = 0,
    hi = 0.75;
  expect(gap(lo) * gap(hi)).toBeLessThan(0);
  for (let i = 0; i < 60; i++) {
    const mid = (lo + hi) / 2;
    if (gap(lo) * gap(mid) > 0) lo = mid;
    else hi = mid;
  }
  return hi;
}
for (const direction of [-1, 1])
  it(
    'calibrates a physical ' +
      (direction > 0 ? 'leading' : 'trailing') +
      ' rack with unequal wheel angles at full lock',
    () => {
      // A rack ahead of the axle needs a larger outboard offset to
      // approach the same Ackermann geometry as the trailing arms.
      const x = direction > 0 ? 0.1 : -0.055,
        z = direction * 0.15;
      const { w, v } = bench({ ...steering, arm: [x, 0, z], mount: [0, z] });
      const { travel, body } = v.rack!;
      expect(Math.sign(travel)).toBe(direction);
      const left = endpointYaw(-1, x, z, travel),
        right = endpointYaw(1, x, z, travel);
      expect((left + right) / 2).toBeCloseTo(options.maxSteer, 12);
      expect(right).toBeGreaterThan(left);
      setVehicleSteering(w, v, 1);
      setPosition(w, body, [travel, 0, z]);
      for (const [i, angle] of [left, right].entries())
        setRotation(w, v.struts![i]!.body, [Math.cos(angle / 2), 0, Math.sin(angle / 2), 0]);
      const start = getVehicleSteeringState(w, v);
      expect(start.left.error).toBeCloseTo(0, 12);
      expect(start.right.error).toBeCloseTo(0, 12);
      applyForce(w, body, [direction * 500, 0, 0]);
      step(w, dt);
      const s = getVehicleSteeringState(w, v);
      expect(s.position).toBeCloseTo(travel, 11);
      expect(s.stopForce).toBeCloseTo(-direction * 500, 6);
      expect(s.ackermannError).toBeCloseTo(
        Math.sin(right - left) - (1.6 / 2.6) * Math.sin(left) * Math.sin(right),
        11
      );
      expect(s.toe).toBeCloseTo(left - right, 11);
      expect(Math.abs(s.ackermannError)).toBeLessThan(0.003);
    }
  );

for (const tireContact of ['ray', 'envelope'] as const)
  it(
    'feeds ' +
      tireContact +
      ' patch forces, trail, scrub and aligning moments back through the rack',
    () => {
      const { w, v } = bench({ ...steering, kingpin: [-0.03, 0.025] }, { tireContact }, 0.304);
      const bridge = addBody(w, {
        type: 'kinematic-velocity',
        position: [0, -0.1, 0],
        linearVelocity: [-1.4, 0, -6],
      });
      addCollider(w, bridge, {
        density: 1,
        friction: 0.8,
        shape: { type: 'box', halfExtents: [5, 0.1, 5] },
      });
      // Prove the rack itself cannot become a support under either tyre query.
      addCollider(w, v.rack!.body, {
        density: 1,
        contributesMass: false,
        offset: [0.8, -0.12, 0.15],
        shape: { type: 'box', halfExtents: [0.03, 0.01, 0.04] },
      });
      setVehicleState(v, { ...getVehicleState(v), wheelSpeeds: Array(4).fill(6 / 0.32) });
      const before = getVehicleSteeringState(w, v);
      const wheels = applyVehicle(w, v, coast, dt).wheels;
      step(w, dt);
      const after = getVehicleSteeringState(w, v);
      const hubs = getVehicleSuspensionState(w, v);
      for (const [i, rod] of [after.left, after.right].entries()) {
        const wheel = wheels[i]!;
        const load = wheel.contact!;
        const { pivot } = i ? before.right : before.left;
        const [x, , z] = load.hit.point;
        expect(load.hit.body).toBe(bridge);
        const torque =
          (z! - pivot[2]!) * load.force[0]! -
          (x! - pivot[0]!) * load.force[2]! +
          wheel.tire!.aligningMoment;
        expect(wheel.roadSteeringTorque).toBeCloseTo(torque, 8);
        expect(Math.abs(torque)).toBeGreaterThan(1);
        const leverMoment = -0.175 * rod.force[0]!;
        const inertia = 1.5 + 40 * (0.03 ** 2 + 0.025 ** 2);
        expect(torque + leverMoment).toBeCloseTo((inertia * rod.speed) / dt, 6);
        for (let d = 0; d < 3; d++)
          expect(hubs[i]!.force[d]! + load.force[d]!).toBeCloseTo(
            (40 * hubs[i]!.velocity[d]!) / dt,
            6
          );
      }
      expect(wheels[2]!.roadSteeringTorque).toBeUndefined();
      expect(after.target).toBeCloseTo(0, 12);
      expect(Math.abs(after.position)).toBeGreaterThan(1e-8);
      expect(Math.abs(after.pinionTorque)).toBeGreaterThan(0.001);
      const next = applyVehicle(w, v, { ...coast, steering: -1 }, dt);
      expect(next.wheels[1]!.steering).toBeCloseTo(after.right.angle, 12);
      expect(getVehicleSteeringState(w, v).target).toBeCloseTo(-v.rack!.travel, 12);
    }
  );

it('starts with toe in a rotating frame and conserves total linear momentum under steering loads', () => {
  const w = createWorld({ dims: 3, gravity: zero, solver: { iterations: 48 } });
  const c = addBody(w, {
    ...mass,
    position: [1, 2, 3],
    rotation: [Math.SQRT1_2, 0, Math.SQRT1_2, 0],
    linearVelocity: [1, 0, 3],
    angularVelocity: [0.1, 0.2, 0.3],
  });
  const v = createVehicle(w, c, options);
  const rack = v.rack!;
  const initial = getVehicleSteeringState(w, v);
  expect(initial.left.angle).toBeCloseTo(0.005, 12);
  expect(initial.right.angle).toBeCloseTo(-0.005, 12);
  expect(initial.toe).toBeCloseTo(0.01, 12);
  const spins = getVehicleState(v).wheelSpeeds;
  for (const [i, angle] of [0.005, -0.005, 0, 0].entries()) {
    // Chassis forward is world +X and chassis right is world −Z.
    const [x, , z] = getLinearVelocity(w, v.struts![i]!.body);
    expect(spins[i]! * options.radius).toBeCloseTo(x! * Math.cos(angle) - z! * Math.sin(angle), 12);
  }
  expect(getLinearVelocity(w, rack.body)).toEqual(velocityAtPoint(w, c, getPosition(w, rack.body)));
  expect(getAngularVelocity(w, rack.body)).toEqual(getAngularVelocity(w, c));
  const all = [
    c,
    rack.body,
    ...v.struts!.flatMap((s) => [
      s.body,
      s.wishbone!.upper.body,
      s.wishbone!.lower.body,
      s.antiRoll!.body,
    ]),
  ];
  expect(bodyCount(w)).toBe(all.length);
  const momentum = () =>
    [0, 1, 2].map((d) =>
      all.reduce((sum, b) => sum + getMass(w, b) * getLinearVelocity(w, b)[d]!, 0)
    );
  const start = momentum();
  setVehicleSteering(w, v, 0.6);
  step(w, dt);
  for (const [d, value] of momentum().entries()) expect(value).toBeCloseTo(start[d]!, 8);
  setVehicleEnabled(w, v, false);
  expect(all.every((b) => !isBodyEnabled(w, b))).toBe(true);
  setVehicleEnabled(w, v, true);
  expect(all.every((b) => isBodyEnabled(w, b))).toBe(true);
  detachVehicleSuspension(w, v);
  expect(w.joints.byHandle.size).toBe(0);
  expect(bodyCount(w)).toBe(1);
  expect(() => getVehicleSteeringState(w, v)).toThrow(/detached/);
});

it('replays steering, bump and wheel dynamics after JSON/YAML loading and a scenario checkpoint', () => {
  const a = loadScenario(JSON.stringify(document), 'json');
  const b = loadScenario(serializeScenario(a.scenario, 'yaml'), 'yaml');
  const car = (s: LoadedScenario) => {
    const entry = s.controllers.get('controller');
    if (entry?.type !== 'wheeled') throw Error('missing car');
    return entry.vehicle;
  };
  const advance = (s: LoadedScenario, input: number) => {
    const report = applyVehicle(s.world, car(s), { ...coast, steering: input }, dt);
    step(s.world, dt);
    return report;
  };
  expect(advance(a, 0.45)).toEqual(advance(b, 0.45));
  const v = car(a);
  expect(getVehicleSteeringState(a.world, v).pinionTorque).toBeGreaterThan(0);
  const checkpoint = snapshotScenario(a);
  const replay = restoreScenario(checkpoint);
  expect(advance(a, -0.5)).toEqual(advance(replay, -0.5));
  expect(getVehicleSteeringState(a.world, v)).toEqual(
    getVehicleSteeringState(replay.world, car(replay))
  );
  expect(checksum(a.world)).toBe(checksum(replay.world));
  removeJoint(a.world, v.rack!.joint);
  removeJoint(replay.world, car(replay).struts![1]!.tieRod!.joint);
  setJointAxisMotor(b.world, car(b).struts![0]!.joint, 'AngX', {
    target: 0,
    stiffness: 200,
    maxEffort: 30,
  });
  for (const s of [a, b, replay]) {
    const before = checksum(s.world),
      wheel = getVehicleState(car(s));
    expect(() => snapshotScenario(s)).toThrow();
    expect(() => advance(s, 0.5)).toThrow();
    expect(checksum(s.world)).toBe(before);
    expect(getVehicleState(car(s))).toEqual(wheel);
  }
}, 60000);

it('keeps a pending target unchanged on invalid or failed tyre calls and a disabled rack', () => {
  const { w, v } = bench();
  setVehicleSteering(w, v, 0.1);
  const first = checksum(w);
  expect(() => setVehicleSteering(w, v, 1.01)).toThrow();
  expect(() => applyVehicle(w, v, { ...coast, steering: NaN }, dt)).toThrow();
  expect(checksum(w)).toBe(first);
  setBodyEnabled(w, v.rack!.body, false);
  const paused = checksum(w);
  expect(() => applyVehicle(w, v, { ...coast, steering: 0.9 }, dt)).toThrow(/disabled/);
  expect(checksum(w)).toBe(paused);
  setBodyEnabled(w, v.rack!.body, true);
  setVehicleState(v, {
    ...getVehicleState(v),
    wheelSpeeds: [0, 0, 0, 1e308],
    wheelAngles: [0, 0, 0, 1e308],
  });
  const loaded = checksum(w),
    state = getVehicleState(v);
  expect(() => applyVehicle(w, v, { ...coast, steering: 0.7 }, 1)).toThrow(/overflow/);
  expect(getVehicleState(v)).toEqual(state);
  expect(checksum(w)).toBe(loaded);
});

it('rejects invalid geometry, unreachable nominal stroke and malformed actuators without partial creation', () => {
  const w = createWorld({ dims: 3 });
  const c = addBody(w, mass),
    before = checksum(w);
  for (const bad of [
    { span: 2 },
    { span: 0 },
    { mount: [1] },
    { arm: [0, 0, 0] },
    { arm: [-0.29, 0, -0.15] },
    { kingpin: [NaN, 0] },
    { toe: 1.5 },
    { pinionRadius: 0 },
    { mass: 0 },
    { inertia: [1, 2, -3] },
    { stiffness: 0 },
    { damping: -1 },
    { maxForce: 0 },
    { unknown: true },
  ])
    expect(() =>
      createVehicle(w, c, {
        ...options,
        suspension: { ...strut, steering: { ...steering, ...bad } },
      })
    ).toThrow();
  expect(checksum(w)).toBe(before);
  const plain = createVehicle(w, c, { ...options, suspension: strut });
  expect(plain.rack).toBeUndefined();
  expect(() => setVehicleSteering(w, plain, 0.2)).toThrow(/no steering/);
  const turns = applyVehicle(w, plain, { ...coast, steering: 1 }, dt).wheels;
  expect(turns[1]!.steering).toBeGreaterThan(options.maxSteer);
  expect(turns[0]!.steering).toBeLessThan(options.maxSteer);
});
