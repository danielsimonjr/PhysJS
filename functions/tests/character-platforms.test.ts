import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  addBody,
  addCollider,
  createWorld,
  checksum,
  createWasmStepper,
  moveCharacter,
  step,
  setKinematicOriginTarget,
} from '../src/index';

const rows = readFileSync(new URL('./fixtures/rapier-platforms.csv', import.meta.url), 'utf8')
  .trim()
  .split('\n')
  .slice(1)
  .map((l) => l.split(',').map(Number));
const ball = { type: 'circle', radius: 0.5 } as const;
for (const dims of [2, 3] as const)
  it(
    'checks support, collision counts and movement on stationary and moving Rapier ' +
      dims +
      'D platforms',
    () => {
      const flat = dims === 2;
      let trials = 0,
        close = 0,
        counts = 0,
        peak = 0;
      for (const r of rows) {
        if (r[0] !== dims) continue;
        const dt = r[1]!,
          ground = r[2]!,
          gap = r[3]!;
        const w = createWorld({ dims, gravity: [0, 0, 0].slice(0, dims) });
        const b = addBody(w, {
          type: ground ? 'kinematic-velocity' : 'static',
          position: [0, -0.25, 0].slice(0, dims),
          linearVelocity: r.slice(4, 4 + dims),
          angularVelocity: r.slice(flat ? 9 : 7, 10),
        });
        addCollider(w, b, {
          density: 1,
          shape: flat
            ? { type: 'rectangle', halfExtents: [4, 0.25] }
            : { type: 'box', halfExtents: [4, 0.25, 4] },
        });
        const shape = flat ? ball : { type: 'sphere' as const, radius: 0.5 };
        const m = moveCharacter(
          w,
          shape,
          [0.35, 0.5 + gap, 0.4].slice(0, dims),
          r.slice(10, 10 + dims),
          {
            skin: 0.01,
            normalNudge: 0.0001,
            maxSlides: 20,
            maxRecovery: 0.25,
            groundPrediction: 0.05,
            platformDt: dt,
          }
        );
        const error = Math.max(...m.translation.map((x, i) => Math.abs(x - r[13 + i]!)));
        expect(m.supported).toBe(Boolean(r[16]));
        expect(m.grounded).toBe(m.supported);
        if (error <= 1e-4) close++;
        if (m.hits.length === r[17]) counts++;
        if (flat && ground !== 3 && ground !== 5) expect(error).toBeLessThan(0.000015);
        if (!r[17]) {
          expect(m.hits).toHaveLength(0);
          expect(error).toBeLessThan(3e-8);
        }
        peak = Math.max(peak, error);
        trials++;
      }
      expect(trials).toBe(300);
      expect(counts).toBeGreaterThanOrEqual(flat ? 299 : 276);
      expect(close).toBeGreaterThanOrEqual(flat ? 288 : 242);
      expect(peak).toBeLessThanOrEqual(flat ? 0.086501 : 0.175001);
    }
  );

it('bounds stationary overlap correction, respects filters and never commits the proposal', () => {
  const w = createWorld({ dims: 2 });
  const floor = addBody(w, { type: 'static' });
  const wall = addBody(w, { type: 'static' });
  addCollider(w, floor, { density: 1, shape: { type: 'halfSpace2d', normal: [0, 1] } });
  const side = addCollider(w, wall, { density: 1, shape: { type: 'halfSpace2d', normal: [1, 0] } });
  const start = [0.45, 0.35],
    zero = [0, 0],
    before = checksum(w);
  expect(moveCharacter(w, ball, start, zero).position).toEqual(start);
  const limited = moveCharacter(w, ball, start, zero, { maxRecovery: 0.1, skin: 0.01 });
  expect(limited.position[1]).toBeCloseTo(0.45, 12);
  expect(limited.position[0]).toBe(0.45);
  const both = moveCharacter(w, ball, start, zero, { maxRecovery: 0.25, skin: 0.01 });
  expect(both.position[0]).toBeCloseTo(0.51, 12);
  expect(both.position[1]).toBeCloseTo(0.51, 12);
  expect(both.hits).toHaveLength(0);
  const filtered = moveCharacter(w, ball, start, zero, {
    maxRecovery: 0.25,
    skin: 0.01,
    excludeCollider: side,
  });
  expect(filtered.position[0]).toBe(0.45);
  expect(checksum(w)).toBe(before);
  for (const key of ['maxRecovery', 'groundPrediction', 'platformDt'])
    for (const x of [-1, Infinity, NaN])
      expect(() => moveCharacter(w, ball, start, zero, { [key]: x })).toThrow('character options');
});

it('reports predicted ground without pulling the mover down and follows the chosen up axis', () => {
  const w = createWorld({ dims: 2 });
  const b = addBody(w, { type: 'static' });
  addCollider(w, b, { density: 1, shape: { type: 'halfSpace2d', normal: [1, 0] } });
  const from = [0.54, 1];
  const run = (distance: number) =>
    moveCharacter(w, ball, from, [0, 0], { up: [1, 0], skin: 0.01, groundPrediction: distance });
  expect(run(0.02).grounded).toBe(false);
  const near = run(0.05);
  expect(near.grounded).toBe(true);
  expect(near.position).toEqual(from);
  expect(near.hits).toHaveLength(0);
});

for (const [label, advance] of [
  ['TS', step],
  ['WASM', createWasmStepper()],
] as const)
  it(
    'uses the last prescribed velocity and sweeps carried motion against a wall on ' + label,
    () => {
      const w = createWorld({ dims: 2 });
      const platform = addBody(w, { type: 'kinematic-position', position: [-0.2, -0.25] });
      addCollider(w, platform, {
        density: 1,
        shape: { type: 'rectangle', halfExtents: [3, 0.25] },
      });
      setKinematicOriginTarget(w, platform, { position: [0, -0.25] });
      advance(w, 0.1);
      const before = checksum(w);
      const options = { skin: 0.01, platformDt: 0.1 };
      const from = [0, 0.51];
      expect(moveCharacter(w, ball, from, [0, -0.1], options).translation[0]).toBeCloseTo(0.2, 10);
      expect(moveCharacter(w, ball, from, [0, 0.1], options).translation[0]).toBe(0);
      expect(
        moveCharacter(w, ball, from, [0, -0.1], { ...options, excludeBody: platform })
          .translation[0]
      ).toBe(0);
      expect(checksum(w)).toBe(before);
      const wall = addBody(w, { type: 'static', position: [0.61, 0] });
      addCollider(w, wall, { density: 1, shape: { type: 'halfSpace2d', normal: [-1, 0] } });
      const blocked = moveCharacter(w, ball, from, [0, -0.1], options);
      expect(blocked.translation[0]).toBeCloseTo(0.1, 10);
      expect(blocked.hits.map((x) => x.body)).toEqual([platform, wall]);
    }
  );
