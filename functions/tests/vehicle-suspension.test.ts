import { readFileSync } from 'node:fs';
import { expect, it } from 'bun:test';
import document from '../../examples/vehicle-suspension.json' with { type: 'json' };
import {
  addBody,
  addCollider,
  applyVehicle,
  bodyCount,
  checksum,
  createVehicle,
  createWasmStepper,
  createWorld,
  detachVehicleSuspension,
  evaluateTire,
  getAngularVelocity,
  getLinearVelocity,
  getMass,
  getPosition,
  getVehicleState,
  getVehicleSuspensionState,
  isBodyEnabled,
  loadScenario,
  removeJoint,
  restoreScenario,
  serializeScenario,
  setAxisLocks,
  setBodyEnabled,
  setLinearVelocity,
  setJointServo,
  setVehicleEnabled,
  snapshotScenario,
  step,
  stepTMeasyTire,
  tmeasyNormalForce,
  velocityAtPoint,
  worldPoint,
  type LoadedScenario,
  type TMeasyModel,
  type VehicleOptions,
} from '../src/index';

const options = document.controllers[0]!.options as unknown as VehicleOptions;
const model = options.tire as TMeasyModel;
const suspension = options.suspension!;
const coast = { gear: 0, throttle: 0, steering: 0, brake: 0 };
const dt = 0.001;
const wasm = createWasmStepper();

function car(s: LoadedScenario) {
  const c = s.controllers.get('controller');
  if (c?.type !== 'wheeled') throw Error('missing wheel controller');
  return c.vehicle;
}
function samples(kind: string) {
  return readFileSync(new URL('./fixtures/chrono-' + kind + '.csv', import.meta.url), 'utf8')
    .trim()
    .split('\n')
    .slice(1)
    .map((r) => r.split(',').map(Number));
}

it('matches native Chrono startup for both the handling curve and the low-speed tread history', () => {
  const rows = samples('tmeasy-startup');
  expect(rows).toHaveLength(68);
  const tire = { ...model, radialQuadratic: 0 };
  for (const low of [0, 1]) {
    const data = rows.filter((r) => r[0] === low);
    const deflection = data[0]![2]!;
    const normalLoad = tmeasyNormalForce(tire, 0.32, deflection);
    let bristles: readonly number[] = [0, 0];
    for (let ms = 0; ms <= 300; ms++) {
      const input = {
        time: ms / 1000,
        camber: 0.1,
        radius: 0.32,
        normalLoad,
        friction: 0.75,
        deflection,
        longitudinalSpeed: low ? 0.05 : 10,
        lateralSpeed: low ? -0.02 : 0.3,
        angularSpeed: low ? 0.4 : 35,
      };
      const t = stepTMeasyTire(tire, input, bristles, dt);
      bristles = t.next;
      const row = data.find((r) => r[1] === ms);
      if (!row) continue;
      const actual = [
        t.deflection!,
        t.longitudinalForce,
        t.lateralForce,
        normalLoad,
        t.overturningMoment!,
        t.rollingTorque,
        t.aligningMoment,
        ...bristles,
      ];
      actual.forEach((x, k) =>
        expect(Math.abs(x - row[k + 2]!)).toBeLessThan(k < 4 ? 1e-8 : k < 7 ? 1e-10 : 1e-13)
      );
      if (ms === 100) {
        expect(Math.abs(bristles[0]!)).toBeGreaterThan(0);
        expect(Math.abs(t.longitudinalForce)).toBe(0);
        expect(normalLoad).toBeGreaterThan(0);
      }
    }
  }
});

function runRoad(kind: number) {
  const doc = structuredClone(document);
  const o = doc.controllers[0]!.options;
  // Chrono prescribes forward speed. Let the mass move freely in heave.
  o.friction = 0;
  o.tire.rollingResistance = 0;
  Reflect.deleteProperty(o.tire, 'startup');
  if (kind === 3)
    for (const box of doc.assets[0]!.colliders!.slice(1)) {
      box.shape.halfExtents = [2, 0.0225, 1];
      box.offset = [0, 0.0225, box.offset![2]! + 1];
    }
  return loadScenario(JSON.stringify(doc), 'json');
}

