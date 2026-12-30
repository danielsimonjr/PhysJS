import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import samples from './fixtures/box-frames.json';
import {
  addBody,
  addCollider,
  checksum,
  createWasmStepper,
  createWorld,
  getLinearVelocity,
  getAngularVelocity,
  getAxisLocks,
  drainEvents,
  getPosition,
  inspectBoxRecording,
  isBodyContactRecyclingEnabled,
  replayBoxCommands,
  seekFrame,
  step,
  type BodyHandle,
} from '../src/index';

function load(dims: 2 | 3, mode = 'capture') {
  return readFileSync(new URL(`./fixtures/${mode}.b${dims}rec`, import.meta.url));
}

for (const dims of [2, 3] as const) {
  const fixture = samples[dims];
  const nativeId = BigInt(fixture.id);
  for (const mode of ['capture', 'bound']) {
    it(`replays native Box${dims}D ${mode} commands with both steppers`, () => {
      const data = load(dims, mode);
      const initial = createWorld({ dims, solver: { sleeping: false } });
      const bodies = new Map<bigint, BodyHandle>();
      if (mode === 'bound') {
        const ball = addBody(initial, {
          type: 'dynamic',
          linearVelocity: [1, 0, 0].slice(0, dims),
        });
        addCollider(initial, ball, {
          shape: { type: dims === 2 ? 'circle' : 'sphere', radius: 0.5 },
          density: 2,
        });
        bodies.set(nativeId, ball);
      }
      const before = checksum(initial);
      const info = inspectBoxRecording(data);
      expect(info.dims).toBe(dims);
      expect(info.frames).toBe(5);
      expect(info.snapshotBytes).toBeGreaterThan(0);
      expect(info.operations.get(0x80)).toBe(5);
      expect(info.operations.has(0x10)).toBe(mode === 'capture');
      expect(info.operations.has(0x40)).toBe(mode === 'capture');
      const checksums = [];
      for (const advance of [step, createWasmStepper()]) {
        const result = replayBoxCommands(data, initial, { bodies, advance });
        expect(result.hashes).toHaveLength(6);
        expect(result.history.frames.length).toBe(6);
        const id = result.bodies.get(nativeId)!;
        expect(isBodyContactRecyclingEnabled(result.world, id)).toBe(false);
        expect(result.world.steps).toBe(10);
        checksums.push(checksum(result.world));
        for (const [i, expected] of fixture.samples.entries()) {
          seekFrame(result.world, result.history, i + 1);
          const x = getPosition(result.world, id);
          const v = getLinearVelocity(result.world, id);
          for (const axis of [0, 1]) {
            expect(Math.abs(x[axis]! - expected[axis]!)).toBeLessThan(3e-8);
            expect(Math.abs(v[axis]! - expected[axis + 2]!)).toBeLessThan(2e-7);
          }
          if (dims === 3) {
            expect(x[2]).toBe(0);
            expect(v[2]).toBe(0);
          }
        }
        expect(checksum(initial)).toBe(before);
      }
      expect(checksums[0]).toBe(checksums[1]);
    });
  }
  it(`handles sliced buffers and rejects missing bindings and invalid Box${dims}D commands atomically`, () => {
    const initial = createWorld({ dims });
    const before = checksum(initial);
    const data = load(dims);
    const array = new Uint8Array(data.length + 16);
    array.set(data, 8);
    const view = array.subarray(8, -8);
    const parsed = inspectBoxRecording(view);
    const result = replayBoxCommands(view, initial, { capacity: 2 });
    expect(result.history.frames.map((x) => x.index)).toEqual([4, 5]);
    expect(() => replayBoxCommands(load(dims, 'bound'), initial)).toThrow('unbound');
    expect(() => replayBoxCommands(view.subarray(0, view.length - 2), initial)).toThrow();
    expect(() => replayBoxCommands(view, createWorld({ dims: dims === 2 ? 3 : 2 }))).toThrow(
      'dimension'
    );
    const begin = parsed.snapshotBytes + (dims === 2 ? 32 : 48);
    const bad = view.slice();
    bad[begin + 16] = 0x07;
    expect(() => replayBoxCommands(bad, initial)).toThrow('opcode 0x7');
    const badSize = view.slice();
    badSize[begin + 3] = 255;
    expect(() => inspectBoxRecording(badSize)).toThrow('truncated');
    const unknown = view.slice();
    unknown[4] = 77;
    expect(() => inspectBoxRecording(unknown)).toThrow('unsupported');
    expect(checksum(initial)).toEqual(before);
  });
}

