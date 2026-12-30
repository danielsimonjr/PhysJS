import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  checksum,
  createWasmStepper,
  decodeBoxSnapshot,
  replayBoxCommands,
  replayBoxRecording,
  restore,
  seekFrame,
  snapshot,
  type BoxFilterShape,
} from '../src/index';
import { spatialSensorBounds } from '../src/box-discovery';
import { commandsAfterFrame } from './box-frame';

const read = (file: string) =>
  readFileSync(new URL('./fixtures/sensor-bounds-' + file, import.meta.url));
const mode = { sensorTiming: 'box', sensorCallbacks: 'box' } as const;
const wasm = createWasmStepper();
const slot = (key: bigint) => Number(key >> 32n);
const id = (n: number) => (BigInt(n) << 32n) | 1n;

// Each lane has one sensor and one potential visitor. Every frame has at
// least one candidate, and the sensor array is walked from the beginning.
function trace(after = 0) {
  let frame = after,
    last = 0;
  const calls: string[] = [];
  function customFilter(a: BoxFilterShape, b: BoxFilterShape) {
    expect(a.sensorQuery && b.sensorQuery).toBe(true);
    expect(a.sensorBounds ?? b.sensorBounds).toBeUndefined();
    expect(a.childIndex ?? b.childIndex ?? a.triangleIndex ?? b.triangleIndex).toBeUndefined();
    const first = slot(a.shapeId!),
      other = slot(b.shapeId!);
    if (first <= last) frame++;
    if (last === 0) frame++;
    last = first;
    // Native Box3D cannot make a convex proxy of a visiting mesh or compound.
    const accept = first <= 11;
    calls.push([frame, first, other, +accept].join(','));
    return accept;
  }
  return { calls, customFilter };
}

for (const image of [0, 1]) {
  const bytes = read(image + '.b3rec');
  const rows = read(image + '.csv')
    .toString()
    .trim()
    .split('\n')
    .map((r) => r.split(','));
  const samples = (code: string) => rows.filter((r) => r[1] === code);
  it(
    'matches Box3D parent sensor eligibility and rotated bounds, image ' + image,
    () => {
      const expected = (after = 0) =>
        samples('F')
          .filter((r) => Number(r[0]) > after)
          .map(([i, , a, b, pass]) => [i, a, b, pass].join(','));
      const first = trace();
      const run = replayBoxRecording(bytes, { ...mode, customFilter: first.customFilter });
      expect(first.calls).toEqual(expected());
      const other = trace();
      const second = replayBoxRecording(bytes, {
        ...mode,
        customFilter: other.customFilter,
        advance: wasm,
      });
      expect(other.calls).toEqual(first.calls);
      expect(second.sensorEvents).toEqual(run.sensorEvents);
      expect(second.sensorStateHistory).toEqual(run.sensorStateHistory);
      expect(checksum(second.world)).toBe(checksum(run.world));

      for (const [i, , key, ...list] of samples('V'))
        expect(run.sensorStateHistory.get(Number(i))!.visitors.get(id(Number(key)))).toEqual(
          list.map((x) => id(Number(x)))
        );
      for (const [code, type] of [
        ['B', 'sensorBegin'],
        ['E', 'sensorEnd'],
      ] as const)
        expect(
          run.sensorEvents
            .filter((e) => e.type === type)
            .map((e) => [e.frame, slot(e.sensorShapeId), slot(e.visitorShapeId)].join(','))
        ).toEqual(samples(code).map(([i, , a, b]) => [i, a, b].join(',')));

      // A padded query can reach the air between two spheres. A mesh-leading
      // compound triggers a decision, a standalone mesh against terrain cannot.
      expect(first.calls).toContain('1,1,2,1');
      expect(run.sensorStateHistory.get(1)!.visitors.get(id(1))).toEqual([]);
      expect(first.calls).toContain('1,13,14,0');
      expect(first.calls).toContain('1,15,16,0');
      expect(first.calls.some((row) => row.includes(',17,18,'))).toBe(false);
      const filter = (frame: number, key: number) =>
        run.filterHistory.get(frame)!.get(run.shapeParts.get(id(key))![0]!)!;
      expect(filter(1, 3).sensorBounds!.min[0]).toBe(Math.fround(-2.4));
      expect(filter(1, 5).sensorBounds!.max).toEqual([3, 1, 2]);
      for (const key of [7, 10]) {
        expect(filter(11, key).sensorBounds).toBeDefined();
        expect(filter(12, key).sensorBounds).toBeUndefined();
      }
      let current = -1;
      for (const [frame, , key, ...coords] of samples('A')) {
        const i = Number(frame);
        if (current !== i) {
          seekFrame(run.world, run.history, i);
          current = i;
        }
        const box = spatialSensorBounds(run.world, run.shapeParts.get(id(Number(key)))!, {
          frames: run.massHistory.get(i)!.bodyFrames,
          filters: run.filterHistory.get(i)!,
        });
        const difference = [...box.min, ...box.max].map((v, k) =>
          Math.abs(v - Math.fround(Number(coords[k])))
        );
        expect(Math.max(...difference)).toBeLessThan(1e-6);
      }

      const cut = 6;
      seekFrame(run.world, run.history, cut);
      restore(run.world, snapshot(run.world));
      const again = trace(cut);
      const next = replayBoxCommands(commandsAfterFrame(bytes, cut), run.world, {
        ...mode,
        customFilter: again.customFilter,
        advance: wasm,
        config: decodeBoxSnapshot(bytes, mode).config,
        continuous: false,
        bodies: run.bodies,
        shapeParts: run.shapeParts,
        ...run.massHistory.get(cut)!,
        sensorState: structuredClone(run.sensorStateHistory.get(cut)!),
        shapeFilters: structuredClone(run.filterHistory.get(cut)!),
        surfaces: run.surfaceHistory.get(cut)!,
        subscriptions: run.subscriptionHistory.get(cut)!,
      });
      expect(again.calls).toEqual(expected(cut));
      expect(checksum(next.world)).toBe(checksum(second.world));
      for (const [i, state] of next.sensorStateHistory)
        expect(state).toEqual(run.sensorStateHistory.get(i + cut)!);
    },
    30000
  );
}

