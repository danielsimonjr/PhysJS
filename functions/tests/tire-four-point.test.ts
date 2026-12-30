import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import doc from '../../examples/vehicle-four-point.json' with { type: 'json' };
import {
  addBody,
  addCollider,
  applyVehicle,
  checksum,
  createVehicle,
  createWasmStepper,
  createWorld,
  getCollider,
  getPosition,
  getLinearVelocity,
  getVehicleState,
  loadScenario,
  restoreScenario,
  sampleTireFourPoint,
  serializeScenario,
  setBodyEnabled,
  setLinearVelocity,
  setPosition,
  setVehicleState,
  snapshotScenario,
  step,
  tmeasyNormalForce,
  type LoadedScenario,
  type TMeasyModel,
  type TireFourPointOptions,
  type VehicleOptions,
} from '../src/index';

const options = doc.controllers[0]!.options as unknown as VehicleOptions;
const coast = { gear: 0, throttle: 0, brake: 0, steering: 0 };
const dt = 0.001;
const wasm = createWasmStepper();
const probe: TireFourPointOptions = {
  center: [0, 0.3, 0],
  axle: [1, 0, 0],
  radius: 0.32,
  width: 0.2,
};
function data(suffix = '') {
  return readFileSync(
    new URL('./fixtures/chrono-four-point' + suffix + '.csv', import.meta.url),
    'utf8'
  )
    .trim()
    .split('\n')
    .slice(1)
    .map((line) => line.split(',').map(Number));
}
function road(kind: number) {
  const w = createWorld({ dims: 3, gravity: [0, 0, 0] });
  const body = addBody(w, { type: 'static' });
  const plane = (x: number, y: number, z: number) =>
    addCollider(w, body, {
      shape: { type: 'halfSpace', normal: [-y, 1, -x] },
      offset: [0, z, 0],
      density: 1,
      friction: 0.75,
    });
  if (kind === 1) plane(0.12, -0.17, 0);
  else if (kind === 2) {
    plane(0.25, 0.07, -0.003);
    plane(-0.07, 0.16, -0.002);
  } else plane(0, 0, 0);
  if (kind === 3 || kind === 4)
    addCollider(w, body, {
      shape: { type: 'box', halfExtents: [0.5, 0.0175, 0.5] },
      offset: kind === 3 ? [0, 0.0175, 0.5] : [0.522, 0.0175, 0],
      density: 1,
      friction: 0.42,
    });
  return { w, body };
}
// Native X, Y and Z correspond to PhysJS forward Z, lateral X and up Y.
function native(v: readonly number[]) {
  return [v[2]!, v[0]!, v[1]!];
}
function car(s: LoadedScenario) {
  const c = s.controllers.get('controller');
  if (c?.type !== 'wheeled') throw Error('missing car');
  return c.vehicle;
}

it('matches native four-point projections, sequential normal updates and final material at 180 prescribed poses', () => {
  const worlds = [0, 1, 2, 3, 4].map((k) => road(k));
  const rows = data();
  expect(rows).toHaveLength(180);
  const counts = [0, 0, 0, 0, 0];
  for (const r of rows) {
    const kind = r[0]!,
      yaw = r[1]!,
      camber = r[2]!;
    const { w } = worlds[kind]!;
    const axle = [
      Math.cos(yaw) * Math.cos(camber),
      Math.sin(camber),
      -Math.sin(yaw) * Math.cos(camber),
    ];
    const patch = sampleTireFourPoint(w, { ...probe, center: [0, r[4]!, r[3]!], axle });
    const count = patch?.samples.length ?? 0;
    counts[count]!++;
    expect(count).toBe(r[5]!);
    if (!patch) continue;
    const mu = Math.fround(getCollider(w, patch.hit.collider)!.friction);
    const values = [
      patch.depth,
      mu,
      patch.camber,
      ...native(patch.hit.point),
      ...native(patch.forward),
      ...native(patch.hit.normal),
    ];
    values.forEach((value, k) => expect(value).toBeCloseTo(r[k + 6]!, 12));
    expect(patch.depth).toBeCloseTo(patch.samples.reduce((s, b) => s + b.depth, 0) / count, 13);
  }
  expect(counts).toEqual([53, 0, 6, 37, 84]);
}, 60000);

