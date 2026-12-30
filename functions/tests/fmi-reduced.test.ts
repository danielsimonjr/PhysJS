import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import ports from '../../examples/reduced-ports.json' with { type: 'json' };
import {
  exportFmi3Scenario,
  readChronoFmiMovingFrame,
  startFmi3,
  createWasmStepper,
  loadScenario,
  type Scenario,
} from '../src/index';

const shaft = { id: 'rotor', type: 'revolute', mass: 2, inertia: [3, 3, 3] } as const;
function mechanism(dims: 2 | 3): Scenario {
  return {
    version: 1,
    world: { dims, gravity: new Array(dims).fill(0) },
    assets: [
      { id: 'payload', body: { type: 'dynamic', mass: 4, inertia: dims === 2 ? [1] : [1, 1, 1] } },
    ],
    instances: [{ id: 'mass', asset: 'payload' }],
    reduced: { mechanisms: [{ id: 'axle', model: { gravity: [0, 0, 0], links: [shaft] } }] },
  };
}
const drive = { name: 'drive', mechanism: 'axle', link: 'rotor', loads: true };
const modelIdentifier = 'Load';
for (const dims of [2, 3] as const)
  it(
    'applies two marker wrenches alongside a ' +
      dims +
      'D payload and switches backend across restart',
    () => {
      const position = [2, 0, 0].slice(0, dims);
      const model = exportFmi3Scenario(mechanism(dims), {
        modelIdentifier,
        ports: [
          drive,
          { name: 'payload', body: 'mass', loads: true },
          { ...drive, name: 'rim', position, rotation: dims === 2 ? [Math.PI] : [0, 0, 0, 1] },
        ],
      });
      const first = model.instantiate(),
        second = model.instantiate(createWasmStepper());
      const one = startFmi3(model.description, first, { startTime: 4 });
      const two = startFmi3(model.description, second, { startTime: 4 });
      position[0] = 4;
      expect(one.real('rim.pos.x')).toBe(2);
      expect(one.real('rim.rot.e3')).toBeCloseTo(1, 12);
      one.advance(0.1, {
        'rim.force.y': 6,
        'rim.torque.z': -1,
        'drive.torque.z': -2,
        'payload.force.x': 8,
      });
      const rim = readChronoFmiMovingFrame(one, 'rim');
      expect(rim.angularVelocity[2]).toBeCloseTo(0.3, 11);
      expect(rim.linearVelocity[0]).toBeCloseTo(-0.6 * Math.sin(0.03), 11);
      expect(rim.linearVelocity[1]).toBeCloseTo(0.6 * Math.cos(0.03), 11);
      expect(one.real('payload.pos_dt.x')).toBeCloseTo(0.2, 11);
      const checkpoint = first.getFmuState!();
      second.setFmuState!(checkpoint);
      expect(second.getFmuState!()).toEqual(checkpoint);
      expect(two.real('rim.force.y')).toBe(6);
      first.doStep(4.1, 0.05, false);
      second.doStep(4.1, 0.05, false);
      expect(second.getFmuState!()).toEqual(first.getFmuState!());
      expect(() => second.setFmuState!(checkpoint.subarray(0, -1))).toThrow();
      expect(second.getFmuState!()).toEqual(first.getFmuState!());
    }
  );
const example = () =>
  loadScenario(
    readFileSync(new URL('../../examples/reduced-network.yaml', import.meta.url), 'utf8'),
    'yaml'
  ).scenario;
it('tracks all five Chrono shaft marker velocities through backlash and restored communication', () => {
  const doc = example(),
    r = doc.reduced!,
    fixed = { fixed: true } as const;
  const network = r.shaftNetwork!;
  const model = exportFmi3Scenario(
    {
      ...doc,
      reduced: {
        mechanisms: r.mechanisms.map((m) => ({
          ...m,
          model: { ...m.model, links: m.model.links.map((l) => ({ ...l, speed: 0 })) },
        })),
        shaftNetwork: {
          ports: network.ports,
          planetaries: [
            network.planetaries![0]!,
            {
              id: 'gap',
              ports: [fixed, 'a', 'b'],
              ordinaryRatio: -1,
              mesh: { stiffness: 560, backlash: 0.015 },
            },
            {
              id: 'second',
              ports: [fixed, 'b', 'c'],
              ordinaryRatio: 0.75,
              mesh: { stiffness: 850, damping: 3 },
            },
          ],
        },
      },
    },
    ports
  );
  const rows = readFileSync(new URL('./fixtures/chrono-shaft-restart.csv', import.meta.url), 'utf8')
    .trim()
    .split('\n')
    .slice(1)
    .map((l) => l.split(',').map(Number))
    .filter((r) => !r[0] && !r[1]);
  expect(rows).toHaveLength(96);
  const unit = model.instantiate();
  const session = startFmi3(model.description, unit);
  function run(start: number, end: number) {
    for (let i = start; i < end; i++) {
      const row = rows[i]!;
      session.advance(1 / 240, {
        'input.torque.z': i < 24 ? 24 : i < 60 ? -42 : 12,
        'left.torque.z': i >= 36 && i < 72 ? 8 : 0,
        'right.torque.z': i < 48 ? -3 : 4,
      });
      for (const [j, { name }] of ports.ports.entries()) {
        const angle = row[4 + j]!,
          w = row[9 + j]!,
          radius = (j + 1) / 4;
        expect(session.real(name + '.pos.x')).toBeCloseTo(radius * Math.cos(angle), 9);
        expect(session.real(name + '.pos_dt.y')).toBeCloseTo(w * radius * Math.cos(angle), 9);
      }
    }
  }
  run(0, 29);
  const saved = session.snapshot();
  run(29, 96);
  const final = unit.getFmuState!();
  session.restore(saved);
  run(29, 96);
  expect(unit.getFmuState!()).toEqual(final);
}, 20000);
it('protects link bindings, start times and the accepted mechanism on failed trials', () => {
  const scene = mechanism(3);
  for (const o of [
    { ...drive, body: 'mass' },
    { ...drive, link: 'missing' },
    { ...drive, mechanism: 'missing' },
    { ...drive, rotation: [1, 2, 3, 4] },
  ]) {
    expect(() => exportFmi3Scenario(scene, { modelIdentifier, ports: [o] })).toThrow();
  }
  const model = exportFmi3Scenario(scene, { modelIdentifier, ports: [drive] });
  const broken = model.instantiate(() => {
    throw Error('bad adapter');
  });
  expect(() => broken.enterInitializationMode(undefined, -1, 0)).toThrow('initialization');
  startFmi3(model.description, broken);
  const before = broken.getFmuState!();
  expect(() => broken.doStep(0, 0.1, false)).toThrow('stepper');
  expect(broken.getFmuState!()).toEqual(before);
  const other = {
    ...scene,
    reduced: { mechanisms: [{ id: 'axle', model: { links: [{ ...shaft, mass: 4 }] } }] },
  };
  const unit = exportFmi3Scenario(other, { modelIdentifier, ports: [drive] }).instantiate();
  expect(() => unit.setFmuState!(before)).toThrow('incompatible');
});
