import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  exportFmi3ModelExchange,
  exportFmi3Scenario,
  startFmi3ModelExchange,
  loadScenario,
  serializeScenario,
  type Scenario,
} from '../src/index';

const measurements = readFileSync(
  new URL('./fixtures/chrono-exchange.csv', import.meta.url),
  'utf8'
)
  .trim()
  .split('\n')
  .map((row) => row.split(',').map(Number));
function scene(dims: 2 | 3): Scenario {
  return {
    version: 1,
    world: { dims, gravity: [0.2, -9.8, 0.5].slice(0, dims), integrator: 'gyroscopic-euler' },
    assets: [
      { id: 'rotor', body: { type: 'dynamic', mass: 2, inertia: dims === 2 ? [4] : [2, 3, 4] } },
    ],
    instances: [{ id: 'wheel', asset: 'rotor' }],
  };
}
const options = (dims: 2 | 3) => ({
  modelIdentifier: 'Turn' + dims,
  ports: [{ name: 'rim', body: 'wheel', loads: true, position: [0.5, -0.25, 0.75].slice(0, dims) }],
});
for (const dims of [2, 3] as const) {
  const flat = dims === 2;
  const n = flat ? 6 : 13;
  const config = options(dims);
  it('exports ' + dims + 'D smooth equations and marker derivatives at 96 Chrono states', () => {
    const format = flat ? 'json' : 'yaml';
    const s = loadScenario(serializeScenario(scene(dims), format), format).scenario;
    const {
      description: d,
      modelDescriptionXml: xml,
      instantiate,
    } = exportFmi3ModelExchange(s, config);
    expect(xml).toContain('<ModelExchange ');
    expect(xml).not.toContain('<CoSimulation ');
    expect(xml.match(/<ContinuousStateDerivative /g)).toHaveLength(n);
    expect(xml.match(/<InitialUnknown /g)).toHaveLength(n + 14);
    expect(d.continuousStateCount).toBe(n);
    const refs = (kind: string) =>
      Uint32Array.from(d.variables.filter((v) => v.causality === kind).map((v) => v.reference));
    const input = refs('input'),
      output = refs('output');
    const rates = Uint32Array.from(d.variables.slice(-n).map((v) => v.reference));
    const u = instantiate();
    u.enterInitializationMode(undefined, 0, undefined);
    u.exitInitializationMode();
    expect(u.updateDiscreteStates().newDiscreteStatesNeeded).toBe(false);
    u.enterContinuousTimeMode();
    const rows = measurements.filter((r) => r[0] === dims);
    expect(rows.length).toBe(96);
    for (const r of rows) {
      const x = flat ? [r[2]!, r[3]!, r[1]!, r[9]!, r[10]!, r[14]!] : r.slice(2, 15);
      const f = flat ? [r[15]!, r[16]!, r[20]!] : r.slice(15, 21);
      const expected = flat
        ? [r[9]!, r[10]!, r[14]!, r[21]!, r[22]!, r[26]!]
        : [...r.slice(9, 12), ...r.slice(37, 41), ...r.slice(21, 27)];
      u.setTime(r[1]!);
      u.setContinuousStates(Float64Array.from(x));
      u.setFloat64(input, Float64Array.from(f));
      const dx = u.getContinuousStateDerivatives();
      expect(dx).toEqual(u.getFloat64(rates));
      for (const [i, a] of dx.entries()) expect(Math.abs(a - expected[i]!)).toBeLessThan(1e-9);
      for (const [i, a] of u.getFloat64(output).entries())
        expect(Math.abs(a - r[27 + i]!)).toBeLessThan(2e-14);
      expect(Array.from(u.getContinuousStates())).toEqual(x);
    }
  });
  it('integrates and rolls back a ' + dims + 'D exported model through the PhysJS host', () => {
    const model = exportFmi3ModelExchange(scene(dims), config);
    const instance = model.instantiate();
    const session = startFmi3ModelExchange(model.description, instance, { maxStep: 0.005 });
    session.advance(0.05);
    expect(session.real('rim.pos.y')).toBeCloseTo(-0.25 - 0.5 * 9.8 * 0.05 ** 2, 13);
    const snapshot = session.snapshot();
    const drive = { 'rim.force.x': 3, 'rim.torque.z': 5 };
    session.advance(0.025, drive);
    expect(session.real('rim.rot.e3')).toBeGreaterThan(0);
    const end = instance.getFmuState!();
    session.restore(snapshot);
    session.advance(0.025, drive);
    expect(instance.getFmuState!()).toEqual(end);
    session.terminate();
    expect(() => instance.getContinuousStates()).toThrow();
    instance.reset();
    const restored = startFmi3ModelExchange(model.description, instance, { maxStep: 0.01 });
    expect(restored.real('rim.pos.x')).toBe(0.5);
    expect(restored.real('rim.force.x')).toBe(0);
  });
}
it('isolates inputs, rejects incompatible checkpoints and validates state widths and rotations before changing a trial', () => {
  const s = scene(3);
  const m = exportFmi3ModelExchange(s, options(3));
  const u = m.instantiate();
  expect(() => u.enterContinuousTimeMode()).toThrow();
  u.enterInitializationMode(undefined, 0, undefined);
  u.exitInitializationMode();
  u.enterContinuousTimeMode();
  const x = u.getContinuousStates();
  const a = u.getFmuState!();
  expect(() => u.setFloat64(Uint32Array.of(15, 1), Float64Array.of(3, 2))).toThrow();
  expect(() => u.setContinuousStates(new Float64Array(12))).toThrow();
  expect(() => u.setContinuousStates(new Float64Array(13))).toThrow();
  expect(() => u.getContinuousStateDerivatives(14)).toThrow();
  expect(() => u.getEventIndicators(1)).toThrow();
  expect(() => u.setTime(NaN)).toThrow();
  expect(() =>
    u.setFmuState!(exportFmi3Scenario(s, options(3)).instantiate().getFmuState!())
  ).toThrow();
  const damaged = a.slice();
  damaged.fill(255, damaged.length - 8);
  expect(() => u.setFmuState!(damaged)).toThrow();
  expect(u.getFmuState!()).toEqual(a);
  x[3] = 0.99;
  u.setContinuousStates(x);
  x[3] = 0.7;
  expect(u.getContinuousStates()[3]).toBe(0.99);
  expect(u.getFloat64(Uint32Array.of(4))[0]).toBeCloseTo(1, 14);
  const other = m.instantiate();
  other.setFmuState!(a);
  expect(other.getContinuousStates()[3]).toBe(1);
});
it('includes damping, persistent loads, separate bodies and authored marker loads', () => {
  const s: Scenario = {
    version: 1,
    world: { dims: 2, gravity: [0, -2] },
    assets: [
      {
        id: 'd',
        body: {
          type: 'dynamic',
          mass: 2,
          inertia: [4],
          linearDamping: 0.2,
          angularDamping: 0.5,
          gravityScale: 2,
        },
        persistentLoad: { force: [2, 4], torque: [4] },
      },
      { id: 'k', body: { type: 'kinematic-velocity', linearVelocity: [2, 0] } },
    ],
    instances: [
      { id: 'wheel', asset: 'd', linearVelocity: [1, 2], angularVelocity: [2] },
      { id: 'driven', asset: 'k' },
    ],
  };
  const u = exportFmi3ModelExchange(s, options(2)).instantiate();
  u.enterInitializationMode(undefined, 0, undefined);
  u.exitInitializationMode();
  u.enterContinuousTimeMode();
  u.setFloat64(Uint32Array.of(16), Float64Array.of(4));
  expect(Array.from(u.getContinuousStateDerivatives())).toEqual([
    1, 2, 2, 0.8, -0.4, 0.5, 2, 0, 0, 0, 0, 0,
  ]);
});
it('refuses unsupported contact models, breakable joints and inconsistent initial distance constraints in model exchange', () => {
  const s = scene(2);
  const asset = s.assets[0]!;
  expect(() =>
    exportFmi3ModelExchange(
      { ...s, world: { ...s.world, solver: { contactForceModel: 'hertz' } } },
      options(2)
    )
  ).toThrow('SMC');
  expect(() =>
    exportFmi3ModelExchange(
      {
        ...s,
        assets: [{ ...asset, body: { type: 'kinematic-position' } }],
      },
      { modelIdentifier: 'Kin2', ports: [{ name: 'rim', body: 'wheel' }] }
    )
  ).toThrow('dynamic or velocity-driven');
  expect(() =>
    exportFmi3ModelExchange(
      {
        ...s,
        assets: [asset, { id: 'anchor', body: { type: 'static' } }],
        instances: [...s.instances, { id: 'post', asset: 'anchor', position: [1, 0] }],
        joints: [
          {
            id: 'rod',
            type: 'distance',
            bodyA: 'post',
            bodyB: 'wheel',
            anchorA: [1, 0],
            anchorB: [0, 0],
            restLength: 2,
          },
        ],
      },
      options(2)
    )
  ).toThrow('restLength');
});
