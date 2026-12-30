import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  replayBoxCommands,
  snapshot,
  restore,
  checksum,
  createWasmStepper,
  decodeBoxSnapshot,
  getAngularVelocity,
  getLinearVelocity,
  getPosition,
  replayBoxRecording,
  seekFrame,
  step,
} from '../src/index';
import { nativeMass } from '../src/box-mass';
import samples from './fixtures/singular-inertia.json';
import rotors from './fixtures/spin-only.json';
import timings from './fixtures/cached-inertia.json';
import { commandsAfterFrame } from './box-frame';

const bytes = readFileSync(new URL('./fixtures/singular-inertia.b3rec', import.meta.url));

it('replays rank-one and rank-two inertia across a hot mass override and a geometric rebuild', () => {
  const initial = decodeBoxSnapshot(bytes);
  expect(initial.pendingWorldInertia.size).toBe(3);
  const results = [];
  for (const advance of [step, createWasmStepper()]) {
    const { world, history, bodies } = replayBoxRecording(bytes, { advance });
    expect(history.frames.length).toBe(samples.length);
    const list = Array.from(bodies.values());
    const errors = [0, 0, 0];
    expect(list).toHaveLength(3);
    for (const [k, frame] of samples.entries()) {
      seekFrame(world, history, k);
      list.forEach((body, i) => {
        const values = [
          ...getPosition(world, body),
          ...getLinearVelocity(world, body),
          ...getAngularVelocity(world, body),
        ];
        for (let j = 0; j < 9; j++) {
          const c = Math.floor(j / 3);
          errors[c] = Math.max(errors[c]!, Math.abs(values[j]! - frame[i]![j]!));
        }
      });
    }

    expect(errors[0]).toBeLessThan(4e-7);
    expect(errors[1]).toBeLessThan(1e-8);
    expect(errors[2]).toBeLessThan(7e-8);
    results.push(checksum(world));
  }
  expect(results[0]).toBe(results[1]);
});

it('rejects indefinite tensors and keeps small resolvable positive principal moments', () => {
  expect(() => nativeMass([0, 0, 0], [1, 2, 0, 2, 1, 0, 0, 0, 0])).toThrow(/negative/);
  expect(nativeMass([0, 0, 0], [1, 0, 0, 0, 1e-7, 0, 0, 0, 2]).inertia).toEqual([1, 1e-7, 2]);
});

it('uses cached world inverse inertia for a joint and a contact until the transform or frame refresh', () => {
  const recording = readFileSync(new URL('./fixtures/cached-inertia.b3rec', import.meta.url));
  for (const advance of [step, createWasmStepper()]) {
    const result = replayBoxRecording(recording, { advance });
    const { world, bodies, history, massHistory } = result;
    expect(massHistory.get(1)!.pendingWorldInertia.size).toBe(0);
    const moving = Array.from(bodies.values()).filter((_, i) => i % 2 === 1);
    expect(moving).toHaveLength(4);
    for (const [j, frame] of timings.entries()) {
      seekFrame(world, history, j + 1);
      for (const [i, h] of moving.entries()) {
        const measured = [getLinearVelocity(world, h)[0]!, getAngularVelocity(world, h)[2]!];
        measured.forEach((x, k) =>
          expect(Math.abs(x - frame[i]![k]!)).toBeLessThan(k === 0 ? 1.2e-6 : 4e-7)
        );
      }
    }
  }
});

it('restores a singular interval and rejects inconsistent local inverse data', () => {
  const image = decodeBoxSnapshot(bytes);
  const expected = replayBoxCommands(bytes, image.world, image);
  const final = checksum(expected.world);
  seekFrame(expected.world, expected.history, 2);
  const w = structuredClone(image.world);
  restore(w, snapshot(expected.world));
  const suffix = replayBoxCommands(commandsAfterFrame(bytes, 2), w, {
    ...image,
    ...expected.massHistory.get(2)!,
    advance: createWasmStepper(),
  });
  expect(checksum(suffix.world)).toBe(final);
  const bad = Buffer.from(bytes);
  // First local inverse moment in the 0.1.0 float layout.
  bad.writeFloatLE(1, 48 + 317);
  expect(() => decodeBoxSnapshot(bad)).toThrow(/zero inertia/);
});

it('honours the native float inverse cutoff even for a well-conditioned tensor', () => {
  for (const value of [1e-12, 2e-12, 3e-12, 1e-11]) {
    const x = Math.fround(value);
    const result = nativeMass([0, 0, 0], [x, 0, 0, 0, x, 0, 0, 0, x]);
    expect(result.inertia).toEqual(value < 3e-12 ? [0, 0, 0] : [x, x, x]);
  }
});

it('couples angular motion through a contact and a joint when inverse translational mass is zero', () => {
  const recording = readFileSync(new URL('./fixtures/spin-only.b3rec', import.meta.url));
  for (const advance of [step, createWasmStepper()]) {
    const { world, bodies, history } = replayBoxRecording(recording, { advance });
    const moving = Array.from(bodies.values()).filter((_, i) => i % 2 === 1);
    expect(moving).toHaveLength(4);
    for (const [j, frame] of rotors.entries()) {
      seekFrame(world, history, j + 1);
      for (const [i, h] of moving.entries()) {
        expect(getLinearVelocity(world, h)[0]).toBe(frame[i]![0]);
        expect(Math.abs(getAngularVelocity(world, h)[2]! - frame[i]![1]!)).toBeLessThan(5e-5);
      }
    }
  }
});
