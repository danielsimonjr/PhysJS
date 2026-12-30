import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  checksum,
  createWasmStepper,
  decodeBoxSnapshot,
  getBoxBodyPose,
  replayBoxCommands,
  replayBoxRecording,
  restore,
  seekFrame,
  snapshot,
  step,
  type BoxContinuousImpact,
  type BoxFilterShape,
  type BoxSweepState,
} from '../src/index';
import { commandsAfterFrame } from './box-frame';

const read = (file: string) =>
  readFileSync(new URL('./fixtures/sweep-bounds-' + file, import.meta.url));
const wasm = createWasmStepper();
const mode = { sweepCallbacks: 'box', rotationIntegration: 'box' } as const;
const id = (n: number) => (BigInt(n) << 32n) | 1n;
const slot = (key: bigint) => Number(key >> 32n);

function watch(backend: typeof step, after: number) {
  const calls: (number | string)[][] = [];
  let frame = after;
  const advance: typeof step = (world, dt, hooks) => {
    frame++;
    backend(world, dt, hooks);
  };
  const customFilter = (target: BoxFilterShape, source: BoxFilterShape) => {
    if (!target.sweep) return true;
    expect(source.sweep).toBe(true);
    expect(target.childIndex ?? target.triangleIndex ?? target.sensorBounds).toBeUndefined();
    const a = slot(target.shapeId!),
      b = slot(source.shapeId!);
    const keep = b === 8 || b === 9 || a % 3 !== 1;
    calls.push([frame, 'F', b - 1, a, b, +keep]);
    return keep;
  };
  const preContinuous = (hit: BoxContinuousImpact) => {
    const a = slot(hit.shapeIdA!),
      b = slot(hit.shapeIdB!);
    const keep = frame === 3;
    calls.push([frame, 'I', b - 1, a, b, +keep, ...hit.points[0]!.position, ...hit.normal]);
    return keep;
  };
  return { calls, options: { ...mode, advance, customFilter, preContinuous } };
}
for (const loaded of [0, 1]) {
  const bytes = read(loaded + '.b3rec');
  const csv = read(loaded + '.csv')
    .toString()
    .trim()
    .split('\n')
    .map((r) => r.split(','));
  const expected = csv.filter((r) => r[1] !== 'M');
  it(
    'matches Box3D sweep filter candidates and impacts, rotated image ' + loaded,
    () => {
      // Mode 0 includes a stationary setup step. Mode 1 starts midflight after shot 1.
      const base = loaded ? 1 : -1;
      const first = watch(step, base);
      const run = replayBoxRecording(bytes, first.options);
      expect(first.calls.length).toBe(expected.length);
      for (const [i, entry] of first.calls.entries()) {
        const native = expected[i]!;
        expect(entry.slice(0, 6).map(String)).toEqual(native.slice(0, 6));
        if (entry[1] === 'I')
          for (let j = 6; j < 12; j++)
            expect(Math.abs(Number(entry[j]) - Number(native[j]))).toBeLessThan(1e-6);
      }
      const count = (frame: number, lane?: number) =>
        first.calls.filter(
          (r) => r[0] === frame && r[1] === 'F' && (lane === undefined || r[2] === lane)
        ).length;
      expect([1, 2, 3].map((i) => count(i))).toEqual(loaded ? [0, 23, 13] : [15, 23, 13]);
      expect(count(2, 9)).toBe(12); // Empty space between two spheres in each rotated compound.
      expect(count(2, 10)).toBe(1); // Other beads reach only the conservative rotation box.
      expect(count(2, 6)).toBe(0); // Unblocked fast motion drops the launch padding.
      expect(count(3, 6)).toBe(1); // SetTransform restores it, even at the current pose.

      const other = watch(wasm, base);
      const second = replayBoxRecording(bytes, other.options);
      expect(other.calls).toEqual(first.calls);
      expect(second.sweepStateHistory).toEqual(run.sweepStateHistory);
      expect(checksum(second.world)).toBe(checksum(run.world));
      let current = -1;
      for (const [tick, code, lane, body, shape, ...x] of csv) {
        if (code !== 'M') continue;
        const index = Number(tick) - base;
        if (index !== current) {
          seekFrame(run.world, run.history, index);
          current = index;
        }
        const h = run.bodies.get(id(Number(body)))!;
        const frame = run.massHistory.get(index)!;
        const p = getBoxBodyPose(run.world, h, frame.bodyFrames).position;
        for (let i = 0; i < 3; i++) expect(Math.abs(p[i]! - Number(x[i]))).toBeLessThan(1e-6);
        const arrival = run.sweepStateHistory
          .get(index)!
          .launchBounds!.get(run.shapes.get(id(Number(shape)))!);
        if (Number(tick) === 3 && (lane === '7' || lane === '8')) {
          // Clipped bodies return to ordinary speculative launch bounds.
          expect(arrival).toBeUndefined();
        } else {
          for (let i = 0; i < 3; i++)
            expect(Math.abs(arrival!.max[i]! - Number(x[3 + i]))).toBeLessThan(1e-5);
        }
      }
      const cut = loaded ? 1 : 2;
      seekFrame(run.world, run.history, cut);
      restore(run.world, snapshot(run.world));
      const again = watch(wasm, cut + base);
      const state = structuredClone(run.sweepStateHistory.get(cut)!);
      const restart = replayBoxCommands(commandsAfterFrame(bytes, cut), run.world, {
        ...again.options,
        config: decodeBoxSnapshot(bytes, mode).config,
        continuous: true,
        shapeParts: run.shapeParts,
        shapeFilters: run.filterHistory.get(cut)!,
        subscriptions: run.subscriptionHistory.get(cut)!,
        surfaces: run.surfaceHistory.get(cut)!,
        sweepState: state,
        ...run.massHistory.get(cut)!,
      });
      expect(again.calls).toEqual(first.calls.filter((row) => Number(row[0]) > cut + base));
      expect(state).toEqual(run.sweepStateHistory.get(cut)!);
      expect(checksum(restart.world)).toBe(checksum(second.world));
    },
    30000
  );
}

