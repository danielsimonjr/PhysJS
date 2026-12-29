import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  checksum,
  createScenario,
  getMass,
  getPosition,
  loadScenario,
  serializeScenario,
  step,
  type Scenario,
} from '../src/index';

const example = (file: string) =>
  readFileSync(new URL('../../examples/' + file, import.meta.url), 'utf8');

describe('scenario documents', () => {
  it('reuses named assets, derives mass, simulates and preserves initial conditions', () => {
    const text = example('drop.yaml');
    const { world, bodies, scenario } = loadScenario(text, 'yaml');
    const left = bodies.get('left')!;
    const right = bodies.get('right')!;
    expect(getMass(world, left)).toBeCloseTo((1000 * 4 * Math.PI * 0.25 ** 3) / 3, 10);
    expect(getPosition(world, right)).toEqual([1, 4, 0]);
    const initial = checksum(world);
    step(world, 0.01);
    expect(getPosition(world, left)[1]!).toBeLessThan(2);
    expect(checksum(loadScenario(serializeScenario(scenario)).world)).toBe(initial);
  });
  it('resolves planar spring endpoints and round trips through YAML', () => {
    const a = loadScenario(example('spring.json'));
    const b = loadScenario(serializeScenario(a.scenario, 'yaml'), 'yaml');
    expect(b.joints.get('link')).toBeDefined();
    expect(b.scenario).toEqual(a.scenario);
    step(a.world, 0.01);
    step(b.world, 0.01);
    expect(checksum(a.world)).toBe(checksum(b.world));
  });
  const minimal: Scenario = {
    version: 1,
    world: { dims: 2 },
    assets: [{ id: 'mass', body: { type: 'dynamic', mass: 1 } }],
    instances: [{ id: '__proto__', asset: 'mass' }],
  };
  it('copies typed inputs and treats names as data', () => {
    const gravity = new Float64Array([0, -1]);
    const result = createScenario({ ...minimal, world: { dims: 2, gravity } });
    gravity.fill(0);
    expect(result.scenario.world.gravity).toEqual([0, -1]);
    expect(result.bodies.get('__proto__')).toBeDefined();
  });
  it('rejects malformed, ambiguous and unresolved data', () => {
    for (const patch of [
      { version: 2 },
      { units: 'cm' },
      { world: { dims: 2, initialBodyCapacity: 200 } },
      { assets: [...minimal.assets, ...minimal.assets] },
      { instances: [...minimal.instances, ...minimal.instances] },
      { instances: [{ id: 'a', asset: 'missing' }] },
      { instances: [{ id: 'a', asset: 'mass', mass: 2 }] },
      {
        joints: [{ id: 'j', type: 'fixed', bodyA: '__proto__', bodyB: 'missing', anchorA: [0, 0] }],
      },
      { assets: [...minimal.assets, { id: 'unused', body: { type: 'dynamic', mass: -1 } }] },
      { assets: [{ id: 'mass', body: { type: 'dynamic' } }] },
      { joints: null },
    ])
      expect(() => loadScenario(JSON.stringify({ ...minimal, ...patch }))).toThrow();
    expect(() =>
      serializeScenario({ ...minimal, world: { dims: 2, gravity: [Infinity, 0] } })
    ).toThrow(/finite/);
    expect(() => loadScenario('version: 1\nversion: 2', 'yaml')).toThrow(/unique/);
    expect(() =>
      loadScenario('version: 1\nassets: &a []\ninstances: *a\nworld: {dims: 2}', 'yaml')
    ).toThrow(/alias/i);
  });
});
