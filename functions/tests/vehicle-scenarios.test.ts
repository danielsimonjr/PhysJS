import { readFileSync } from 'node:fs';
import { expect, it } from 'bun:test';
import {
  applyTrackedVehicle,
  applyVehicle,
  checksum,
  createScenario,
  getLinearVelocity,
  loadScenario,
  serializeScenario,
  step,
  type LoadedScenario,
  type ScenarioController,
} from '../src/index';
import tracks from '../../examples/tracks.json' with { type: 'json' };

const source = (name: string) =>
  readFileSync(new URL('../../examples/' + name, import.meta.url), 'utf8');
const example = () => loadScenario(source('mixed-vehicles.yaml'), 'yaml');
const dt = 1 / 120;
function tick({ world, controllers }: LoadedScenario) {
  for (const c of controllers.values()) {
    const command = { throttle: 0.4, steering: 0 };
    if (c.type === 'wheeled') applyVehicle(world, c.vehicle, { ...command, gear: 1, brake: 0 }, dt);
    else applyTrackedVehicle(world, c.vehicle, command, dt, c.soil);
  }
  step(world, dt);
}

it('runs both named controllers with their bound chassis and one deformable terrain batch', () => {
  const scene = example();
  const { world, bodies, controllers } = scene;
  expect([...controllers.keys()]).toEqual(['road', 'field']);
  const car = controllers.get('road'),
    tractor = controllers.get('field');
  if (car?.type !== 'wheeled' || tractor?.type !== 'tracked')
    throw Error('expected both vehicle types');
  expect(car.vehicle.chassis).toBe(bodies.get('road-car')!);
  expect(tractor.vehicle.chassis).toBe(bodies.get('field-tractor')!);
  expect(tractor.soil?.time).toBe(0);
  for (let i = 0; i < 3; i++) tick(scene);
  expect(tractor.soil?.time).toBeCloseTo(3 * dt, 12);
  expect(tractor.soil?.active.size).toBeGreaterThan(0);
  expect(tractor.vehicle.left.distance).toBeGreaterThan(0);
  expect(car.vehicle.state!.wheelAngles[0]).toBeGreaterThan(0);
  for (const c of controllers.values())
    expect(getLinearVelocity(world, c.vehicle.chassis)[2]).toBeGreaterThan(0);
});

it('round trips original controller definitions through both formats independently of runtime state', () => {
  const scene = example();
  const initial = checksum(scene.world);
  const json = serializeScenario(scene.scenario);
  tick(scene);
  expect(serializeScenario(scene.scenario)).toBe(json);
  for (const format of ['json', 'yaml'] as const) {
    const replay = loadScenario(serializeScenario(scene.scenario, format), format);
    expect(replay.scenario).toEqual(scene.scenario);
    expect(checksum(replay.world)).toBe(initial);
    const field = replay.controllers.get('field')!;
    if (field.type !== 'tracked') throw Error('expected tracked vehicle');
    expect(field.vehicle.left.distance).toBe(0);
    expect(field.soil!.time).toBe(0);
    tick(replay);
    expect(checksum(replay.world)).toBe(checksum(scene.world));
  }
});

it('creates rigid-only track controllers from typed options with independent body overrides', () => {
  const controller: ScenarioController = {
    type: 'tracked',
    id: '__proto__',
    chassis: 'tractor-b',
    options: tracks,
  };
  const scene = createScenario({
    version: 1,
    world: { dims: 3 },
    assets: [{ id: 'tractor', body: { type: 'dynamic', mass: 1000, inertia: [500, 500, 500] } }],
    instances: [
      { id: 'tractor-a', asset: 'tractor' },
      { id: 'tractor-b', asset: 'tractor', linearVelocity: [0, 0, 3] },
    ],
    controllers: [controller],
  });
  const loaded = scene.controllers.get('__proto__')!;
  if (loaded.type !== 'tracked') throw Error('expected tracked vehicle');
  expect(loaded.soil).toBeUndefined();
  expect(loaded.vehicle.chassis).toBe(scene.bodies.get('tractor-b')!);
  expect(loaded.vehicle.left.angularVelocity).toBeCloseTo(3 / tracks.radius, 10);
  expect(scene.scenario.controllers![0]).not.toBe(controller);
});

it('rejects duplicate names, bad chassis references, wrong controller options and malformed soil', () => {
  const { scenario } = example();
  const car = scenario.controllers![0]!,
    tractor = scenario.controllers![1]!;
  for (const controllers of [
    {},
    [car, car],
    [{ ...car, id: ' ' }],
    [{ ...car, chassis: 'car' }],
    [{ ...tractor, chassis: 'lane' }],
    [{ ...car, soil: {} }],
    [{ ...car, type: 'tank' }],
    [{ ...car, options: tracks }],
    [{ ...tractor, soil: { cellSize: -1 } }],
    [{ ...tractor, unknown: true }],
  ])
    expect(() => loadScenario(JSON.stringify({ ...scenario, controllers }))).toThrow();
});

it('keeps the original body-only and joint documents free of added controller data', () => {
  for (const [name, format] of [
    ['drop.yaml', 'yaml'],
    ['spring.json', 'json'],
  ] as const) {
    const scene = loadScenario(source(name), format);
    expect(scene.controllers.size).toBe(0);
    for (const encoding of ['json', 'yaml'] as const) {
      const serialized = serializeScenario(scene.scenario, encoding);
      expect(serialized).not.toContain('controllers');
      expect(loadScenario(serialized, encoding).scenario).toEqual(scene.scenario);
    }
  }
});
