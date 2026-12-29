/** Settings, raw units and observed differences in docs/design/REFERENCE_MECHANISMS.md. */
import { expect, it } from 'bun:test';
import {
  addBody,
  addCollider,
  addJoint,
  createWorld,
  createWasmStepper,
  getPosition,
  getLinearVelocity,
  getJointReaction,
  setAxisLocks,
  step,
} from '../src/index';
import reference from './fixtures/mechanisms.json';

const dt = 1 / 120;
for (const dims of [2, 3] as const) {
  const v = (x: number, y: number) => [x, y, 0].slice(0, dims);
  const create = () => createWorld({ dims, gravity: v(0, -9.81), solver: { sleeping: false } });
  const type = dims === 2 ? 'circle' : 'sphere';
  const captures = Object.entries(reference).filter(([, r]) => r.dims === dims);

  for (const backend of ['typescript', 'wasm']) {
    const advance = backend === 'typescript' ? step : createWasmStepper();
    it(`compares ${dims}D ${backend} pivot drift and finite-amplitude period with external captures`, () => {
      const w = create();
      const pivot = addBody(w, { type: 'static' });
      let last = Math.sin(0.2);
      const bob = addBody(w, { type: 'dynamic', position: v(last, -Math.cos(0.2)) });
      addCollider(w, bob, { shape: { type, radius: 0.1 }, density: 10 });
      addJoint(w, {
        type: dims === 2 ? 'revolute' : 'spherical',
        bodyA: pivot,
        bodyB: bob,
        anchorA: v(0, 0),
      });
      const crossings: number[] = [];
      let drift = 0,
        outOfPlane = 0;
      for (let frame = 1; frame <= 480; frame++) {
        advance(w, dt);
        const p = getPosition(w, bob),
          x = p[0]!;
        if (last > 0 && x <= 0) crossings.push((frame - 1 + last / (last - x)) * dt);
        last = x;
        drift = Math.max(drift, Math.abs(Math.hypot(...p) - 1));
        outOfPlane = Math.max(outOfPlane, Math.abs(p[2] ?? 0));
      }
      expect(crossings).toHaveLength(2);
      expect(outOfPlane).toBe(0);
      const period = crossings[1]! - crossings[0]!;
      // Exact physical pendulum with a disk or solid sphere about an offset pivot.
      let a = 1,
        b = Math.cos(0.1);
      for (let k = 0; k < 5; k++) [a, b] = [(a + b) / 2, Math.sqrt(a * b)];
      const exact = (2 * Math.PI * Math.sqrt((1 + (dims === 2 ? 0.005 : 0.004)) / 9.81)) / a;
      expect(Math.abs(period - exact)).toBeLessThan(3e-5);
      expect(drift).toBeLessThan(3e-5);
      for (const [, { pendulum }] of captures) {
        const [t1, t2] = pendulum.crossings;
        expect(Math.abs(crossings[0]! - t1!)).toBeLessThan(0.0032);
        expect(Math.abs(period - (t2! - t1!))).toBeLessThan(3.5e-5);
        expect(Math.abs(drift - pendulum.maxDrift)).toBeLessThan(0.00031);
      }
    });

    it(`compares ${dims}D ${backend} stack depths and settling speeds with external captures`, () => {
      const w = create();
      const stack = [-0.5, 0.5, 1.5, 2.5].map((y) => {
        const body = addBody(w, { type: y < 0 ? 'static' : 'dynamic', position: v(0, y) });
        addCollider(w, body, {
          shape: { type, radius: 0.5 },
          density: 1,
          restitution: 0,
          friction: 0,
        });
        return body;
      });
      let speed = 0,
        drift = 0;
      for (let frame = 1; frame <= 480; frame++) {
        advance(w, dt);
        for (const body of stack) {
          const p = getPosition(w, body);
          drift = Math.max(drift, Math.abs(p[0]!), Math.abs(p[2] ?? 0));
          if (frame > 360) speed = Math.max(speed, Math.abs(getLinearVelocity(w, body)[1]!));
        }
      }
      const y = stack.map((h) => getPosition(w, h)[1]!);
      const maxPen = Math.max(0, ...y.slice(1).map((v, i) => 1 - (v - y[i]!)));
      expect(drift).toBe(0);
      expect(speed).toBeLessThan(1e-12);
      expect(maxPen).toBeLessThan(3e-5);
      for (const [name, { stack: sample }] of captures) {
        const box = name.startsWith('Box');
        const chrono = name === 'Chrono';
        const depthBound = box ? 0.0044 : chrono ? 0.000011 : 0.0011;
        const yBound = box ? 0.0075 : chrono ? 0.000015 : 0.0019;
        expect(Math.abs(maxPen - sample.maxPen)).toBeLessThan(depthBound);
        expect(Math.abs(speed - sample.peak)).toBeLessThan(4e-5);
        for (const [i, h] of stack.slice(1).entries()) {
          expect(Math.abs(y[i + 1]! - sample.y[i]!)).toBeLessThan(yBound);
          expect(Math.abs(getLinearVelocity(w, h)[1]! - sample.vy[i]!)).toBeLessThan(4e-5);
        }
      }
    });
  }
}

it('keeps singular anchor rows finite when the only free motion is rotation', () => {
  const w = createWorld({ dims: 3, gravity: [0, 0, 0], solver: { iterations: 1 } });
  const a = addBody(w, { type: 'static' });
  const b = addBody(w, {
    type: 'dynamic',
    mass: 1,
    inertia: [1, 1, 1],
    angularVelocity: [1, 2, 3],
  });
  setAxisLocks(w, b, { translation: [true, true, true] });
  const joint = addJoint(w, { type: 'spherical', bodyA: a, bodyB: b, anchorA: [1, 2, 1] });
  step(w, dt);
  expect(getJointReaction(w, joint).force.every(Number.isFinite)).toBe(true);
  expect([...getPosition(w, b)]).toEqual([0, 0, 0]);
});
