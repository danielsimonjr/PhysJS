import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  exportFmi3ModelExchange,
  startFmi3ModelExchange,
  loadScenario,
  serializeScenario,
  type Scenario,
} from '../src/index';

const cart: Scenario = {
  version: 1,
  world: { dims: 3, gravity: [0, -9.81, 0] },
  assets: [],
  instances: [],
  reduced: {
    mechanisms: [
      {
        id: 'rig',
        model: {
          links: [
            {
              id: 'cart',
              type: 'prismatic',
              axis: [1, 0, 0],
              mass: 3,
              inertia: [1, 1, 1],
              coordinate: 0.1,
              speed: 0.25,
            },
            {
              id: 'bob',
              type: 'revolute',
              parent: 'cart',
              mass: 2,
              inertia: [0.3, 0.3, 0.3],
              center: [0, -0.6, 0],
              coordinate: 0.8,
              speed: -0.2,
            },
          ],
        },
      },
    ],
  },
};
const options = {
  modelIdentifier: 'Cart',
  ports: [
    { name: 'rail', mechanism: 'rig', link: 'cart', loads: true },
    { name: 'rim', mechanism: 'rig', link: 'bob', loads: true, position: [0.12, 0.05, 0] },
  ],
};
const rows = readFileSync(new URL('./fixtures/chrono-cart.csv', import.meta.url), 'utf8')
  .trim()
  .split('\n')
  .map((s) => s.split(',').map(Number));

for (const format of ['json', 'yaml'] as const)
  it(
    'compares articulated ' +
      format +
      ' stages with Chrono, marker kinematics and the two-coordinate mass matrix',
    () => {
      const doc = loadScenario(serializeScenario(cart, format), format).scenario;
      const m = exportFmi3ModelExchange(doc, options);
      const u = m.instantiate();
      const session = startFmi3ModelExchange(m.description, u, { maxStep: 0.01 });
      const refs = (test: (name: string, kind: string) => boolean) =>
        Uint32Array.from(
          m.description.variables.filter((v) => test(v.name, v.causality)).map((v) => v.reference)
        );
      const inputs = refs((_, c) => c === 'input');
      const outputs = refs((name, c) => name.startsWith('rim.') && c === 'output');
      expect(m.description.continuousStates).toEqual([
        'stateTree1.link1.distance',
        'stateTree1.link2.angle',
        'stateTree1.link1.speed',
        'stateTree1.link2.omega',
      ]);
      expect(rows.length).toBe(128);
      const errors = [0, 0, 0, 0];
      for (const r of rows) {
        const a = r[2]!,
          w = r[4]!,
          fx = r[6]!,
          fy = r[7]!;
        const sn = Math.sin(a),
          cs = Math.cos(a),
          b = 1.2 * cs;
        const force = r[5]! + fx + 1.2 * sn * w * w;
        const torque =
          r[8]! + (0.12 * cs + 0.55 * sn) * fy - (0.12 * sn - 0.55 * cs) * fx - 9.81 * 1.2 * sn;
        const det = 5 * 1.02 - b * b;
        const x = Float64Array.from(r.slice(1, 5));
        u.setTime(r[0]!);
        u.setContinuousStates(x);
        u.setFloat64(inputs, Float64Array.of(r[5]!, 0, 0, 0, 0, 0, fx, fy, 0, 0, 0, r[8]!));
        const dx = u.getContinuousStateDerivatives();
        expect([...dx.slice(0, 2)]).toEqual(r.slice(3, 5));
        expect(dx[2]).toBeCloseTo((1.02 * force - b * torque) / det, 11);
        expect(dx[3]).toBeCloseTo((5 * torque - b * force) / det, 11);
        // StateSolveA and DoAssembly use different difference formulas.
        for (const [i, j] of [9, 10, 25, 26].entries())
          errors[i] = Math.max(errors[i]!, Math.abs(dx[2 + (i % 2)]! - r[j]!));
        for (const [i, value] of u.getFloat64(outputs).entries())
          expect(Math.abs(value - r[11 + i]!)).toBeLessThan(1e-14);
        expect(u.getContinuousStates()).toEqual(x);
      }
      expect(errors[0]).toBeLessThan(0.00012);
      expect(errors[1]).toBeLessThan(0.00032);
      expect(errors[2]).toBeCloseTo(0.90327, 4);
      expect(errors[3]).toBeCloseTo(0.665, 4);
      session.terminate();
    }
  );

