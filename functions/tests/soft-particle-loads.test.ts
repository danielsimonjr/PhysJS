import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  addSoftBody,
  createWorld,
  getLinearVelocity,
  getPersistentLoad,
  stepSoftBodies,
  createWasmSoftStepper,
  applySoftBodyImpulse,
  applySoftVelocityChange,
  applySoftParticleImpulse,
  applySoftImpulseAtPoint,
  applySoftRadialImpulse,
  addSoftParticleForce,
  addSoftBodyForce,
  resetSoftForces,
  createScenario,
  snapshotScenario,
  restoreScenario,
  removeBody,
  setPersistentLoad,
} from '../src/index';

interface Row {
  dim: 2 | 3;
  masses: number[];
  pinned: boolean;
  mode: 'whole' | 'local' | 'point' | 'blast' | 'sustained' | 'single';
  radius: number;
  off: number;
  logs: number[][];
}
const rows = JSON.parse(
  readFileSync(new URL('./fixtures/rapier-particle-loads.json', import.meta.url), 'utf8')
) as Row[];
const wasm = createWasmSoftStepper();
for (const [name, advance] of [
  ['TS', stepSoftBodies],
  ['WASM', wasm],
] as const)
  it(
    'matches free-particle impulse and sustained force controls from Rapier on ' + name,
    () => {
      let n = 0;
      for (const { dim, masses, pinned, mode, radius, off, logs } of rows) {
        const vec = (x = 0, y = 0, z = 0) => [x, y, z].slice(0, dim);
        const w = createWorld({ dims: dim, gravity: vec() });
        const b = addSoftBody(w, {
          positions: [0, 1, 2, 3].map((i) => vec(i)),
          masses,
          pinned: pinned ? [2] : [],
        });
        const j = vec(3, 1.5, -6);
        const p = vec(1, off, -off);
        advance(w, [b], 1 / 120);
        switch (mode) {
          case 'whole':
            applySoftVelocityChange(b, j);
            break;
          case 'local':
            applySoftParticleImpulse(b, 2, j);
            break;
          case 'point':
            applySoftImpulseAtPoint(b, j, p, radius);
            break;
          case 'blast':
            applySoftRadialImpulse(b, p, 3, radius);
            break;
          case 'sustained':
            addSoftBodyForce(b, j, 'per-particle');
            break;
          case 'single':
            addSoftParticleForce(b, 2, j);
            break;
        }
        for (const [step, target] of logs.entries()) {
          if (step === 3) resetSoftForces(b);
          if (step) advance(w, [b], 1 / 120);
          const got = b.particles.flatMap((h) => Array.from(getLinearVelocity(w, h)));
          expect(got.length).toBe(target.length);
          for (const [i, y] of target.entries()) expect(Math.abs(y - got[i]!)).toBeLessThan(2e-6);
          n++;
        }
      }
      expect(rows.length).toBe(160);
      expect(n).toBe(208);
    },
    30000
  );

it('sums total impulse and force over mobile mass and restarts without losing a sustained command', () => {
  const scene = createScenario({
    version: 1,
    assets: [],
    instances: [],
    world: { dims: 2, gravity: [0, 0] },
    softBodies: [
      {
        id: 'pad',
        mesh: {
          type: 'mesh',
          positions: [
            [0, 0],
            [2, 0],
            [0, 1],
          ],
        },
        pinned: [1],
        masses: [1, 9, 3],
      },
    ],
  });
  const b = scene.softBodies.get('pad')!;
  applySoftBodyImpulse(b, [4, 8]);
  addSoftBodyForce(b, [8, -4]);
  const twin = restoreScenario(snapshotScenario(scene));
  for (const s of [scene, twin]) {
    const { world: w } = s;
    const body = s.softBodies.get('pad')!;
    const [a, p, c] = body.particles;
    expect(getPersistentLoad(w, a!).force).toEqual([2, -1]);
    expect(getPersistentLoad(w, c!).force).toEqual([6, -3]);
    (s === scene ? stepSoftBodies : wasm)(w, [body], 0.25);
    for (const h of [a!, c!]) expect(Array.from(getLinearVelocity(w, h))).toEqual([1.5, 1.75]);
    expect(Array.from(getLinearVelocity(w, p!))).toEqual([0, 0]);
    resetSoftForces(body);
    expect(getPersistentLoad(w, a!).force).toEqual([0, 0]);
  }
  expect(snapshotScenario(twin)).toEqual(snapshotScenario(scene));
});

it('validates load destinations before applying any change and accepts negative blast strength', () => {
  const world = createWorld({ dims: 2, gravity: [0, 0] });
  const b = addSoftBody(world, {
    positions: [
      [0, 0],
      [1, 0],
      [2, 0],
    ],
    particleMass: 1,
  });
  const [a, , c] = b.particles;
  expect(() => applySoftParticleImpulse(b, 3, [1, 0])).toThrow();
  expect(() => addSoftParticleForce(b, -1, [1, 0])).toThrow();
  expect(() => applySoftImpulseAtPoint(b, [1, 0], [0, 0], NaN)).toThrow();
  expect(() => applySoftRadialImpulse(b, [0, 0], Infinity, 2)).toThrow();
  applySoftRadialImpulse(b, [1, 0], -2, -1);
  expect(Array.from(getLinearVelocity(world, a!))).toEqual([2, 0]);
  setPersistentLoad(world, c!, { force: [Number.MAX_VALUE, 0] });
  expect(() => addSoftBodyForce(b, [Number.MAX_VALUE, 0], 'per-particle')).toThrow('overflow');
  expect(getPersistentLoad(world, a!).force).toEqual([0, 0]);
  removeBody(world, c!);
  expect(() => applySoftVelocityChange(b, [1, 0])).toThrow();
  expect(Array.from(getLinearVelocity(world, a!))).toEqual([2, 0]);
});