it('loads a steered unsprung spindle at the final four-point frame on a crease and two raised surfaces', () => {
  const rows = data().filter((r) => r[0]! >= 2 && r[1] !== 0 && r[2] === 0.11 && r[4] === 0.294);
  expect(rows).toHaveLength(6);
  for (const r of rows) {
    const yaw = r[1]!,
      gamma = r[2]!,
      { w } = road(r[0]!);
    const chassis = addBody(w, {
      type: 'dynamic',
      mass: 1200,
      inertia: [800, 1500, 600],
      position: [-0.8, r[4]! + 0.4, r[3]! - 1.3],
      linearVelocity: [0.55, -0.2, 8],
    });
    const v = createVehicle(w, chassis, {
      ...options,
      camber: [gamma, gamma, gamma, gamma],
      stiffness: 30000,
      suspension: { unsprungMass: 40, inertia: [2, 1.5, 1.2], initialLength: 0.4 },
    });
    setVehicleState(v, { ...getVehicleState(v), wheelSpeeds: [26, 26, 26, 26] });
    // Invert the Ackermann formula for the front-right steering command.
    const k = Math.tan(yaw) / (2.6 + 0.8 * Math.tan(yaw));
    const wheel = applyVehicle(w, v, { ...coast, steering: Math.atan(k * 2.6) / 0.5 }, dt)
      .wheels[1]!;
    expect(wheel.steering).toBeCloseTo(yaw, 13);
    const patch = wheel.fourPoint!,
      tire = wheel.tire!;
    expect(wheel.envelope).toBeUndefined();
    const m = patch.forward.map(
      (v, i) =>
        v * tire.overturningMoment! +
        patch.lateral[i]! * wheel.rollingTorque! +
        patch.hit.normal[i]! * tire.aligningMoment
    );
    const result = [
      ...native(wheel.contact!.force),
      ...native(m),
      (1.2 * (wheel.angularSpeed! - 26)) / dt,
    ];
    result.forEach((value, k) => expect(value).toBeCloseTo(r[k + 18]!, 7));
  }
}, 30000);

it('restarts the driven cleat crossing in YAML and matches the native load transition with both steppers', () => {
  const frames = data('-drive');
  expect(frames).toHaveLength(74);
  const start = frames.find((r) => r[0] === 1 && r[1] === 60)!;
  const init = loadScenario(JSON.stringify(doc), 'json');
  const scene = loadScenario(serializeScenario(init.scenario, 'yaml'), 'yaml');
  const v = car(scene);
  setPosition(scene.world, v.chassis, [start[3]!, start[4]! + 0.4, start[2]!]);
  setLinearVelocity(scene.world, v.chassis, [start[6]!, start[7]!, start[5]!]);
  setVehicleState(v, { ...getVehicleState(v), wheelSpeeds: Array(4).fill(start[8]) });
  function tick(s: LoadedScenario, advance: typeof step) {
    const a = applyVehicle(s.world, car(s), coast, dt).wheels[1]!;
    advance(s.world, dt);
    return a;
  }
  for (let i = 61; i <= 65; i++) tick(scene, step);
  const copy = restoreScenario(snapshotScenario(scene));
  for (let i = 66; i <= 70; i++) {
    const a = tick(scene, step);
    expect(tick(copy, wasm)).toEqual(a);
    if (i === 70) {
      const r = frames.find((r) => r[0] === 1 && r[1] === 70)!;
      expect(a.fourPoint!.samples).toHaveLength(4);
      expect(a.fourPoint!.depth).toBeCloseTo(r[10]!, 6);
      expect(a.contact!.normalLoad).toBeCloseTo(r[24]!, 1);
      expect(a.angularSpeed).toBeCloseTo(r[8]!, 4);
      expect(getPosition(scene.world, v.chassis)[1]! - 0.4).toBeCloseTo(r[4]!, 6);
    }
  }
  expect(getVehicleState(car(copy))).toEqual(getVehicleState(v));
  expect(checksum(copy.world)).toEqual(checksum(scene.world));
}, 30000);

