import { expect, it } from 'bun:test';
import {
  addBody,
  addCollider,
  createWorld,
  getAngularVelocity,
  getLinearVelocity,
  moveCharacter,
  setAxisLocks,
  solveCharacterCollisionImpulses,
  checksum,
  setMassProperties,
  type World,
} from '../src/index';

const circle = { type: 'circle', radius: 0.25 } as const;
const stair = { autostep: { maxHeight: 0.4, minWidth: 0.35 } };
function box(w: World, p: number[], half: number[], dynamic = false) {
  const b = addBody(w, { type: dynamic ? 'dynamic' : 'static', position: p });
  addCollider(w, b, {
    density: 1,
    shape:
      w.dims === 2 ? { type: 'rectangle', halfExtents: half } : { type: 'box', halfExtents: half },
  });
  return b;
}
function scene(width = 2, height = 0.3, dynamic = false) {
  const w = createWorld({ dims: 2 });
  box(w, [0, -1], [5, 1]);
  const b = box(w, [1 + width / 2, height / 2], [width / 2, height / 2], dynamic);
  return { w, b };
}
const walk = (w: World) => moveCharacter(w, circle, [0, 0.251], [1.75, 0], stair);

it('steps up a supported tread and consumes only the requested forward movement', () => {
  const { w } = scene();
  const before = checksum(w);
  const result = walk(w);
  expect(result.position[0]).toBeCloseTo(1.75, 6);
  expect(result.position[1]).toBeCloseTo(0.551, 6);
  expect(result.grounded).toBe(true);
  expect(checksum(w)).toBe(before);
  const small = moveCharacter(w, circle, [0, 0.251], [0.8, 0], stair);
  expect(small.position[0]).toBeCloseTo(0.8, 6);
  expect(small.position[1]).toBeCloseTo(0.551, 6);
});

it('checks headroom, support, tread depth, motion type and rise before climbing', () => {
  const { w } = scene();
  box(w, [0, 0.8], [2, 0.1]);
  for (const world of [w, scene(0.15).w, scene(2, 0.6).w, scene(2, 0.3, true).w])
    expect(walk(world).position[0]).toBeLessThan(0.76);
  const dynamic = scene(2, 0.3, true).w;
  const climb = moveCharacter(dynamic, circle, [0, 0.251], [1.75, 0], {
    autostep: { ...stair.autostep, includeDynamicBodies: true },
  });
  expect(climb.position[1]).toBeCloseTo(0.551, 6);
  expect(moveCharacter(scene().w, circle, [0, 0.29], [1.75, 0], stair).position[0]).toBeLessThan(
    0.76
  );
  expect(() =>
    moveCharacter(w, circle, [0, 1], [1, 0], { autostep: { maxHeight: -1, minWidth: 1 } })
  ).toThrow();
});

it('supports a 3D character with a custom up axis and multiple stairs', () => {
  const w = createWorld({ dims: 3 });
  box(w, [0, 0, -1], [5, 5, 1]);
  box(w, [1.5, 0, 0.15], [0.5, 1, 0.15]);
  box(w, [2.5, 0, 0.3], [0.5, 1, 0.3]);
  const move = moveCharacter(w, { type: 'sphere', radius: 0.25 }, [0, 0, 0.251], [2.5, 0, 0], {
    ...stair,
    up: [0, 0, 1],
  });
  expect(move.position[0]).toBeCloseTo(2.5, 5);
  expect(move.position[2]).toBeCloseTo(0.851, 5);
  expect(move.grounded).toBe(true);
});

it('transfers finite momentum at the witness point and respects inertia and locks', () => {
  for (const rotation of [true, false]) {
    const w = createWorld({ dims: 2 });
    const b = box(w, [2, 0], [0.1, 1], true);
    setMassProperties(w, b, 2, [1]);
    setAxisLocks(w, b, { rotation });
    const move = moveCharacter(w, circle, [0, 0.5], [3, 0]);
    const v = solveCharacterCollisionImpulses(w, move, [3, 0], 1);
    const j = 3 / (1 + 0.5 + (rotation ? 0 : 0.25));
    expect(getLinearVelocity(w, b)[0]).toBeCloseTo(j / 2, 6);
    expect(getAngularVelocity(w, b)[0]).toBeCloseTo(rotation ? 0 : -j / 2, 6);
    expect(v[0]).toBeCloseTo(3 - j, 6);
    const after = checksum(w);
    solveCharacterCollisionImpulses(w, move, [-1, 0], 1);
    expect(checksum(w)).toBe(after);
    expect(() => solveCharacterCollisionImpulses(w, move, [1, 0], 0)).toThrow();
  }
});