it('keeps rejected stages isolated and converges under step refinement with a mobile pivot', () => {
  function run(h: number) {
    const m = exportFmi3ModelExchange(cart, options);
    const u = m.instantiate();
    const s = startFmi3ModelExchange(m.description, u, { maxStep: h });
    const saved = s.snapshot();
    s.advance(0.25, { 'rim.force.x': 2.5, 'rail.force.x': 1 });
    const trial = u.getFmuState!();
    s.restore(saved);
    s.advance(0.25, { 'rim.force.x': 2.5, 'rail.force.x': 1 });
    expect(u.getFmuState!()).toEqual(trial);
    s.restore(saved);
    s.advance(0.5);
    const [, a, v, w] = u.getContinuousStates();
    const momentum = (theta: number, speed: number, omega: number) =>
      5 * speed + 1.2 * Math.cos(theta) * omega;
    return Math.abs(momentum(a!, v!, w!) - momentum(0.8, 0.25, -0.2));
  }
  const coarse = run(0.025),
    medium = run(0.0125),
    fine = run(0.00625);
  expect(medium).toBeLessThan(coarse / 8);
  expect(fine).toBeLessThan(medium / 8);
  expect(fine).toBeLessThan(1e-7);
});

const inertia = [1, 1, 1];
const rotor = { id: 'a', type: 'revolute', mass: 1, inertia } as const;
const marker = { name: 'servo', mechanism: 'rig', link: 'a', loads: true };
it('projects a bounded drive, marker force and ideal mimic alongside an ordinary planar body', () => {
  const model = exportFmi3ModelExchange(
    {
      ...cart,
      world: { dims: 2, gravity: [0, 0] },
      assets: [{ id: 'load', body: { type: 'dynamic', mass: 2, inertia: [1] } }],
      instances: [{ id: 'payload', asset: 'load' }],
      reduced: {
        mechanisms: [
          {
            id: 'rig',
            model: {
              gravity: [0, 0, 0],
              links: [
                { ...rotor, drive: { target: 1, stiffness: 10, damping: 2, maxEffort: 2 } },
                { ...rotor, id: 'b', mimic: { joint: 'a', multiplier: -2 } },
                { ...rotor, id: 'fixed', type: 'fixed' },
              ],
            },
          },
        ],
      },
    },
    {
      modelIdentifier: 'Mix',
      ports: [
        { ...marker, position: [2, 0] },
        { body: 'payload', name: 'p', loads: true },
      ],
    }
  );
  const u = model.instantiate();
  startFmi3ModelExchange(model.description, u, { maxStep: 0.01 });
  const refs = model.description.variables
    .filter((v) => v.causality === 'input')
    .map((v) => v.reference);
  u.setFloat64(Uint32Array.from(refs), Float64Array.of(0, 4, 0, 2, 0, 0));
  const dx = u.getContinuousStateDerivatives();
  expect(Array.from(dx.slice(0, 8), (value) => value + 0)).toEqual([0, 0, 0, 1, 0, 0, 0, 0]);
  expect(dx[8]).toBeCloseTo(2, 13);
  expect(dx[9]).toBeCloseTo(-4, 13);
});