const reference = samples('suspension');
for (const road of [3, 4])
  for (const hz of [1000, 2000, 4000]) {
    it(
      'matches the Chrono TSDA and TMeasy ' + (road === 3 ? 'step' : 'cleat') + ' at ' + hz + ' Hz',
      () => {
        expect(reference).toHaveLength(305);
        const scene = runRoad(road),
          w = scene.world,
          v = car(scene);
        const rows = reference.filter((r) => r[0] === road && r[1] === hz);
        const advance = road === 4 ? step : wasm;
        // Include the impact, release and recontact at each resolution, and
        // check the complete half second of decaying motion at the base rate.
        const count = hz === 1000 ? 500 : 0.16 * hz;
        const changes: number[] = [];
        let active = true;
        for (let i = 1; i <= count; i++) {
          const tire = applyVehicle(w, v, coast, 1 / hz).wheels[0]!;
          advance(w, 1 / hz);
          if (active !== !!tire.contact) changes.push(i);
          active = !!tire.contact;
          const row = rows.find((r) => r[2] === i);
          if (!row) continue;
          const a = getVehicleSuspensionState(w, v)[0]!;
          const actual = [
            getPosition(w, v.chassis)[1]!,
            getLinearVelocity(w, v.chassis)[1]!,
            a.center[1]!,
            a.velocity[1]!,
            a.springForce,
            Number(active),
            tire.envelope?.depth ?? 0,
            tire.contact?.normalLoad ?? 0,
            tire.tire?.overturningMoment ?? 0,
          ];
          const tolerances = [1e-9, 1e-8, 1e-9, 1e-8, 1e-5, 1e-12, 1e-9, 1e-5, 1e-7];
          actual.forEach((x, k) => expect(Math.abs(x - row[k + 3]!)).toBeLessThan(tolerances[k]!));
        }
        expect(changes).toEqual(
          road === 3 ? [] : hz === 1000 ? [129, 141] : hz === 2000 ? [257, 280] : [513, 559]
        );
      },
      30000
    );
  }

it('couples carrier inertia and spring forces implicitly in free flight and conserves vertical momentum', () => {
  const w = createWorld({ dims: 3, gravity: [0, 0, 0] });
  const c = addBody(w, { type: 'dynamic', mass: 1200, inertia: [800, 1500, 600] });
  setAxisLocks(w, c, { rotation: true });
  const v = createVehicle(w, c, options);
  const { unsprungMass: m, initialLength: l } = suspension;
  const { stiffness: k, damping: d, restLength: l0 } = options;
  const force = (k * (l0 - l!)) / (1 + dt * (d + dt * k) * (1 / m + 4 / 1200));
  const before = getVehicleSuspensionState(w, v);
  expect(before).toHaveLength(4);
  expect(before[0]!.center).toEqual([-0.8, -0.302, 1.3]);
  expect(bodyCount(w)).toBe(5);
  expect(applyVehicle(w, v, coast, dt).wheels.every((x) => !x.contact)).toBe(true);
  step(w, dt);
  const sprung = getLinearVelocity(w, c)[1]!;
  expect(sprung).toBeCloseTo((4 * force * dt) / 1200, 11);
  let momentum = sprung * 1200;
  for (const a of getVehicleSuspensionState(w, v)) {
    expect(a.velocity[1]).toBeCloseTo((-force * dt) / m, 11);
    expect(a.springForce).toBeCloseTo(force, 7);
    expect(a.stopForce).toBeCloseTo(0, 8);
    expect(a.speed).toBeCloseTo(sprung - a.velocity[1]!, 11);
    expect(a.length).toBeCloseTo(l! + a.speed * dt, 11);
    expect(a.compression).toBeCloseTo(l0 - a.length, 11);
    momentum += m * a.velocity[1]!;
  }
  expect(momentum).toBeCloseTo(0, 10);
});

it('reports signed bump and rebound stop loads independently of the damper', () => {
  const w = createWorld({ dims: 3, gravity: [0, 0, 0] });
  const c = addBody(w, { type: 'dynamic', mass: 1200, inertia: [800, 1500, 600] });
  setAxisLocks(w, c, { translation: [true, true, true], rotation: true });
  const v = createVehicle(w, c, {
    ...options,
    suspension: { ...suspension, limits: [0.295, 0.31] },
  });
  setLinearVelocity(w, v.struts![0]!.body, [0, 100, 0]);
  setLinearVelocity(w, v.struts![1]!.body, [0, -100, 0]);
  wasm(w, dt);
  const states = getVehicleSuspensionState(w, v);
  expect(states[0]!.length).toBeCloseTo(0.295, 10);
  expect(states[1]!.length).toBeCloseTo(0.31, 10);
  expect(states[0]!.stopForce).toBeGreaterThan(0);
  expect(states[1]!.stopForce).toBeLessThan(0);
  for (const a of states) {
    expect(-a.force[1]!).toBeCloseTo(a.stopForce + a.springForce, 6);
    expect(a.springForce).toBeCloseTo(
      options.stiffness * a.compression - options.damping * a.speed,
      4
    );
  }
});

