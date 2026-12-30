import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  exportFmi3Scenario,
  readChronoFmiMovingFrame,
  loadScenario,
  startFmi3,
  step,
  createWasmStepper,
  createWorld,
  stepFmiWorld,
  type Scenario,
} from '../src/index';

function scene(dims: 2 | 3): Scenario {
  return {
    version: 1,
    world: { dims, gravity: new Array(dims).fill(0) },
    assets: [
      { id: 'load', body: { type: 'dynamic', mass: 2, inertia: dims === 2 ? [3] : [3, 3, 3] } },
    ],
    instances: [{ id: 'wheel', asset: 'load' }],
  };
}
const port = { name: 'hub', body: 'wheel', loads: true };
const options = { modelIdentifier: 'TestModel', ports: [port] };
const wasm = createWasmStepper();
for (const [backend, advance] of [
  ['TS', step],
  ['WASM', wasm],
] as const) {
  for (const dims of [2, 3] as const)
    it(
      'exports offset moving frames and cumulative moment at a ' + dims + 'D body on ' + backend,
      () => {
        const position = Float64Array.from(dims === 2 ? [2, 0] : [2, 0, 0]);
        const model = exportFmi3Scenario(scene(dims), {
          ...options,
          ports: [port, { ...port, name: 'rim', position }],
        });
        position[0] = 4;
        const { description, modelDescriptionXml: xml } = model;
        expect(xml).toContain('instantiationToken="' + description.instantiationToken + '"');
        expect(xml.match(/<Output /g)).toHaveLength(28);
        expect(xml.match(/<InitialUnknown /g)).toHaveLength(28);
        expect(description.variables.length).toBe(29 + 2 * (dims === 2 ? 3 : 6));
        const unit = model.instantiate(advance);
        const a = startFmi3(description, unit, { startTime: 4 });
        const b = startFmi3(description, model.instantiate(advance));
        expect(a.real('rim.pos.x')).toBe(2);
        a.advance(0.1, { 'rim.force.y': 6, 'hub.torque.z': -3 });
        const hub = readChronoFmiMovingFrame(a, 'hub');
        expect(hub.linearVelocity[1]).toBeCloseTo(0.3, 12);
        expect(hub.angularVelocity[2]).toBeCloseTo(0.3, 12);
        expect(a.real('time')).toBeCloseTo(4.1, 14);
        expect(b.real('hub.pos_dt.y')).toBe(0);
        const s = a.snapshot();
        a.advance(0.05);
        expect(a.real('hub.pos_dt.y')).toBeCloseTo(0.45, 12);
        const final = unit.getFmuState!();
        a.restore(s);
        a.advance(0.05);
        expect(unit.getFmuState!()).toEqual(final);
        a.terminate();
        expect(() => unit.getFloat64(Uint32Array.of(0))).toThrow('terminated');
        unit.reset();
        const c = startFmi3(description, unit);
        expect(c.real('time')).toBe(0);
        expect(c.real('rim.force.y')).toBe(0);
      }
    );
  it('replays a YAML kinematic target at its authored offset on ' + backend, () => {
    const src = readFileSync(
      new URL('../../examples/kinematic-platform.yaml', import.meta.url),
      'utf8'
    );
    const { scenario } = loadScenario(src, 'yaml');
    const model = exportFmi3Scenario(scenario, {
      ...options,
      ports: [{ name: 'arm', body: 'swinging', position: [1, 0] }],
    });
    const session = startFmi3(model.description, model.instantiate(advance));
    const saved = session.snapshot();
    for (let i = 0; i < 2; i++) {
      session.restore(saved);
      expect(session.real('arm.pos.x')).toBe(1);
      session.advance(0.1);
      expect(session.real('arm.pos.y')).toBeCloseTo(1, 12);
      expect(session.real('arm.pos.x')).toBeCloseTo(2, 12);
    }
  });
}
it('handles a failed coupled step and restores both the held force and time', () => {
  const model = exportFmi3Scenario(scene(2), options);
  const session = startFmi3(model.description, model.instantiate());
  const w = createWorld({ dims: 2 });
  const spec = { session, inputs: { 'hub.force.x': 5 }, bodies: [] };
  expect(() =>
    stepFmiWorld(w, 0.1, [spec], () => {
      throw Error('abort');
    })
  ).toThrow('abort');
  expect(session.real('hub.force.x')).toBe(0);
  expect(session.real('time')).toBe(0);
  stepFmiWorld(w, 0.1, [spec]);
  expect(session.real('hub.pos_dt.x')).toBeCloseTo(0.25, 12);
});
it('rejects invalid exports before emitting markup', () => {
  for (const name of ['time', '1_bad', 'a"', 'a.b', '<Input>', '']) {
    expect(() =>
      exportFmi3Scenario(scene(2), { ...options, ports: [{ ...port, name }] })
    ).toThrow();
  }
  for (const ports of [
    [],
    [port, port],
    [{ ...port, body: 'missing' }],
    [{ ...port, position: [1, 2, 3] }],
  ])
    expect(() => exportFmi3Scenario(scene(2), { ...options, ports })).toThrow();
  expect(() => exportFmi3Scenario(scene(2), { ...options, modelIdentifier: '../id' })).toThrow();
  const fixed: Scenario = { ...scene(2), assets: [{ id: 'load', body: { type: 'static' } }] };
  expect(() => exportFmi3Scenario(fixed, options)).toThrow('dynamic');
});
it('checks order, value references and step failures without partial writes', () => {
  const model = exportFmi3Scenario(scene(2), options);
  const instance = model.instantiate((trial, h) => {
    step(trial, h);
    throw Error('solver failed');
  });
  expect(() => instance.doStep(0, 0.1, false)).toThrow('step mode');
  expect(() => instance.enterInitializationMode(-1, 0, 1)).toThrow('initialization');
  startFmi3(model.description, instance);
  const input = model.description.variables.find((v) => v.causality === 'input')!.reference;
  const saved = instance.getFmuState!();
  expect(() => instance.setFloat64(Uint32Array.of(input, 0), Float64Array.of(3, 1))).toThrow(
    'assignment'
  );
  expect(() => instance.setFloat64(Uint32Array.of(input), Float64Array.of(NaN))).toThrow(
    'non-finite'
  );
  expect(() => instance.getFloat64(Uint32Array.of(100))).toThrow('read');
  expect(() => instance.doStep(1, 0.1, false)).toThrow('point');
  expect(() => instance.doStep(0, 0.1, false)).toThrow('solver failed');
  expect(instance.getFmuState!()).toEqual(saved);
});
it('transfers saved state by value between the two backends and refuses different port layouts', () => {
  const model = exportFmi3Scenario(scene(3), options);
  const a = model.instantiate();
  const source = startFmi3(model.description, a);
  source.advance(0.125, { 'hub.torque.z': 3 });
  const state = a.getFmuState!();
  const b = model.instantiate(wasm);
  startFmi3(model.description, b);
  const view = new Uint8Array(state.length + 8);
  view.set(state, 3);
  b.setFmuState!(view.subarray(3, 3 + state.length));
  expect(b.getFmuState!()).toEqual(state);
  expect(() => b.setFmuState!(state.subarray(0, -1))).toThrow();
  const otherModel = exportFmi3Scenario(scene(3), {
    ...options,
    ports: [{ ...port, name: 'tip' }],
  });
  const other = otherModel.instantiate();
  startFmi3(otherModel.description, other);
  expect(() => other.setFmuState!(state)).toThrow('incompatible');
  expect(b.getFmuState!()).toEqual(state);
});

