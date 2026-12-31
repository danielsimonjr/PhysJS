import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  addBody,
  addCollider,
  createWorld,
  checksum,
  createWasmStepper,
  getLinearVelocity,
  moveCharacter,
  moveCharacterAndPush,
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

it('carries a standing or horizontally moving character on 2D and 3D kinematic platforms when carryStanding is true', () => {
  for (const dims of [2, 3] as const) {
    const flat = dims === 2;
    const v = (x: number, y: number, z = 0) => [x, y, z].slice(0, dims);
    const shape = flat
      ? ({ type: 'circle', radius: 0.5 } as const)
      : ({ type: 'sphere', radius: 0.5 } as const);
    const w = createWorld({ dims, gravity: v(0, 0) });
    const platform = addBody(w, {
      type: 'kinematic-velocity',
      position: v(0, -0.25),
      linearVelocity: v(2, 0),
    });
    addCollider(w, platform, {
      density: 1,
      shape: flat
        ? { type: 'rectangle', halfExtents: [4, 0.25] }
        : { type: 'box', halfExtents: [4, 0.25, 4] },
    });

    const from = v(0, 0.51);
    const before = checksum(w);
    // Default (carryStanding omitted / false) preserves Rapier 0.21 zero-displacement behavior.
    const defaultStanding = moveCharacter(w, shape, from, v(0, 0), { skin: 0.01, platformDt: 0.1 });
    expect(defaultStanding.translation[0]).toBe(0);

    // carryStanding: true carries a standing character with zero input displacement.
    const carried = moveCharacter(w, shape, from, v(0, 0), {
      skin: 0.01,
      platformDt: 0.1,
      carryStanding: true,
    });
    expect(carried.translation[0]).toBeCloseTo(0.2, 10);
    expect(carried.translation[1]).toBeCloseTo(0, 10);
    expect(carried.grounded).toBe(true);
    expect(carried.supported).toBe(true);
    expect(carried.hits).toHaveLength(0);
    expect(checksum(w)).toBe(before);

    // Counter-walking cancels platform motion cleanly.
    const counter = moveCharacter(w, shape, from, v(-0.2, 0), {
      skin: 0.01,
      platformDt: 0.1,
      carryStanding: true,
    });
    expect(counter.translation[0]).toBeCloseTo(0, 10);

    // Jumping detaches cleanly without horizontal carry.
    const jumped = moveCharacter(w, shape, from, v(0, 0.1), {
      skin: 0.01,
      platformDt: 0.1,
      carryStanding: true,
    });
    expect(jumped.translation[0]).toBe(0);
    expect(jumped.translation[1]).toBeCloseTo(0.1, 10);

    // Falling across a groundPrediction gap still sweeps downward onto the platform.
    const falling = moveCharacter(w, shape, v(0, 0.55), v(0, -0.2), {
      skin: 0.01,
      groundPrediction: 0.05,
      platformDt: 0.1,
      carryStanding: true,
    });
    expect(falling.translation[1]).toBeCloseTo(-0.04, 6);
    expect(falling.grounded).toBe(true);
  }

  // Rotating, rising, descending platforms, wall blocking, pushing, and option validation.
  const wSpin = createWorld({ dims: 2, gravity: [0, 0] });
  const spinner = addBody(wSpin, {
    type: 'kinematic-velocity',
    position: [0, -0.25],
    angularVelocity: [1],
  });
  addCollider(wSpin, spinner, {
    density: 1,
    shape: { type: 'rectangle', halfExtents: [4, 0.25] },
  });
  const spinMove = moveCharacter(wSpin, ball, [1, 0.51], [0, 0], {
    skin: 0.01,
    platformDt: 0.1,
    carryStanding: true,
  });
  // Point [1, 0] relative to pivot [0, -0.25] is r = [1, 0.25]; w x r = [-0.25, 1] -> *0.1 = [-0.025, 0.1].
  expect(spinMove.translation[0]).toBeCloseTo(-0.025, 6);
  expect(spinMove.translation[1]).toBeCloseTo(0.1, 6);

  const wRise = createWorld({ dims: 2, gravity: [0, 0] });
  const riser = addBody(wRise, {
    type: 'kinematic-velocity',
    position: [0, -0.25],
    linearVelocity: [1, 0.5],
  });
  addCollider(wRise, riser, {
    density: 1,
    shape: { type: 'rectangle', halfExtents: [4, 0.25] },
  });
  const riseMove = moveCharacter(wRise, ball, [0, 0.51], [0, 0], {
    skin: 0.01,
    platformDt: 0.1,
    carryStanding: true,
  });
  expect(riseMove.translation[0]).toBeCloseTo(0.1, 10);
  expect(riseMove.translation[1]).toBeCloseTo(0.05, 10);
  expect(riseMove.hits).toHaveLength(0);

  const wDrop = createWorld({ dims: 2, gravity: [0, 0] });
  const dropper = addBody(wDrop, {
    type: 'kinematic-velocity',
    position: [0, -0.25],
    linearVelocity: [1, -0.5],
  });
  addCollider(wDrop, dropper, {
    density: 1,
    shape: { type: 'rectangle', halfExtents: [4, 0.25] },
  });
  const dropMove = moveCharacter(wDrop, ball, [0, 0.51], [0, 0], {
    skin: 0.01,
    platformDt: 0.1,
    carryStanding: true,
  });
  expect(dropMove.translation[0]).toBeCloseTo(0.1, 10);
  expect(dropMove.translation[1]).toBeCloseTo(0, 10);
  expect(dropMove.hits).toHaveLength(0);

  // Wall blocking and dynamic pushing along carried path.
  const wPush = createWorld({ dims: 2, gravity: [0, 0] });
  const belt = addBody(wPush, {
    type: 'kinematic-velocity',
    position: [0, -0.25],
    linearVelocity: [2, 0],
  });
  addCollider(wPush, belt, {
    density: 1,
    shape: { type: 'rectangle', halfExtents: [4, 0.25] },
  });
  const crate = addBody(wPush, { type: 'dynamic', position: [0.85, 0.51] });
  addCollider(wPush, crate, {
    density: 1,
    shape: { type: 'rectangle', halfExtents: [0.25, 0.25] },
  });
  const pushed = moveCharacterAndPush(
    wPush,
    ball,
    [0, 0.51],
    [0, 0],
    { skin: 0.01, platformDt: 0.1, carryStanding: true },
    { dt: 0.1, mass: 1 }
  );
  expect(pushed.translation[0]).toBeCloseTo(0.09, 5);
  expect(pushed.hits.map((h) => h.body)).toEqual([crate]);
  expect(getLinearVelocity(wPush, crate)[0]!).toBeGreaterThan(0);

  // Option validation.
  expect(() =>
    moveCharacter(wPush, ball, [0, 0.51], [0, 0], {
      carryStanding: 1 as unknown as boolean,
    })
  ).toThrow('character options');
});