it('balances chassis, carriers, tread spin and a dynamic road under drive torque', () => {
  for (const tireContact of ['ray', 'envelope'] as const) {
    const w = createWorld({ dims: 3, gravity: [0, 0, 0] });
    const ground = addBody(w, {
      type: 'dynamic',
      mass: 5000,
      inertia: [5000, 5000, 5000],
      position: [0, -0.1, 0],
    });
    addCollider(w, ground, {
      shape: { type: 'box', halfExtents: [4, 0.1, 4] },
      friction: 0.75,
      contributesMass: false,
      density: 1,
    });
    const body = addBody(w, {
      type: 'dynamic',
      mass: 1200,
      inertia: [800, 800, 800],
      position: [0, 0.606, 0],
    });
    const { startup: _, ...tire } = model;
    const v = createVehicle(w, body, { ...options, tire, tireContact, camber: [0, 0, 0, 0] });
    const wheel = applyVehicle(w, v, { ...coast, gear: 1, throttle: 1 }, dt).wheels[0]!;
    expect(wheel.contact!.normalLoad).toBeCloseTo(
      tmeasyNormalForce(tire, 0.32, wheel.tire!.deflection!),
      7
    );
    expect(wheel.contact!.force[2]).toBeGreaterThan(0);
    step(w, dt);
    expect((getLinearVelocity(w, ground)[1]! * 5000) / dt).toBeCloseTo(
      -4 * wheel.contact!.normalLoad,
      7
    );
    let py = 0,
      pz = 0;
    let spin = getVehicleState(v).wheelSpeeds.reduce(
      (sum, rate) => sum + rate * options.wheelInertia!,
      0
    );
    for (const h of [ground, body, ...v.struts!.map((s) => s.body)]) {
      const x = getPosition(w, h),
        vel = getLinearVelocity(w, h),
        mass = getMass(w, h);
      const inertia = h === ground ? 5000 : h === body ? 800 : 1;
      py += mass * vel[1]!;
      pz += mass * vel[2]!;
      spin += inertia * getAngularVelocity(w, h)[0]! + mass * (x[1]! * vel[2]! - x[2]! * vel[1]!);
    }
    expect(py).toBeCloseTo(0, 9);
    expect(pz).toBeCloseTo(0, 9);
    expect(spin).toBeCloseTo(0, 9);
  }
});

it('measures tire damping from carrier velocity and filters chassis and all of its struts', () => {
  const w = createWorld({ dims: 3, gravity: [0, 0, 0] });
  const ground = addBody(w, { type: 'static' });
  addCollider(w, ground, { density: 1, shape: { type: 'halfSpace', normal: [0, 1, 0] } });
  const body = addBody(w, {
    type: 'dynamic',
    mass: 1200,
    inertia: [800, 800, 800],
    position: [0, 0.606, 0],
  });
  const v = createVehicle(w, body, options);
  const first = v.struts![0]!.body;
  addCollider(w, first, {
    density: 1,
    contributesMass: false,
    shape: { type: 'sphere', radius: 0.1 },
  });
  setLinearVelocity(w, first, [0, -0.3, 0]);
  setLinearVelocity(w, v.struts![1]!.body, [0, 10, 0]);
  const { wheels } = applyVehicle(w, v, coast, dt);
  expect(wheels[0]!.contact!.hit.body).toBe(ground);
  expect(wheels[0]!.contact!.normalLoad - wheels[2]!.contact!.normalLoad).toBeCloseTo(270, 8);
  expect(wheels[1]!.contact).toBeUndefined();
  expect(wheels[0]!.angularSpeed).toBeCloseTo(0, 10);
});

it('restores all four struts, road overlap and startup clock from a named scenario across TS and WASM', () => {
  const doc = structuredClone(document);
  doc.controllers[0]!.options.tire.startup = { begin: 0.002, end: 0.014 };
  const a = loadScenario(JSON.stringify(doc), 'json');
  const b = loadScenario(serializeScenario(a.scenario, 'yaml'), 'yaml');
  const drive = { ...coast, gear: 1, throttle: 0.6, steering: 0.15 };
  // A changed preload is part of the live joint, not the original JSON.
  for (const s of [a, b])
    setJointServo(s.world, car(s).struts![0]!.joint, 0.39, 30000, 1800, 20000);
  for (let i = 0; i < 7; i++) {
    const report = applyVehicle(a.world, car(a), drive, dt);
    expect(applyVehicle(b.world, car(b), drive, dt)).toEqual(report);
    const first = report.wheels[0]!;
    expect(first.contact!.compression).toBeCloseTo(
      getVehicleSuspensionState(a.world, car(a))[0]!.compression,
      10
    );
    const roll =
      -model.rollingResistance! *
      first.contact!.normalLoad *
      options.radius *
      Math.tanh(first.angularSpeed!);
    const t = Math.max(0, (a.world.time - 0.002) / 0.012);
    expect(first.rollingTorque).toBeCloseTo(
      roll * (t - Math.sin(2 * Math.PI * t) / (2 * Math.PI)),
      9
    );
    step(a.world, dt);
    wasm(b.world, dt);
  }
  expect(snapshotScenario(b)).toEqual(snapshotScenario(a));
  const resumed = restoreScenario(snapshotScenario(a));
  expect(getVehicleSuspensionState(resumed.world, car(resumed))).toEqual(
    getVehicleSuspensionState(a.world, car(a))
  );
  for (let i = 0; i < 16; i++) {
    expect(applyVehicle(resumed.world, car(resumed), drive, dt)).toEqual(
      applyVehicle(a.world, car(a), drive, dt)
    );
    step(a.world, dt);
    wasm(resumed.world, dt);
  }
  expect(snapshotScenario(resumed)).toEqual(snapshotScenario(a));
});