it('applies one force on the final moving support and balances the common massless strut', () => {
  const w = createWorld({ dims: 3, gravity: [0, 0, 0] });
  const supports = [-1, 0, 1].map((side) => {
    const body = addBody(w, {
      type: 'dynamic',
      mass: 500,
      inertia: [20, 20, 20],
      position: [side * 0.06, -0.1, 0],
    });
    addCollider(w, body, {
      density: 1,
      contributesMass: false,
      shape: { type: 'box', halfExtents: [0.025, 0.1, 0.45] },
      friction: side ? 0 : 0.75,
      surfaceVelocity: [0, 0, 0.15],
    });
    return body;
  });
  const body = addBody(w, {
    type: 'dynamic',
    mass: 1200,
    inertia: [800, 1500, 600],
    position: [-0.8, 0.63, -1.3],
  });
  const v = createVehicle(w, body, {
    ...options,
    stiffness: 30000,
    tireIntegration: 'implicit',
    camber: [0, 0, 0, 0],
  });
  const a = applyVehicle(w, v, coast, dt).wheels[1]!;
  const patch = a.fourPoint!,
    load = a.contact!;
  expect(patch.samples.map((p) => p.hit.body)).toEqual([
    supports[1]!,
    supports[1]!,
    supports[2]!,
    supports[0]!,
  ]);
  expect(patch.hit.body).toBe(supports[1]!);
  expect(load.normalLoad).toBeCloseTo(
    tmeasyNormalForce(options.tire as TMeasyModel, 0.32, patch.depth),
    8
  );
  expect(load.normalLoad).toBeCloseTo(30000 * load.compression, 8);
  expect(load.force[2]).toBeGreaterThan(0);
  step(w, dt);
  for (const support of supports) {
    const velocity = getLinearVelocity(w, support);
    for (const k of [1, 2])
      expect((-500 * velocity[k]!) / dt).toBeCloseTo(
        support === supports[1] ? load.force[k]! : 0,
        8
      );
  }
}, 30000);

it('releases unsupported or tangent probes, rejects malformed dimensions and ignores sensors', () => {
  const { w, body } = road(0);
  const sensor = addBody(w, { type: 'static' });
  addCollider(w, sensor, {
    density: 1,
    sensor: true,
    shape: { type: 'box', halfExtents: [0.5, 0.2, 0.5] },
  });
  const before = checksum(w);
  const chord = Math.sqrt(0.32 ** 2 - 0.032 ** 2);
  const patch = sampleTireFourPoint(w, { ...probe, center: [0, 0.317, 0] })!;
  expect(patch.samples.map((s) => s.probe)).toEqual(['forward', 'backward']);
  expect(patch.depth).toBeCloseTo(chord - 0.317, 12);
  expect(sampleTireFourPoint(w, { ...probe, center: [0, chord, 0] })).toBeUndefined();
  expect(sampleTireFourPoint(w, { ...probe, center: [0, -0.1, 0] })).toBeUndefined();
  expect(sampleTireFourPoint(w, probe, { excludeBody: body })).toBeUndefined();
  expect(checksum(w)).toBe(before);
  setBodyEnabled(w, body, false);
  expect(sampleTireFourPoint(w, probe)).toBeUndefined();
  expect(() => sampleTireFourPoint(w, { ...probe, width: 0 })).toThrow();
  expect(() => sampleTireFourPoint(w, { ...probe, axle: [0, 1, 0] })).toThrow();
  const chassis = addBody(w, { type: 'dynamic', mass: 1200, inertia: [800, 1500, 600] });
  expect(() => createVehicle(w, chassis, { ...options, treadStrips: 2 })).toThrow();
  const { width: _, ...noWidth } = options.tire as TMeasyModel;
  expect(() => createVehicle(w, chassis, { ...options, tire: noWidth })).toThrow();
});

it('skips missing intermediate supports and requires the final projection to reach a surface', () => {
  const w = createWorld({ dims: 3 });
  function pad(x: number, z: number) {
    const body = addBody(w, { type: 'static', position: [x, -0.01, z] });
    addCollider(w, body, { density: 1, shape: { type: 'box', halfExtents: [0.005, 0.01, 0.005] } });
    return body;
  }
  pad(0, 0);
  const front = pad(0, 0.032);
  const patch = sampleTireFourPoint(w, probe)!;
  expect(patch.samples.map((p) => p.probe)).toEqual(['forward']);
  expect(patch.hit.body).toBe(front);
  // Accepting the lateral projection moves the combined patch into the void.
  pad(0.06, 0);
  expect(sampleTireFourPoint(w, probe)).toBeUndefined();
});

it('brackets massless tyre compression above the initial surface even when the unloaded centre starts below ground', () => {
  const { w } = road(0);
  const chassis = addBody(w, {
    type: 'dynamic',
    mass: 1200,
    inertia: [800, 1500, 600],
    position: [0, 0.08, 0],
  });
  const v = createVehicle(w, chassis, { ...options, stiffness: 3e5, camber: [0, 0, 0, 0] });
  const wheel = applyVehicle(w, v, coast, dt).wheels[1]!;
  expect(wheel.fourPoint!.center[1]).toBeGreaterThan(0);
  expect(wheel.contact!.compression).toBeLessThan(0.4);
  expect(wheel.contact!.normalLoad).toBeCloseTo(3e5 * wheel.contact!.compression, 7);
});