it('uses world and parent angular velocities for floating and spherical quaternion rates and rejects corrupted states atomically', () => {
  const m = exportFmi3ModelExchange(
    {
      ...cart,
      world: { dims: 3, gravity: [0, 0, 0] },
      reduced: {
        mechanisms: [
          {
            id: 'base',
            model: {
              links: [],
              floatingBase: {
                id: 'body',
                mass: 1,
                inertia,
                linearVelocity: [1, 2, 3],
                angularVelocity: [-2, 4, 0],
                rotation: [0, 0, 0, 1],
              },
            },
          },
          {
            id: 'rig',
            model: {
              links: [
                {
                  ...rotor,
                  type: 'spherical',
                  angularVelocity: [0, 0, 2],
                  orientation: [0, 1, 0, 0],
                  sphericalDrive: {
                    target: [0, 1, 0, 0],
                    speed: [1, 0, 0],
                    stiffness: 1,
                    damping: 2,
                    maxEffort: 1,
                  },
                },
              ],
            },
          },
        ],
      },
    },
    { modelIdentifier: 'Quat', ports: [marker] }
  );
  const u = m.instantiate();
  startFmi3ModelExchange(m.description, u, { maxStep: 0.01 });
  const dx = u.getContinuousStateDerivatives();
  expect(dx).toHaveLength(20);
  expect([...dx.slice(0, 7)]).toEqual([1, 2, 3, 0, 2, 1, 0]);
  expect([...dx.slice(13)]).toEqual([0, 0, 1, 0, 1, 0, -1]);
  const prior = u.getFmuState!();
  for (const i of [3, 13]) {
    const x = u.getContinuousStates();
    x.fill(0, i, i + 4);
    expect(() => u.setContinuousStates(x)).toThrow('quaternion');
    const bytes = prior.slice();
    bytes.fill(0, bytes.length - 8 * (20 - i), bytes.length - 8 * (16 - i));
    expect(() => u.setFmuState!(bytes)).toThrow('quaternion');
    expect(u.getFmuState!()).toEqual(prior);
  }
});
it('rejects unsupported impulse laws before emitting XML', () => {
  const spec = { modelIdentifier: 'Stop', ports: [marker] };
  for (const links of [
    [{ ...rotor, limits: [-1, 1] }],
    [{ ...rotor, type: 'spherical' as const, coneAngle: 0 }],
    [rotor, { ...rotor, id: 'b', mimic: { joint: 'a', backlash: 0.05 } }],
  ])
    expect(() =>
      exportFmi3ModelExchange(
        { ...cart, reduced: { mechanisms: [{ id: 'rig', model: { links } }] } },
        spec
      )
    ).toThrow('joint stops');
});
it('differentiates a distance constraint twice and requires a consistent initial tangent', () => {
  const pendulum = (x = 2, v = 0) =>
    exportFmi3ModelExchange(
      {
        ...cart,
        reduced: {
          mechanisms: [
            {
              id: 'rig',
              model: {
                links: [],
                floatingBase: {
                  id: 'a',
                  mass: 1,
                  inertia,
                  position: [x, 0, 0],
                  linearVelocity: [v, 3, 0],
                },
                loops: [{ id: 'tether', linkA: 'a', type: 'distance', length: 2 }],
              },
            },
          ],
        },
      },
      { modelIdentifier: 'Swing', ports: [marker] }
    );
  expect(() => pendulum(1)).toThrow('inconsistent initial closure');
  expect(() => pendulum(2, 1)).toThrow('inconsistent initial closure');
  const m = pendulum(),
    u = m.instantiate();
  startFmi3ModelExchange(m.description, u, { maxStep: 0.005 });
  const dx = u.getContinuousStateDerivatives();
  expect(dx[7]).toBeCloseTo(-4.5, 12);
  expect(dx[8]).toBeCloseTo(-9.81, 12);
});
it('requires a consistent initial orientation and angular velocity for an oriented closure', () => {
  const held = (angle: number, spin: number) =>
    exportFmi3ModelExchange(
      {
        ...cart,
        reduced: {
          mechanisms: [
            {
              id: 'rig',
              model: {
                links: [],
                floatingBase: {
                  id: 'a',
                  mass: 1,
                  inertia,
                  rotation: [Math.cos(angle / 2), 0, 0, Math.sin(angle / 2)],
                  angularVelocity: [0, 0, spin],
                },
                loops: [
                  { id: 'hold', linkA: 'a', type: 'angular', referenceRotation: [1, 0, 0, 0] },
                ],
              },
            },
          ],
        },
      },
      { modelIdentifier: 'Hold', ports: [marker] }
    );
  expect(() => held(0.1, 0)).toThrow('inconsistent initial closure');
  expect(() => held(0, 1)).toThrow('inconsistent initial closure');
  expect(held(0, 0).description.continuousStateCount).toBe(13);
});
it('constrains the accelerations of two shafts in an ideal fixed-carrier planetary', () => {
  const gearbox = (speed = 0) =>
    exportFmi3ModelExchange(
      {
        ...cart,
        reduced: {
          mechanisms: [
            {
              id: 'rig',
              model: {
                links: [rotor, { ...rotor, id: 'b', speed }],
                planetaries: [
                  { id: 'set', ports: [{ fixed: true }, 'a', 'b'], ordinaryRatio: -0.5 },
                ],
              },
            },
          ],
        },
      },
      { modelIdentifier: 'Gearing', ports: [marker] }
    );
  expect(() => gearbox(1)).toThrow('inconsistent initial planetary');
  const m = gearbox(),
    u = m.instantiate();
  startFmi3ModelExchange(m.description, u, { maxStep: 0.005 });
  u.setFloat64(
    Uint32Array.of(m.description.variables.find((v) => v.name === 'servo.torque.z')!.reference),
    Float64Array.of(5)
  );
  const dx = u.getContinuousStateDerivatives();
  expect(dx[2]).toBeCloseTo(4, 12);
  expect(dx[3]).toBeCloseTo(-2, 12);
});