const reference = readFileSync(new URL('./fixtures/chrono-fmi-rigid.csv', import.meta.url), 'utf8')
  .trim()
  .split('\n')
  .map((row) => row.split(',').map(Number));
for (const [label, advance] of [
  ['TypeScript', step],
  ['WASM', wasm],
] as const)
  for (const dims of [2, 3] as const)
    it(
      'reproduces native Chrono movement through ' + dims + 'D force and torque ports on ' + label,
      () => {
        const position = [0.5, -0.25, 0.75].slice(0, dims);
        const model = exportFmi3Scenario(scene(dims), {
          ...options,
          ports: [{ ...port, position }],
        });
        const session = startFmi3(model.description, model.instantiate(advance));
        const outputs = model.description.variables.filter((v) => v.causality === 'output');
        const samples = reference.filter((r) => r[0] === dims);
        expect(samples).toHaveLength(64);
        let worst = 0;
        for (const row of samples) {
          const loads = { 'hub.force.x': row[2]!, 'hub.force.y': row[3]!, 'hub.torque.z': row[7]! };
          session.advance(
            row[1]!,
            dims === 2
              ? loads
              : {
                  ...loads,
                  'hub.force.z': row[4]!,
                  'hub.torque.x': row[5]!,
                  'hub.torque.y': row[6]!,
                }
          );
          for (const [i, v] of outputs.entries())
            worst = Math.max(worst, Math.abs(session.real(v.name) - row[i + 8]!));
        }
        expect(worst).toBeLessThan(1e-9);
      }
    );

it('serializes initialization mode and the held inputs and describes SI units', () => {
  const model = exportFmi3Scenario(scene(3), options);
  const unit = model.instantiate();
  expect(model.modelDescriptionXml).toContain('<Unit name="N.m">');
  const vr = model.description.variables.find((v) => v.name === 'hub.torque.y')!;
  expect(vr.unit).toBe('N.m');
  const refs = Uint32Array.of(0, vr.reference);
  const before = unit.getFmuState!();
  expect(unit.getFloat64(refs)).toEqual(Float64Array.of(0, 0));
  unit.enterInitializationMode(undefined, 2, 3);
  expect(unit.getFloat64(refs)).toEqual(Float64Array.of(2, 0));
  unit.setFloat64(Uint32Array.of(vr.reference), Float64Array.of(-7));
  const during = unit.getFmuState!();
  unit.exitInitializationMode();
  unit.doStep(2, 0.1, false);
  unit.terminate();
  unit.setFmuState!(during);
  expect(unit.getFloat64(refs)).toEqual(Float64Array.of(2, -7));
  unit.exitInitializationMode();
  unit.setFmuState!(before);
  unit.enterInitializationMode(undefined, 1, 2);
  expect(unit.getFloat64(refs)).toEqual(Float64Array.of(1, 0));
});
