import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  checksum,
  createWasmStepper,
  decodeBoxSnapshot,
  getAngularVelocity,
  getAxisLocks,
  getLinearVelocity,
  getMass,
  getPosition,
  inspectBoxRecording,
  replayBoxCommands,
  replayBoxRecording,
  restore,
  seekFrame,
  snapshot,
  step,
} from '../src/index';
import native from './fixtures/deferred-mass.json';

const stored = (index: number) => (BigInt(index) << 32n) | 1n;

// Retain the native registry and commands following an interior checkpoint.
// All shape, body and event bindings still match the initial image at frame 3.
function tail(data: Buffer, index: number) {
  const { dims, snapshotBytes } = inspectBoxRecording(data);
  const begin = (dims === 2 ? 32 : 48) + snapshotBytes;
  let offset = begin;
  while (index) {
    const header = data.readUint32LE(offset);
    offset += 4 + (header >>> 8);
    if ((header & 255) === 0x80) index--;
  }
  const remaining = Buffer.concat([data.subarray(0, begin), data.subarray(offset)]);
  if (dims === 3) remaining.writeBigUInt64LE(data.readBigUInt64LE(32) - BigInt(offset - begin), 32);
  return remaining;
}

for (const dims of [2, 3] as const) {
  const name = `Box${dims}D` as const;
  const bytes = readFileSync(new URL(`./fixtures/deferred-mass.b${dims}rec`, import.meta.url));
  const start = dims === 2 ? 32 : 48;

  it(`preserves ${name} deferred shape insertion, including a body with no previous mass`, () => {
    const image = decodeBoxSnapshot(bytes);
    const { world, bodies, shapes, pendingMass, inactiveGravityScales, pendingWorldInertia } =
      image;
    const first = bodies.get(stored(1))!;
    const stale = bodies.get(stored(2))!;
    const empty = bodies.get(stored(3))!;
    const point = bodies.get(stored(4))!;
    expect([...pendingMass]).toEqual([1, 2, 3].map((i) => shapes.get(stored(i))!));
    expect(getMass(world, first)).toBe(Infinity);
    expect(getMass(world, stale)).toBeCloseTo(dims === 2 ? Math.PI / 2 : Math.PI / 3, 6);
    expect(getMass(world, empty)).toBe(Infinity);
    expect(getMass(world, point)).toBe(3);
    expect(world.bodies.fields.inverseMass[0]).toBe(0);
    expect(world.bodies.fields.inverseInertia[11]).toBe(0);
    expect(world.bodies.fields.gravityScale[0]).toBe(0);
    expect(world.bodies.fields.gravityScale[2]).toBe(0);
    expect([...inactiveGravityScales]).toEqual([
      [first, 0.5],
      [empty, 2],
    ]);
    if (dims === 2) {
      // Measured native flags of the first three bodies at image offsets
      // 849, 953 and 1057. Bit 10 is b2_dirtyMass only in the planar format.
      expect([0, 1, 2].map((i) => !!(bytes.readUInt32LE(start + 849 + 104 * i) & 0x400))).toEqual([
        true,
        true,
        false,
      ]);
      expect(pendingWorldInertia.size).toBe(0);
    } else {
      expect(pendingWorldInertia.get(point)![8]!).toBeCloseTo(30 / Math.PI, 5);
    }
  });

  it(`matches eight ${name} steps across dormant loads, damping, density changes and refits`, () => {
    for (const advance of [step, createWasmStepper()]) {
      const result = replayBoxRecording(bytes, { advance });
      const { world, bodies, history, massHistory } = result;
      const tracked = [1, 2, 3, 4].map((i) => bodies.get(stored(i))!);
      const empty = tracked[2]!;
      expect(history.frames.length).toBe(native[name].length);
      for (const [i, row] of native[name].entries()) {
        seekFrame(world, history, i);
        const binding = massHistory.get(i)!;
        expect(binding.bodyFrames).toEqual(result.bodyFrameHistory.get(i)!);
        expect(binding.inactiveGravityScales.get(empty)).toBe(
          [2, 2, 1.5, 1.5, undefined, 1.5, undefined, -0.5, undefined][i]
        );
        if (i === 3)
          expect([...binding.pendingMass]).toEqual([
            decodeBoxSnapshot(bytes).shapes.get(stored(4))!,
          ]);
        if (i === 7) expect(binding.inactiveGravityScales.get(bodies.get(stored(5))!)).toBe(0.25);
        if (i > 0) expect(binding.pendingWorldInertia.size).toBe(0);
        for (const [k, b] of tracked.entries()) {
          const actual = [
            ...getPosition(world, b).slice(0, 2),
            ...getLinearVelocity(world, b).slice(0, 2),
            getAngularVelocity(world, b).at(-1)!,
          ];
          actual.forEach((x, j) =>
            expect(Math.abs(x - row[6 * k + j]!)).toBeLessThan(j < 2 ? 4e-6 : j < 4 ? 2e-7 : 2.5e-6)
          );
          const mass = row[6 * k + 5]!;
          if (mass === 0) expect(getMass(world, b)).toBe(Infinity);
          else expect(Math.abs(getMass(world, b) - mass)).toBeLessThan(1e-7);
        }
        for (const [field, values] of Object.entries(world.bodies.fields)) {
          expect(values.some(Number.isNaN), field).toBe(false);
          if (field !== 'mass' && field !== 'inertia')
            expect(values.every(Number.isFinite), field).toBe(true);
        }
      }
      expect(getAxisLocks(world, empty).rotation).toBe(true);
      expect(result.inactiveGravityScales.size).toBe(0);
      expect(result.pendingMass.size).toBe(0);
    }
  });

  it(`resumes ${name} from a deferred-density checkpoint on both steppers`, () => {
    const initial = decodeBoxSnapshot(bytes);
    const original = checksum(initial.world);
    const expected = replayBoxCommands(bytes, initial.world, initial);
    const final = checksum(expected.world);
    seekFrame(expected.world, expected.history, 3);
    const saved = snapshot(expected.world);
    const bindings = structuredClone(expected.massHistory.get(3)!);
    const commands = tail(bytes, 3);
    for (const advance of [step, createWasmStepper()]) {
      const restored = structuredClone(initial.world);
      restore(restored, saved);
      const playback = replayBoxCommands(commands, restored, {
        ...initial,
        ...bindings,
        advance,
        capacity: 2,
      });
      expect(checksum(playback.world)).toBe(final);
      expect([...playback.massHistory.keys()]).toEqual([4, 5]);
      expect([...playback.bodyFrameHistory.keys()]).toEqual([4, 5]);
      expect(checksum(restored)).toBe(checksum(expected.world));
    }
    expect(checksum(initial.world)).toBe(original);
  });

  it(`rejects inconsistent ${name} inverse data and invalid replay bindings without mutation`, () => {
    const initial = decodeBoxSnapshot(bytes);
    const before = checksum(initial.world);
    const zero = initial.bodies.get(stored(1))!;
    const finite = initial.bodies.get(stored(2))!;
    for (const [offset, error] of [
      [dims === 2 ? 281 : 313, 'dynamic mass'],
      [dims === 2 ? 285 : 317, 'zero inertia'],
    ] as const) {
      const bad = Buffer.from(bytes);
      bad.writeFloatLE(1, start + offset);
      expect(() => decodeBoxSnapshot(bad)).toThrow(error);
    }
    for (const [body, value] of [
      [zero, NaN],
      [finite, 1],
    ] as const) {
      expect(() =>
        replayBoxCommands(bytes, initial.world, {
          ...initial,
          inactiveGravityScales: new Map([[body, value]]),
        })
      ).toThrow('inactive Box gravity');
    }
    expect(() =>
      replayBoxCommands(bytes, initial.world, {
        ...initial,
        pendingWorldInertia: new Map([[zero, [Infinity]]]),
      })
    ).toThrow('world inverse inertia');
    if (dims === 3) {
      const bad = Buffer.from(bytes);
      bad.writeFloatLE(-1, start + 353); // First inverse-world diagonal on body one.
      expect(() => decodeBoxSnapshot(bad)).toThrow('world inverse inertia');
    }
    expect(checksum(initial.world)).toBe(before);
  });
}
