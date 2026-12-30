import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  addBody,
  addJoint,
  applyForce,
  applyTorque,
  createWasmStepper,
  createWorld,
  getAngularVelocity,
  getPosition,
  getLinearVelocity,
  setAxisLocks,
  snapshot,
  step,
} from '../src/index';

const rows = readFileSync(new URL('./fixtures/rapier-spin.csv', import.meta.url), 'utf8')
  .trim()
  .split('\n')
  .slice(1)
  .map((line) => line.split(',').map(Number));
const variants = [createWasmStepper({ simd: 'off' }), createWasmStepper()];

for (const dims of [2, 3] as const) {
  const v = (x: number, y: number, z: number) => [x, y, z].slice(0, dims);
  const axial = (x: number, y: number, z: number) => (dims === 2 ? [z] : [x, y, z]);
  for (const integrator of ['angular-momentum', 'gyroscopic-euler'] as const)
    for (const mode of [0, 1, 2]) {
      it(
        'matches the TypeScript ' +
          integrator +
          ' path and measures Rapier ' +
          dims +
          'D spin case ' +
          mode,
        () => {
          for (const hz of [120, 480]) {
            const world = createWorld({
              dims,
              integrator,
              gravity: v(0, -3, 0),
              solver: { sleeping: false },
            });
            const body = addBody(world, {
              type: 'dynamic',
              mass: 2,
              inertia: mode === 1 ? axial(2.5, 2.5, 2.5) : axial(1, 2, 2.5),
              linearDamping: mode === 1 ? 0.2 : 0,
              angularDamping: mode === 1 ? 0.7 : 0,
              linearVelocity: v(1, 2, -0.7),
              angularVelocity: axial(1, 2, 3),
            });
            const copies = variants.map(() => structuredClone(world));
            const samples = rows.filter((r) => r[0] === dims && r[1] === mode && r[2] === hz);
            expect(samples).toHaveLength(11);
            const peak = [0, 0, 0];
            for (const r of samples) {
              while (world.steps < r[3]!) {
                const sign = world.steps < hz / 4 ? 1 : -1;
                for (const w of [world, ...copies]) {
                  if (mode) {
                    applyForce(w, body, v(2 * sign, 0.7 * sign, -0.3 * sign));
                    applyTorque(w, body, axial(-0.5 * sign, 0.25 * sign, 1.3 * sign));
                  }
                }
                step(world, 1 / hz);
                copies.forEach((w, i) => variants[i]!(w, 1 / hz));
              }
              const bytes = snapshot(world);
              for (const w of copies) expect(snapshot(w)).toEqual(bytes);
              const values = [
                getPosition(world, body),
                getLinearVelocity(world, body),
                getAngularVelocity(world, body),
              ];
              for (const [i, value] of values.entries()) {
                const start = i === 2 && dims === 2 ? 12 : 4 + i * 3;
                for (const [j, x] of value.entries())
                  peak[i] = Math.max(peak[i]!, Math.abs(x - r[start + j]!));
              }
            }
            if (integrator === 'gyroscopic-euler') {
              expect(peak[0]!).toBeLessThan(mode === 1 ? 4e-6 : 1.3e-6);
              expect(peak[1]!).toBeLessThan(1.31e-5);
              expect(peak[2]!).toBeLessThan(dims === 3 ? (hz === 120 ? 9.8e-5 : 1.06e-4) : 3.5e-5);
              continue;
            }
            expect(peak[0]!).toBeLessThan(mode === 1 ? (hz === 120 ? 0.001007 : 0.000258) : 1.3e-6);
            expect(peak[1]!).toBeLessThan(1.31e-5);
            const spatialTop = dims === 3 && mode !== 1;
            const spinBound = spatialTop
              ? hz === 120
                ? 0.02401
                : 0.00598
              : mode === 1
                ? 0.000094
                : 5e-6;
            expect(peak[2]!).toBeLessThan(spinBound);
          }
        },
        30000
      );
    }
}

it('projects independent pairs in momentum mode across batch boundaries with torques and locks', () => {
  const world = createWorld({ dims: 3, gravity: [0, 0, 0], integrator: 'angular-momentum' });
  const ground = addBody(world, { type: 'static' });
  for (let i = 0; i < 261; i++) {
    const b = addBody(world, {
      type: 'dynamic',
      mass: 1 + i / 10,
      inertia: [1, 2, 2.5],
      rotation: [1, 1, 2, 3],
      linearVelocity: [0, 1, 0.2],
      angularVelocity: [1, -2, 0.5],
      position: [i + 1, 1, 0],
    });
    if (i % 3 === 0) setAxisLocks(world, b, { rotation: [true, false, false] });
    if (i % 7 !== 0) applyTorque(world, b, [3 - i / 8, 2, 0.1]);
    if (i % 9 === 0)
      addJoint(world, {
        type: 'distance',
        bodyA: ground,
        bodyB: b,
        anchorA: [0, 0, 0],
        anchorB: [i + 1, 1, 0],
        restLength: i + 1,
      });
  }
  const trial = variants.map(() => structuredClone(world));
  for (let n = 0; n < 3; n++) {
    step(world, 0.01);
    for (const [i, advance] of variants.entries()) {
      advance(trial[i]!, 0.01);
      expect(advance.constraintPairs).toBeGreaterThan(0);
      expect(snapshot(trial[i]!)).toEqual(snapshot(world));
    }
  }
}, 30000);
