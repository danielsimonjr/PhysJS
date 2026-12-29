import { expect, it } from 'bun:test';
import {
  addBody,
  addCollider,
  createWorld,
  step,
  createWasmStepper,
  setPosition,
  setRotation,
  setColliderEnabled,
  setSensor,
  setCollisionGroups,
  restore,
  snapshot,
  checksum,
  findContacts,
  drainEvents,
  type StepProfile,
} from '../src/index';

function setup() {
  const world = createWorld({ dims: 3, gravity: [0, 0, 0], solver: { recycleContacts: true } });
  const floor = addBody(world, { type: 'static', position: [0, -1, 0] });
  addCollider(world, floor, { shape: { type: 'box', halfExtents: [5, 1, 5] }, density: 1 });
  const body = addBody(world, { type: 'dynamic', position: [0, 0.5, 0] });
  const h = addCollider(world, body, { shape: { type: 'sphere', radius: 0.5 }, density: 1 });
  return { world, body, h };
}

it('recycles exact poses across a snapshot and recomputes after either pose changes', () => {
  for (const advance of [step, createWasmStepper()]) {
    const { world, body } = setup();
    const tick = () => {
      const profiles: StepProfile[] = [];
      advance(world, 0.01, {
        profile: (p) => {
          profiles.push(p);
        },
      });
      expect(profiles).toHaveLength(1);
      const profile = profiles[0]!;
      expect(
        [profile.collisionMs, profile.preparationMs, profile.solveMs, profile.integrationMs].every(
          (x) => x >= 0 && Number.isFinite(x)
        )
      ).toBe(true);
      return profile;
    };
    expect(tick()).toMatchObject({
      candidatePairs: 1,
      recycledManifolds: 0,
      solvedPoints: 1,
      persistedPoints: 0,
      rows: 3,
      islands: 1,
      jobs: 0,
    });
    const saved = snapshot(world);
    const m = findContacts(world)[0]!;
    (m.normal as unknown as number[])[1] = -1;
    expect(tick()).toMatchObject({ recycledManifolds: 1, persistedPoints: 1 });
    const after = checksum(world);
    restore(world, saved);
    advance(world, 0.01);
    expect(checksum(world)).toBe(after);
    setPosition(world, body, [0.1, 0.5, 0]);
    expect(tick().recycledManifolds).toBe(0);
    setRotation(world, body, [0, 1, 0, 0]);
    expect(tick().recycledManifolds).toBe(0);
    expect(tick().recycledManifolds).toBe(1);
    setPosition(world, body, [0, 2, 0]);
    expect(tick()).toMatchObject({ candidatePairs: 0, solvedPoints: 0, islands: 0 });
    expect(world.solver.manifolds?.size).toBe(0);
  }
});

it('reevaluates masks, filtering, sensors and events on recycled contact geometry', () => {
  const { world, h } = setup();
  const data: StepProfile[] = [];
  const profile = (p: StepProfile) => {
    data.push(p);
  };
  step(world, 0.01, { profile });
  expect(drainEvents(world).map((e) => e.type)).toEqual(['contactBegin']);
  step(world, 0.01, { profile, filter: () => false });
  expect(data.at(-1)).toMatchObject({ recycledManifolds: 1, solvedPoints: 0 });
  expect(drainEvents(world).map((e) => e.type)).toEqual(['contactEnd']);
  setSensor(world, h, true);
  step(world, 0.01, { profile });
  expect(drainEvents(world).map((e) => e.type)).toEqual(['sensorBegin']);
  expect(data.at(-1)).toMatchObject({ recycledManifolds: 1, solvedPoints: 0 });
  setColliderEnabled(world, h, false);
  step(world, 0.01, { profile });
  expect(drainEvents(world).map((e) => e.type)).toEqual(['sensorEnd']);
  expect(data.at(-1)).toMatchObject({ recycledManifolds: 0, candidatePairs: 0 });
  setColliderEnabled(world, h, true);
  setCollisionGroups(world, h, { membership: 1, filter: 0 });
  step(world, 0.01, { profile });
  expect(data.at(-1)).toMatchObject({ recycledManifolds: 0, candidatePairs: 0 });
});