it('keeps an intermediate rotational hit visible when both native endpoint boxes miss', () => {
  const bytes = read('spin.b3rec');
  const [filters, impacts, start, end, bead, rotation] = read('spin.csv')
    .toString()
    .trim()
    .split(',')
    .map(Number);
  expect([filters, impacts]).toEqual([0, 0]);
  expect(Math.max(start!, end!)).toBeLessThan(bead! - 0.02);
  for (const advance of [step, wasm])
    for (const filter of [true, false]) {
      const hits: number[] = [];
      let decisions = 0;
      const run = replayBoxRecording(bytes, {
        ...mode,
        advance,
        customFilter(a, b) {
          expect(a.sweep && b.sweep).toBe(true);
          decisions++;
          return filter;
        },
        preContinuous(hit) {
          hits.push(hit.fraction);
          return true;
        },
      });
      expect(decisions).toBe(1);
      const q = getBoxBodyPose(run.world, run.bodies.get(id(2))!, run.bodyFrames).rotation;
      const y = q[2]! * Math.sign(q[0]!);
      if (filter) {
        expect(hits).toHaveLength(1);
        expect(hits[0]).toBeCloseTo(0.46890054, 6);
        expect(y).toBeLessThan(0);
      } else {
        expect(hits).toEqual([]);
        expect(y).toBeCloseTo(rotation!, 6);
      }
    }
}, 30000);

it('validates recorded launch boxes and accepts older sweep checkpoints', () => {
  const bytes = read('1.b3rec');
  const initial = decodeBoxSnapshot(bytes, mode);
  const { launchBounds, ...legacy } = initial.sweepState!;
  const handle = initial.shapeParts.get(id(1))![0]!;
  const saved = launchBounds!.get(handle)!;
  const bad = new Map(launchBounds);
  const digest = checksum(initial.world);
  const restoreWith = (state: BoxSweepState) =>
    replayBoxCommands(bytes, initial.world, { ...initial, ...mode, sweepState: state });
  for (const z of [Infinity, NaN, -1]) {
    bad.set(handle, { ...saved, max: [saved.max[0], saved.max[1], z] });
    expect(() => restoreWith({ ...legacy, launchBounds: bad })).toThrow(/launch bounds/);
  }
  bad.set(handle, saved);
  bad.set(initial.shapeParts.get(id(13))![0]!, saved);
  expect(() => restoreWith({ ...legacy, launchBounds: bad })).toThrow(/launch bounds/);
  expect(restoreWith(legacy).history.frames).toHaveLength(3);
  expect(checksum(initial.world)).toBe(digest);
}, 30000);

it('keeps ordinary stepping and legacy sweep bindings free of callback state', () => {
  for (const i of [0, 1, 'spin']) {
    const bytes = read(i + '.b3rec');
    const plain = replayBoxRecording(bytes);
    const second = replayBoxRecording(bytes, { advance: wasm });
    expect(checksum(plain.world)).toBe(checksum(second.world));
    expect([...plain.shapeFilters.values()].some((f) => f.sensorBounds)).toBe(false);
    expect(
      decodeBoxSnapshot(bytes, { sweepOrder: 'box' }).sweepState!.launchBounds
    ).toBeUndefined();
  }
}, 30000);
