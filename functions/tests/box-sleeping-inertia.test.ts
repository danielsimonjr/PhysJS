import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  checksum,
  createWasmStepper,
  decodeBoxSnapshot,
  getAngularVelocity,
  getBodyMassProperties,
  getLinearVelocity,
  getPosition,
  isSleeping,
  replayBoxCommands,
  restore,
  seekFrame,
  setMassProperties,
  sleepBody,
  snapshot,
  step,
} from '../src/index';
import { commandsAfterFrame } from './box-frame';

// Native Box2D 3.2.0 and Box3D 0.1.0, zero gravity. A sleeping 2 kg ball
// has moment 0.5 on each axis, refreshed by SetTransform before capture.
// Override to 2, shift only the planar COM up 0.25 m and step for 10 ms.
// Both native bodies stay asleep. A waking +X impulse of 1 N s at COM + Y
// then produces -0.5 rad/s in 2D and -2 rad/s in 3D after another 10 ms.
for (const dims of [2, 3] as const) {
  it(`retains Box${dims}D sleep through a mass edit and wakes with the native inverse inertia`, () => {
    const bytes = readFileSync(new URL(`./fixtures/sleeping-inertia.b${dims}rec`, import.meta.url));
    const image = decodeBoxSnapshot(bytes);
    const [body] = image.bodies.values();
    const b = body!;
    expect(isSleeping(image.world, b)).toBe(true);
    const checksums = [];
    for (const advance of [step, createWasmStepper()]) {
      const { world, history, massHistory } = replayBoxCommands(bytes, image.world, {
        ...image,
        advance,
      });
      const final = checksum(world);
      checksums.push(final);
      expect(isSleeping(world, b)).toBe(false);
      expect(getLinearVelocity(world, b)[0]).toBeCloseTo(0.5, 7);
      expect(getAngularVelocity(world, b).at(-1)).toBeCloseTo(dims === 3 ? -2 : -0.5, 7);
      expect(massHistory.get(2)!.pendingWorldInertia.size).toBe(0);
      expect(world.events.filter((e) => e.type === 'wake')).toHaveLength(1);

      seekFrame(world, history, 1);
      expect(isSleeping(world, b)).toBe(true);
      expect(world.events.some((e) => e.type === 'wake')).toBe(false);
      expect(getPosition(world, b)[1]).toBe(dims === 3 ? 0 : 0.25);
      const state = massHistory.get(1)!;
      if (dims === 3) expect(state.pendingWorldInertia.get(b)).toEqual([2, 0, 0, 0, 2, 0, 0, 0, 2]);
      else expect(state.pendingWorldInertia.size).toBe(0);

      const resumed = structuredClone(image.world);
      restore(resumed, snapshot(world));
      const suffix = replayBoxCommands(commandsAfterFrame(bytes, 1), resumed, {
        ...image,
        ...state,
        advance,
      });
      expect(checksum(suffix.world)).toBe(final);
    }
    expect(checksums[0]).toBe(checksums[1]);
  });
}

it('drops the raw inertia tensor that a recorded mass command replaces', () => {
  const bytes = readFileSync(new URL('./fixtures/sleeping-inertia.b3rec', import.meta.url));
  const image = decodeBoxSnapshot(bytes);
  const [body] = image.bodies.values();
  const b = body!;
  // The same 0.5 kg m^2 moments as the image, supplied as a full tensor.
  setMassProperties(image.world, b, 2, [0.5, 0, 0, 0, 0.5, 0, 0, 0, 0.5]);
  sleepBody(image.world, b);
  for (const advance of [step, createWasmStepper()]) {
    const { world, history } = replayBoxCommands(bytes, image.world, { ...image, advance });
    const after = getBodyMassProperties(world, b);
    expect(after.principalInertia).toEqual([2, 2, 2]);
    expect('rawInertiaTensor' in after).toBe(false);
    seekFrame(world, history, 0);
    expect(getBodyMassProperties(world, b).rawInertiaTensor?.[0]).toEqual([0.5, 0, 0]);
  }
  expect(getBodyMassProperties(image.world, b).rawInertiaTensor).toBeDefined();
});