it('keeps directed bounds optional and validates loaded bounds before traversal', () => {
  const bytes = read('1.b3rec');
  const initial = decodeBoxSnapshot(bytes, mode);
  const leader = initial.shapeParts.get(id(1))![0]!;
  const bindings = new Map(initial.shapeFilters);
  const old = bindings.get(leader)!;
  const bad = (h: typeof leader, min: readonly [number, number, number]) => {
    const changed = new Map(bindings);
    changed.set(h, { ...changed.get(h)!, sensorBounds: { min, max: [1, 1, 1] } });
    expect(() =>
      replayBoxCommands(bytes, initial.world, { ...initial, shapeFilters: changed })
    ).toThrow(/sensor bounds/);
  };
  bad(leader, [NaN, 0, 0]);
  bad(leader, [0, 2, 0]);
  bad(initial.shapeParts.get(id(1))![1]!, [0, 0, 0]);
  const { sensorBounds: _, ...legacy } = old;
  bindings.set(leader, legacy);
  const rerun = replayBoxCommands(bytes, initial.world, {
    ...initial,
    shapeFilters: bindings,
    customFilter: trace().customFilter,
  });
  expect(rerun.sensorStateHistory.get(4)!.visitors.get(id(1))).toEqual([id(2)]);

  // The registry stores its own hull box, separate from the vertices.
  const corrupt = Buffer.from(bytes);
  let at = Number(corrupt.readBigUInt64LE(32)) + 4;
  while (corrupt[at] !== 0) at += 5 + corrupt.readUInt32LE(at + 1);
  corrupt.writeFloatLE(Infinity, at + 5 + 16);
  expect(() => decodeBoxSnapshot(corrupt, mode)).toThrow(/sensor bounds/);
  const ordinary = decodeBoxSnapshot(bytes, { sensorTiming: 'box' });
  expect([...ordinary.shapeFilters.values()].some((f) => f.sensorBounds)).toBe(false);
}, 30000);

it('uses safe child overlap tests for admitted nonconvex parents', () => {
  const bytes = read('0.b3rec');
  const accepted = replayBoxRecording(bytes, mode);
  const visits = accepted.sensorStateHistory.get(1)!.visitors;
  for (const key of [13, 15, 19]) expect(visits.get(id(key))).toEqual([id(key + 1)]);
  expect(visits.get(id(17))).toEqual([]);
  for (const image of [0, 1]) {
    const data = read(image + '.b3rec');
    const first = replayBoxRecording(data);
    const second = replayBoxRecording(data, { advance: wasm });
    expect(checksum(second.world)).toBe(checksum(first.world));
    expect(first.history.frames).toHaveLength(14);
    expect([...first.shapeFilters.values()].some((f) => f.sensorBounds)).toBe(false);
  }
}, 30000);
