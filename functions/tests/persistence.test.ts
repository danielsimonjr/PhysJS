import { expect, it } from 'bun:test';
import {
  addBody,
  addCollider,
  createWorld,
  step,
  snapshot,
  restore,
  checksum,
  setPosition,
  createWasmStepper,
} from '../src/index';

it('matches points on a translating platform in both body frames and replays its cache', () => {
  for (const advance of [step, createWasmStepper()]) {
    const w = createWorld({ dims: 2, gravity: [0, -10] });
    const platform = addBody(w, {
      type: 'kinematic-velocity',
      position: [0, -1],
      linearVelocity: [20, 0],
    });
    addCollider(w, platform, { shape: { type: 'rectangle', halfExtents: [2, 1] }, density: 1 });
    const b = addBody(w, { type: 'dynamic', position: [0, 0.5], linearVelocity: [20, 0] });
    addCollider(w, b, { shape: { type: 'circle', radius: 0.5 }, density: 1 });
    const tick = () => {
      const matches: boolean[] = [];
      advance(w, 0.01, {
        postSolve: (p) => {
          matches.push(p.persisted);
        },
      });
      return matches;
    };
    expect(tick()).toEqual([false]);
    const initial = snapshot(w);
    expect(tick()).toEqual([true]);
    const next = checksum(w);
    restore(w, initial);
    expect(tick()).toEqual([true]);
    expect(checksum(w)).toBe(next);
    // World-space point now coincides with the old point but has slipped along the belt.
    setPosition(w, b, [0.2, 0.5]);
    expect(tick()).toEqual([false]);
  }
});

it('matches each old point at most once on a short contact face', () => {
  const w = createWorld({ dims: 2, gravity: [0, -10] });
  const ground = addBody(w, { type: 'static', position: [0, -1] });
  addCollider(w, ground, { shape: { type: 'rectangle', halfExtents: [1, 1] }, density: 1 });
  const b = addBody(w, { type: 'dynamic', position: [0, 0.01] });
  addCollider(w, b, { shape: { type: 'rectangle', halfExtents: [0.01, 0.01] }, density: 1 });
  step(w, 0.001);
  const cache = [...w.solver.cache.values()][0]!;
  expect(cache).toHaveLength(2);
  cache.pop();
  const persistent: boolean[] = [];
  step(w, 0.001, {
    postSolve: (p) => {
      persistent.push(p.persisted);
    },
  });
  expect(persistent.filter(Boolean)).toHaveLength(1);
});