it('retains the full 64-bit membership of a newly created shape', () => {
  const data = load(3);
  const start = 48 + inspectBoxRecording(data).snapshotBytes;
  const view = new DataView(data.buffer, data.byteOffset, data.byteLength);
  let pos = start;
  while (view.getUint8(pos) !== 0x40) pos += 4 + (view.getUint32(pos, true) >>> 8);
  view.setBigUint64(pos + 4 + 64, 1n << 45n, true);
  const result = replayBoxCommands(data, createWorld({ dims: 3 }));
  expect([...result.shapeFilters.values()][0]!.categoryBits).toBe(1n << 45n);
});

it('reads recorded angular masks and subscribes to impacts at the recorded speed threshold', () => {
  for (const dims of [2, 3] as const) {
    const initial = createWorld({ dims, gravity: [0, 0, 0].slice(0, dims) });
    const { world, bodies } = replayBoxCommands(load(dims, 'impact'), initial);
    const [a, b] = bodies.values();
    expect(getAxisLocks(world, a!).rotation).toEqual(dims === 2 ? false : [true, false, false]);
    expect(getAxisLocks(world, b!).rotation).toEqual(dims === 2 ? true : [false, false, true]);
    expect(Array.from(world.colliders.byHandle.values(), (c) => c.hitSpeedThreshold)).toEqual([
      2.5, 2.5,
    ]);
    const hits = drainEvents(world).filter((e) => e.type === 'hit');
    expect(hits).toHaveLength(1);
    expect(hits[0]!.approachSpeed).toBeCloseTo(4, 10);
  }
});

for (const dims of [2, 3] as const) {
  it(
    'matches native Box' + dims + 'D distance drive, reversal and release on both steppers',
    () => {
      const data = load(dims, 'tether');
      const initial = createWorld({ dims, gravity: Array(dims).fill(0) });
      for (const advance of [step, createWasmStepper()]) {
        const { world, bodies, joints, history } = replayBoxCommands(data, initial, { advance });
        const body = [...bodies.values()][1]!;
        expect(joints.size).toBe(0);
        const x = [3, 2.974999905, 2.987499952, 3, 3.012500048];
        const velocity = [0, -0.5, 0.25, 0.25, 0.25];
        for (let index = 0; index < 5; index++) {
          seekFrame(world, history, index + 1);
          const joint = [...world.joints.byHandle.values()][0];
          if (index < 3) {
            expect(joint?.localAnchorA).toEqual([1, 0, 0]);
            expect(joint?.restLength).toBeCloseTo(index === 2 ? 1.975 : 2, 6);
            if (index > 0) {
              expect(joint?.motor?.speed).toBe(velocity[index]!);
              expect(joint?.limits).toEqual([1, 3]);
              expect(joint?.axisSpring).toMatchObject({ lower: -40, upper: 30 });
            }
          } else expect(joint).toBeUndefined();
          expect(Math.abs(getPosition(world, body)[0]! - x[index]!)).toBeLessThan(1e-7);
          expect(getLinearVelocity(world, body)[0]).toBeCloseTo(velocity[index]!, 10);
        }
      }
    }
  );
}

it('converts native rolling coefficients to radius-scaled manifold impulses', () => {
  for (const dims of [2, 3] as const) {
    const initial = createWorld({
      dims,
      gravity: Array(dims).fill(0),
      solver: { sleeping: false },
    });
    const data = load(dims, 'rolling');
    const expected = dims === 2 ? [7.599999905] : [1.200026155, 1.600034952, 4.268867926e-9];
    for (const advance of [step, createWasmStepper()]) {
      const { world, bodies } = replayBoxCommands(data, initial, { advance });
      const omega = getAngularVelocity(world, [...bodies.values()][1]!);
      for (const [i, ref] of expected.entries())
        expect(Math.abs(omega[i]! - ref)).toBeLessThan(dims === 2 ? 3e-7 : 4e-5);
    }
  }
});
