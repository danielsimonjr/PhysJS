import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  createWorld,
  addBody,
  addCollider,
  moveCharacterAndPush,
  characterContactPatches,
  moveCharacter,
  getLinearVelocity,
  getAngularVelocity,
  getPosition,
  sleepBody,
  checksum,
  drainEvents,
  snapshot,
  restore,
  step,
  createWasmStepper,
  type ShapeDescriptor,
} from '../src/index';

const load = (name: string) =>
  readFileSync(new URL('./fixtures/' + name, import.meta.url), 'utf8')
    .trim()
    .split('\n')
    .slice(1)
    .map((l) => l.split(',').map(Number));
for (const axes of [false, true]) {
  const rows = load(axes ? 'rapier-push-axes.csv' : 'rapier-push.csv');
  it(
    axes
      ? 'checks corner order on every signed box face'
      : 'checks near and distant neighbours in 576 Rapier impulse solves',
    () => {
      expect(rows.length).toBe(axes ? 160 : 576);
      for (const row of rows) {
        const r = axes ? row : [row[0]!, 0, 1, ...row.slice(1)];
        const dims = r[0] === 2 ? 2 : 3,
          axis = r[1]!,
          sign = r[2]!,
          kind = r[3]!,
          dt = r[4]!,
          mass = r[5]!,
          off = r[6]!,
          speed = r[7]!,
          delta = r[8]!,
          near = r[9]!;
        const flat = dims === 2,
          p = (x: number, y: number, z: number) => [x, y, z].slice(0, dims);
        const rot = (x: number, y: number, z: number, mirror = true) =>
          Array.from(
            { length: dims },
            (_, i) => [x * (mirror ? sign : 1), y, z][(i + dims - axis) % dims]!
          );
        const world = createWorld({ dims, gravity: p(0, 0, 0) });
        const target = addBody(world, {
          type: 'dynamic',
          position: rot(1.6, -off, off),
          linearVelocity: rot(speed, 0, 0),
          angularVelocity: flat ? [off] : rot(0, off, off),
          mass: 2,
          inertia: flat ? [3] : [3, 3, 3],
        });
        const box = (halfExtents: number[]): ShapeDescriptor =>
          flat ? { type: 'rectangle', halfExtents } : { type: 'box', halfExtents };
        const ball = (radius: number): ShapeDescriptor =>
          flat ? { type: 'circle', radius } : { type: 'sphere', radius };
        addCollider(world, target, {
          shape: box(rot(0.2, 1, 1, false)),
          offset: rot(0, off, -off),
          density: 1,
          contributesMass: false,
        });
        const neighbor = addBody(world, {
          type: 'dynamic',
          position: axes ? p(5, 5, 5) : p(0.89, near ? 0.83 : 1.1, 0),
          linearVelocity: p(0, -2, 0),
          mass: 4,
          inertia: flat ? [3] : [3, 3, 3],
        });
        addCollider(world, neighbor, { shape: ball(0.3), density: 1, contributesMass: false });
        const move = moveCharacterAndPush(
          world,
          kind ? box(p(0.5, 0.5, 0.5)) : ball(0.5),
          p(0, 0, 0),
          rot(delta, 0, 0),
          { mass, dt, normalNudge: 0.0001, skin: 0.01, maxSlides: 20 }
        );
        const pad = (x: readonly number[]) => (flat ? [...x, 0] : x);
        const result = [...pad(move.translation), move.hits.length];
        for (const body of [target, neighbor])
          result.push(
            ...pad(getLinearVelocity(world, body)),
            ...(flat ? [0, 0] : []),
            ...getAngularVelocity(world, body)
          );
        const err = result.map((x, i) => Math.abs(x - r[10 + i]!));
        expect(err[3]).toBe(0);
        expect(Math.max(...err.slice(0, 3))).toBeLessThan(0.00003);
        expect(Math.max(...err.slice(4, 7))).toBeLessThan(0.000006);
        expect(Math.max(...err.slice(7, 10))).toBeLessThan(0.000002);
        expect(Math.max(...err.slice(10))).toBeLessThan(0.001);
      }
    }
  );
}

const ball = { type: 'circle', radius: 0.5 } as const;
const start = [0, 0],
  delta = [1.1, 0],
  opts = { dt: 0.02, mass: 1, skin: 0.01 };
function scene() {
  const w = createWorld({ dims: 2, gravity: [0, 0] });
  const b = addBody(w, { type: 'dynamic', mass: 2, inertia: [3], position: [1.6, 0] });
  addCollider(w, b, {
    shape: { type: 'rectangle', halfExtents: [0.2, 1] },
    density: 1,
    contributesMass: false,
  });
  sleepBody(w, b);
  drainEvents(w);
  return { w, b };
}
it('applies only the blocked normal motion, waking once, with cross-stepper replay', () => {
  const { w, b } = scene();
  const before = snapshot(w);
  const proposed = moveCharacter(w, ball, start, delta, opts);
  const push = moveCharacterAndPush(w, ball, start, delta, opts);
  expect(push.translation).toEqual(proposed.translation);
  expect(getPosition(w, b)).toEqual([1.6, 0]);
  expect(push.pushes).toHaveLength(1);
  expect(push.pushes[0]!.impulse[0]).toBeCloseTo(7, 10);
  expect(push.pushes[0]!.point[0]).toBeCloseTo(1.4, 10);
  expect(drainEvents(w).map((e) => e.type)).toEqual(['wake']);
  step(w, 0.02);
  const end = checksum(w);
  restore(w, before);
  moveCharacterAndPush(w, ball, start, delta, opts);
  drainEvents(w);
  createWasmStepper()(w, 0.02);
  expect(checksum(w)).toBe(end);
});
it('keeps filtered bodies, sensors and invalid steps out of the impulse batch', () => {
  const { w, b } = scene();
  const sensor = addBody(w, { type: 'dynamic', mass: 1, position: [1.4, 0] });
  addCollider(w, sensor, { shape: ball, density: 1, contributesMass: false, sensor: true });
  const initial = checksum(w);
  expect(moveCharacterAndPush(w, ball, start, delta, { ...opts, excludeBody: b }).pushes).toEqual(
    []
  );
  for (const patch of [
    { mass: NaN },
    { mass: -1 },
    { dt: 0 },
    { dt: Number.MIN_VALUE },
    { pushPrediction: -1 },
  ])
    expect(() => moveCharacterAndPush(w, ball, start, delta, { ...opts, ...patch })).toThrow();
  expect(() => characterContactPatches(w, ball, start, {}, -1)).toThrow();
  expect(checksum(w)).toBe(initial);
});
it('never publishes a partial wake or impulse on overflow', () => {
  const { w } = scene();
  // First body accepts a large velocity. The second has enough mass to overflow the impulse.
  const heavy = addBody(w, { type: 'dynamic', mass: 200, inertia: [3], position: [1.6, 0] });
  addCollider(w, heavy, {
    shape: { type: 'rectangle', halfExtents: [0.2, 1] },
    density: 1,
    contributesMass: false,
  });
  const initial = checksum(w);
  expect(() =>
    moveCharacterAndPush(w, ball, start, delta, { ...opts, mass: 200, dt: 1e-307 })
  ).toThrow();
  expect(checksum(w)).toBe(initial);
});
