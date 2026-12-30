import { expect, it } from 'bun:test';
import {
  addBody,
  addCollider,
  applyTorque,
  createWasmStepper,
  createWorld,
  getPosition,
  getRotation,
  getAngularVelocity,
  getLinearVelocity,
  loadScenario,
  serializeScenario,
  snapshotScenario,
  restoreScenario,
  setAxisLocks,
  snapshot,
  step,
  stepContinuous,
  uptRotation,
} from '../src/index';

for (const advance of [step, createWasmStepper({ simd: 'off' }), createWasmStepper()]) {
  const label = 'simd' in advance ? (advance.simd ? 'SIMD' : 'scalar') : 'TypeScript';
  it('preserves the length of angular momentum after a torque kick on ' + label, () => {
    const world = createWorld({ dims: 3, integrator: 'gyroscopic-euler', gravity: [0, 0, 0] });
    const b = addBody(world, {
      type: 'dynamic',
      mass: 1,
      inertia: [1, 2, 2.5],
      angularVelocity: [1, 2, 3],
    });
    applyTorque(world, b, [0.5, -1, 0]);
    const dt = 0.01;
    const mag = Math.hypot(1 + 0.5 * dt, 4 - dt, 7.5);
    for (let i = 0; i < 40; i++) {
      advance(world, dt);
      expect(Math.hypot(...uptRotation(world, b).spin)).toBeCloseTo(mag, 9);
    }
    expect(getAngularVelocity(world, b)[0]).toBeLessThan(0.5);
  });
  it(
    'moves with the full velocity before damping and preserves kinematic commands with ' + label,
    () => {
      const w = createWorld({ dims: 2, integrator: 'gyroscopic-euler', gravity: [0, 0] });
      const initial = { linearVelocity: [1, 0], angularVelocity: [2] };
      const a = addBody(w, {
        ...initial,
        type: 'dynamic',
        mass: 2,
        inertia: [1],
        linearDamping: 3,
        angularDamping: 7,
      });
      const b = addBody(w, { ...initial, type: 'kinematic-velocity' });
      advance(w, 1);
      expect(getPosition(w, a)).toEqual([1, 0]);
      expect(getRotation(w, a)[0]).toBeCloseTo(2, 10);
      expect(getLinearVelocity(w, a)).toEqual([0.25, 0]);
      expect(getAngularVelocity(w, a)).toEqual([0.25]);
      expect(getLinearVelocity(w, b)).toEqual(initial.linearVelocity);
      expect(getAngularVelocity(w, b)).toEqual(initial.angularVelocity);
    }
  );
  it('sweeps a damped full turn before applying angular damping with ' + label, () => {
    const w = createWorld({ dims: 3, integrator: 'gyroscopic-euler', gravity: [0, 0, 0] });
    const b = addBody(w, {
      type: 'dynamic',
      mass: 1,
      inertia: [1, 2, 3],
      angularVelocity: [0, 0, 2 * Math.PI],
      angularDamping: 8,
    });
    const ball = { shape: { type: 'sphere' as const, radius: 0.1 }, density: 1 };
    addCollider(w, b, { ...ball, contributesMass: false, offset: [0, 1, 0] });
    setAxisLocks(w, b, { translation: [true, true, true], rotation: [true, true, false] });
    addCollider(w, addBody(w, { type: 'static', position: [-1, 0, 0] }), ball);
    expect(stepContinuous(w, 1, { advance })).toBe(2);
    expect(getRotation(w, b)[0]).toBeCloseTo(Math.cos(Math.PI / 4 - Math.asin(0.1)), 5);
    expect(getAngularVelocity(w, b)[2]).toBeCloseTo(0, 5);
  });
}
it('round trips gyroscopic Euler through JSON, YAML and scenario checkpoints', () => {
  const source = {
    version: 1,
    world: { dims: 3, integrator: 'gyroscopic-euler', gravity: [0, 0, 0] },
    assets: [
      {
        id: 'top',
        body: { type: 'dynamic', mass: 1, inertia: [1, 2, 2.5], angularVelocity: [1, 2, 3] },
      },
    ],
    instances: [{ id: 'one', asset: 'top' }],
  };
  const a = loadScenario(JSON.stringify(source), 'json');
  const b = loadScenario(serializeScenario(a.scenario, 'yaml'), 'yaml');
  step(a.world, 0.01);
  step(b.world, 0.01);
  const c = restoreScenario(snapshotScenario(b));
  expect(c.world.integrator).toBe('gyroscopic-euler');
  step(a.world, 0.005);
  step(c.world, 0.005);
  expect(snapshot(c.world)).toEqual(snapshot(a.world));
});
