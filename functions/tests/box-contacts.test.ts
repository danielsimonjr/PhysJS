import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  checksum,
  createWasmStepper,
  decodeBoxSnapshot,
  getAngularVelocity,
  getLinearVelocity,
  getPosition,
  isSleeping,
  replayBoxRecording,
  seekFrame,
  step,
} from '../src/index';
import native from './fixtures/box-contacts.json';

function load(dims: 2 | 3, name = 'touching') {
  return readFileSync(new URL(`./fixtures/${name}.b${dims}rec`, import.meta.url));
}

for (const dims of [2, 3] as const) {
  const ref = native[`Box${dims}D`];
  it(`restores native Box${dims}D sleeping and moving contacts, rolling resistance and ongoing sensor pairs`, () => {
    const bytes = load(dims);
    const initial = decodeBoxSnapshot(bytes);
    const { world, config, bodies } = initial;
    expect(config.inverseSubstep).toBe(100);
    const [runner, sleeper] = bodies.values();
    expect(isSleeping(world, sleeper!)).toBe(true);
    expect(world.events).toEqual([]);
    expect(world.solver.touching.size).toBe(3);
    expect(world.solver.cache.size).toBe(2);
    for (const [body, sample] of [
      [runner!, ref.awake],
      [sleeper!, ref.asleep],
    ] as const) {
      const [key] = [...world.solver.touching.entries()].find(
        ([key, p]) => !key.startsWith('sensor:') && p.bodyA === body
      )!;
      const points = world.solver.cache.get(key)!;
      expect(points).toHaveLength(sample[2]!);
      const p = points[0]!;
      const reverse = sample[0]! > sample[1]!;
      const sign = reverse ? -1 : 1;
      expect(p.direction![0]).toBe(sign * sample[3]!);
      expect(p.direction![1]).toBeCloseTo(0, 8);
      expect(p.normal).toBeCloseTo(sample[6]!, 8);
      expect(p.localA![0]).toBeCloseTo(-0.5, 7);
      expect(p.localB![0]).toBeCloseTo(0.5, 7);
      if (body === runner) {
        // The runner's collider is first in PhysJS and second in the capture.
        // At normal −X the second tangent is −Y.
        expect(reverse).toBe(true);
        expect(p.tangent[1]).toBeCloseTo((dims === 2 ? -1 : 1) * sample[7]!, 8);
        expect(p.angular?.dt).toBeCloseTo(0.01, 9);
        expect(p.angular?.radius?.[2]).toBeCloseTo(-sample[8]!, 9);
      }
    }
    const before = checksum(world);
    for (const advance of [step, createWasmStepper()]) {
      const restored = structuredClone(world);
      const persisted: boolean[] = [];
      advance(restored, 0.01, { postSolve: (p) => persisted.push(p.persisted) });
      expect(persisted).toEqual([true]);
      expect(restored.events).toEqual([]);
      const replay = replayBoxRecording(bytes, { advance });
      expect(replay.world.events.map((e) => e.type)).toEqual([
        'contactEnd',
        'sensorEnd',
        'contactBegin',
        'sensorBegin',
      ]);
      for (const [index, row] of ref.frames.entries()) {
        const frame = index + 1;
        const counts = ['contactBegin', 'contactEnd', 'sensorBegin', 'sensorEnd'].map(
          (type) =>
            replay.pairEvents.filter((e) => e.frame === frame && e.event.type === type).length
        );
        expect(counts).toEqual(row.slice(0, 4));
        seekFrame(replay.world, replay.history, frame);
        const p = getPosition(replay.world, runner!),
          v = getLinearVelocity(replay.world, runner!);
        expect(Math.abs(p[0]! - row[4]!)).toBeLessThan(6e-5);
        expect(Math.abs(p[1]! - row[5]!)).toBeLessThan(6e-4);
        expect(Math.abs(v[0]! - row[6]!)).toBeLessThan(2e-8);
        expect(Math.abs(v[1]! - row[7]!)).toBeLessThan(1.1e-5);
        expect(Math.abs(getAngularVelocity(replay.world, runner!).at(-1)! - row[8]!)).toBeLessThan(
          5e-5
        );
      }
      seekFrame(replay.world, replay.history, 0);
      expect(checksum(replay.world)).toBe(before);
    }
  });
  it(`imports every normal load and the resultant friction in a native Box${dims}D face contact`, () => {
    const bytes = load(dims, 'contact-patch');
    const { world } = decodeBoxSnapshot(bytes);
    const points = [...world.solver.cache.values()][0]!;
    expect(points).toHaveLength(dims === 2 ? 2 : 4);
    for (const [i, p] of points.entries()) {
      expect(p.direction![0]).toBe(ref.patch[2]!);
      expect(p.normal).toBeCloseTo(ref.patch[i + 4]!, 8);
      expect(p.localA![0]).toBeCloseTo(0.5, 7);
      expect(p.localB![0]).toBeCloseTo(-0.5, 7);
    }
    // The second tangent for a positive X normal is negative Y.
    const y = points.reduce((sum, p) => sum - p.tangent[1], 0);
    expect(y).toBeCloseTo(ref.patch[3]!, 7);
    for (const advance of [step, createWasmStepper()]) {
      const result = replayBoxRecording(bytes, { advance });
      expect(result.pairEvents).toEqual([]);
      const [, box] = result.bodies.values();
      const position = getPosition(result.world, box!);
      expect(Math.abs(position[0]! - ref.patchFrame[0]!)).toBeLessThan(0.002);
      expect(Math.abs(position[1]! - ref.patchFrame[1]!)).toBeLessThan(0.002);
    }
  });
  it(`rejects invalid Box${dims}D contact records and drops stale sensor generations`, () => {
    // Byte offsets in touching.b{2,3}rec from the native single-precision layouts.
    const planar = dims === 2;
    const sensor = planar ? 2993 : 4149;
    function changed(offset: number, value: number, asFloat = false) {
      const bytes = load(dims);
      if (asFloat) bytes.writeFloatLE(value, offset);
      else bytes.writeInt32LE(value, offset);
      return bytes;
    }
    expect(() => decodeBoxSnapshot(changed(planar ? 2873 : 3177, 123))).toThrow('ownership');
    expect(() => decodeBoxSnapshot(changed(planar ? 5653 : 3625, 7))).toThrow('contact manifold');
    expect(() => decodeBoxSnapshot(changed(planar ? 5553 : 3585, 0, true))).toThrow(
      'contact manifold'
    );
    expect(() => decodeBoxSnapshot(changed(planar ? 5585 : 3393, -1, true))).toThrow(
      'contact impulse'
    );
    if (planar) expect(() => decodeBoxSnapshot(changed(2865, 24))).toThrow('contact solver index');
    expect(() => decodeBoxSnapshot(changed(sensor, 123))).toThrow('sensor visitor');
    const cold = load(dims);
    cold[planar ? 136 : 148]! &= ~2; // Native enableWarmStarting flag.
    const { world } = decodeBoxSnapshot(cold);
    expect(world.solver.cache.size).toBe(0);
    expect(world.solver.touching.size).toBe(3);
    step(world, 0.01);
    expect(world.events).toEqual([]);
    const stale = changed(sensor + 4, 2);
    expect(decodeBoxSnapshot(stale).world.solver.touching.size).toBe(2);
    expect(replayBoxRecording(stale).pairEvents[0]).toMatchObject({
      frame: 1,
      event: { type: 'sensorBegin' },
    });
  });
}