it('handles a rotating chassis, disabled carriers, missing guides and controller cleanup', () => {
  const w = createWorld({ dims: 3, gravity: [0, 0, 0] });
  const angle = 0.4;
  const c = addBody(w, {
    type: 'dynamic',
    mass: 1200,
    inertia: [800, 1500, 600],
    position: [0, 2, 0],
    angularVelocity: [1, 2, 3],
    rotation: [Math.cos(angle / 2), 0, 0, Math.sin(angle / 2)],
  });
  const v = createVehicle(w, c, options);
  const first = getVehicleSuspensionState(w, v)[0]!;
  expect(first.center).toEqual(worldPoint(w, c, [-0.8, -0.302, 1.3]));
  expect(first.velocity).toEqual(velocityAtPoint(w, c, first.center));
  setVehicleEnabled(w, v, false);
  expect([c, ...v.struts!.map((s) => s.body)].every((h) => !isBodyEnabled(w, h))).toBe(true);
  setVehicleEnabled(w, v, true);
  const h = v.struts![3]!.body;
  setBodyEnabled(w, h, false);
  const before = checksum(w),
    saved = getVehicleState(v);
  expect(() => applyVehicle(w, v, coast, dt)).toThrow(/disabled/);
  expect(checksum(w)).toBe(before);
  expect(getVehicleState(v)).toEqual(saved);
  setVehicleEnabled(w, v, true);
  detachVehicleSuspension(w, v);
  expect(bodyCount(w)).toBe(1);
  expect(() => applyVehicle(w, v, coast, dt)).toThrow(/detached/);
  const scenario = runRoad(4);
  removeJoint(scenario.world, car(scenario).struts![2]!.joint);
  expect(() => snapshotScenario(scenario)).toThrow(/detached/);
});

it('rejects invalid struts and malformed launch intervals before loading', () => {
  const w = createWorld({ dims: 3 });
  const c = addBody(w, { type: 'dynamic', mass: 1200, inertia: [800, 1500, 600] });
  const before = checksum(w);
  for (const bad of [
    { unsprungMass: 0 },
    { inertia: [1, 0, 1] },
    { initialLength: 0.5 },
    { limits: [0.1, 0.1] },
    { limits: [0.4, 0.1] },
    { tireDamping: -1 },
  ]) {
    expect(() =>
      createVehicle(w, c, { ...options, suspension: { ...suspension, ...bad } })
    ).toThrow();
  }
  for (const startup of [
    { begin: 0, end: 0 },
    { begin: -1, end: 1 },
    { begin: 1, end: 0.5 },
    { begin: 0, end: Infinity },
  ]) {
    expect(() => createVehicle(w, c, { ...options, tire: { ...model, startup } })).toThrow();
  }
  expect(() =>
    evaluateTire(model, {
      time: NaN,
      radius: 0.32,
      angularSpeed: 0,
      normalLoad: 1,
      longitudinalSpeed: 0,
      lateralSpeed: 0,
      friction: 1,
    })
  ).toThrow();
  expect(checksum(w)).toBe(before);
  const copy = structuredClone(options);
  const v = createVehicle(w, c, copy);
  expect(Object.isFrozen(v.struts)).toBe(true);
  expect(v.options.suspension!.inertia).not.toBe(copy.suspension!.inertia);
  expect(Object.isFrozen(v.options.suspension!.limits)).toBe(true);
  expect(Object.isFrozen((v.options.tire as TMeasyModel).startup)).toBe(true);
});

it('rolls the complete strut assembly back if a later carrier has unrepresentable velocity', () => {
  const w = createWorld({ dims: 3 });
  const c = addBody(w, {
    type: 'dynamic',
    mass: 1200,
    inertia: [800, 1500, 600],
    angularVelocity: [0, 1e308, 0],
    linearVelocity: [0, 0, -1.4e308],
  });
  const before = checksum(w);
  expect(() => createVehicle(w, c, options)).toThrow();
  expect(bodyCount(w)).toBe(1);
  expect(checksum(w)).toBe(before);
});
