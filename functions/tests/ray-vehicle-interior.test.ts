import { it, expect } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  createWorld,
  loadScenario,
  serializeScenario,
  snapshotScenario,
  restoreScenario,
  type Scenario,
  setRayVehicleWheel,
  addBody,
  addCollider,
  createRayVehicle,
  updateRayVehicle,
  getLinearVelocity,
  getAngularVelocity,
  getPosition,
  step,
  createWasmStepper,
  sleepBody,
  isSleeping,
  setRayVehicleState,
  getRayVehicleState,
} from '../src/index';

const rows = readFileSync(new URL('./fixtures/rapier-embedded-wheels.csv', import.meta.url), 'utf8')
  .trim()
  .split('\n')
  .slice(1);
const wheel = {
  anchor: [0.15, 0, 0.125],
  direction: [0, -1, 0],
  axle: [-1, 0, 0],
  radius: 0.3,
  restLength: 0.5,
  steering: 0.25,
  brake: 25,
};
function fixture(
  type: string,
  size: number,
  height: number,
  sleeping: number,
  engineForce: number
) {
  const w = createWorld({ dims: 3, gravity: [0, 0, 0] });
  const road = addBody(w, {
    type: 'dynamic',
    mass: 200,
    inertia: [65, 65, 65],
    rotation: [Math.cos(0.165), 0, 0, Math.sin(0.165)],
    linearVelocity: [0.4, -0.2, 1.1],
    angularVelocity: [0.3, -0.1, 0.5],
  });
  addCollider(w, road, {
    shape:
      type === 'sphere'
        ? { type: 'sphere', radius: size }
        : type === 'box'
          ? { type: 'box', halfExtents: [3, size, 4] }
          : { type: 'capsule', halfHeight: 0.3, radius: size },
    density: 1,
    contributesMass: false,
  });
  const c = addBody(w, {
    type: 'dynamic',
    mass: 100,
    inertia: [30, 30, 30],
    position: [0, height, 0],
    linearVelocity: [-0.7, -0.25, 0.1],
    angularVelocity: [0.3, -0.1, 0.2],
  });
  if (sleeping) sleepBody(w, c);
  const car = createRayVehicle(w, c, {
    controllerConvention: 'rapier',
    wheels: [{ ...wheel, engineForce }],
  });
  return { w, c, road, car };
}
for (const [name, advance] of [
  ['TypeScript', step],
  ['WASM', createWasmStepper()],
] as const)
  it(
    'compares Rapier 3D wheel origins, drive waking and moving support velocities on ' + name,
    () => {
      const errors: number[] = Array(26).fill(0);
      expect(rows).toHaveLength(108);
      for (const row of rows) {
        const [type, ...values] = row.split(',');
        const [size, height, sleep, drive, ...target] = values.map(Number);
        const { w, c, road, car } = fixture(type!, size!, height!, sleep!, drive!);
        let count = 0;
        const r = updateRayVehicle(w, car, 0.016, {
          predicate: () => {
            count++;
            return true;
          },
        })[0]!;
        expect(count).toBe(1);
        if (r.hit) expect([...r.hit.normal]).toEqual([...r.normal]);
        const actual = [
          Number(!!r.hit),
          ...r.normal,
          r.length,
          r.suspensionForce,
          r.forwardImpulse,
          r.sideImpulse,
          r.rotation,
          Number(isSleeping(w, c)),
          ...getLinearVelocity(w, c),
          ...getAngularVelocity(w, c),
          ...getLinearVelocity(w, road),
          ...getAngularVelocity(w, road),
        ];
        advance(w, 1 / 60);
        actual.push(Number(isSleeping(w, c)), ...getPosition(w, c));
        expect(actual.length).toBe(target.length);
        actual.forEach((x, i) => {
          errors[i] = Math.max(errors[i]!, Math.abs(x - target[i]!));
        });
      }
      // Contact, normal, spring travel, force, tire impulses and wheel angle.
      const tolerance = [
        0, 3e-7, 3e-7, 3e-7, 5e-7, 3e-4, 6e-5, 5e-5, 4e-8,
        // Sleep flag, linear and angular velocity. The road stays unforced.
        0, 7e-7, 7e-7, 7e-7, 1.3e-6, 1.3e-6, 1.3e-6, 3e-8, 3e-8, 3e-8, 3e-8, 3e-8, 3e-8,
        // Sleep flag and chassis position after one free step.
        0, 6e-7, 6e-7, 6e-7,
      ];
      errors.forEach((value, i) => expect(value).toBeLessThanOrEqual(tolerance[i]!));
    },
    30000
  );
it('preserves the default waking rule and copies and resets the controller convention', () => {
  const { w, c, car } = fixture('box', 0.32, 0, 1, 0);
  const saved = getRayVehicleState(car);
  const standard = createRayVehicle(w, c, { wheels: [wheel] });
  setRayVehicleState(car, getRayVehicleState(standard));
  expect(car.controllerConvention).toBeUndefined();
  expect(updateRayVehicle(w, car, 0.016)[0]!.normal[0]).toBeCloseTo(0, 8);
  expect(isSleeping(w, c)).toBe(false);
  setRayVehicleState(car, saved);
  expect(getRayVehicleState(car)).toEqual(saved);
  expect(() => createRayVehicle(w, c, { controllerConvention: 'bad' as 'rapier' })).toThrow();
});

it('restores stored impulses before waking a sleeping chassis in JSON and YAML', () => {
  const doc: Scenario = {
    version: 1,
    world: { dims: 3, gravity: [0, 0, 0] },
    assets: [
      {
        id: 'floor',
        body: { type: 'static' },
        colliders: [{ shape: { type: 'sphere', radius: 0.32 }, density: 1 }],
      },
      { id: 'car', body: { type: 'dynamic', mass: 100, inertia: [30, 30, 30] } },
    ],
    instances: [
      { id: 'floor', asset: 'floor' },
      { id: 'car', asset: 'car' },
    ],
    controllers: [
      {
        id: 'drive',
        type: 'rayVehicle',
        chassis: 'car',
        options: { controllerConvention: 'rapier', wheels: [wheel] },
      },
    ],
  };
  function vehicle(s: ReturnType<typeof loadScenario>) {
    const ctrl = s.controllers.get('drive');
    if (ctrl?.type !== 'rayVehicle') throw Error('missing controller');
    return ctrl.vehicle;
  }
  for (const format of ['json', 'yaml'] as const) {
    const a = loadScenario(serializeScenario(doc, format), format);
    const car = vehicle(a);
    sleepBody(a.world, car.chassis);
    const r = updateRayVehicle(a.world, car, 0.016)[0]!;
    expect(r.normal[0]).toBeCloseTo(-0.46875, 6);
    expect(isSleeping(a.world, car.chassis)).toBe(true);
    expect(getLinearVelocity(a.world, car.chassis)[1]).toBeGreaterThan(0);
    const b = restoreScenario(snapshotScenario(a));
    expect(snapshotScenario(b)).toEqual(snapshotScenario(a));
    for (const s of [a, b]) {
      const v = vehicle(s);
      expect(v.controllerConvention).toBe('rapier');
      setRayVehicleWheel(v, 0, { engineForce: 1 });
      updateRayVehicle(s.world, v, 0.016);
      expect(isSleeping(s.world, v.chassis)).toBe(false);
    }
    step(a.world, 1 / 60);
    createWasmStepper()(b.world, 1 / 60);
    expect(snapshotScenario(b)).toEqual(snapshotScenario(a));
  }
});
