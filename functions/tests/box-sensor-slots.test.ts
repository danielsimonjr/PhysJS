import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  checksum,
  createWasmStepper,
  decodeBoxSnapshot,
  getPosition,
  replayBoxCommands,
  replayBoxRecording,
  restore,
  seekFrame,
  snapshot,
  step,
  type BoxFilterShape,
  type BoxSensorEvent,
} from '../src/index';
import { commandsAfterFrame } from './box-frame';

const wasm = createWasmStepper();
const read = (name: string) => readFileSync(new URL('./fixtures/slots' + name, import.meta.url));
const rows = (name: string) =>
  read(name + '.csv')
    .toString()
    .trim()
    .split('\n')
    .map((s) => s.split(','));
const slot = (id: bigint) => Number(id >> 32n);
const ordered = { sensorTiming: 'box', sensorCallbacks: 'box' } as const;
const options = { ...ordered, sweepCallbacks: 'box' } as const;
const version = 'box3d-0.1.0';
const historical = { ...ordered, sensorMissReplay: version } as const;

function transitions(events: BoxSensorEvent[], trace: string[][]) {
  expect(
    events.map(({ frame, type, sensorShapeId, visitorShapeId }) => [
      String(frame),
      type === 'sensorBegin' ? 'B' : 'E',
      String(slot(sensorShapeId)),
      String(slot(visitorShapeId)),
    ])
  ).toEqual(trace.filter(([, kind]) => kind === 'B' || kind === 'E'));
}

for (const dims of [2, 3]) {
  const bytes = read('.b' + dims + 'rec');
  const trace = rows('-b' + dims);
  const host = rows('-filter-b' + dims);
  it('reserves Box' + dims + 'D slots for padded misses and still clips at a solid wall', () => {
    for (const advance of [step, wasm]) {
      const ordinary = replayBoxRecording(bytes, { ...ordered, advance });
      expect(ordinary.sensorEvents.map((e) => e.frame)).toEqual([1, 7]);
      const digest = checksum(ordinary.world);
      for (const veto of [false, true]) {
        const calls: string[][] = [];
        let visits = 0;
        const customFilter = (a: BoxFilterShape, b: BoxFilterShape) => {
          const i = slot(a.shapeId!);
          // Shape 4 is first enabled on shot two. Reject its third visit.
          const keep = !(a.sweep && i === 4 && ++visits === 3);
          calls.push([String(i), String(slot(b.shapeId!)), String(+keep)]);
          return keep;
        };
        const r = replayBoxRecording(bytes, { ...options, advance, ...(veto && { customFilter }) });
        if (veto)
          expect(calls).toEqual(host.filter(([, k]) => k === 'F').map((row) => row.slice(2)));
        const expected = veto ? host : trace;
        transitions(r.sensorEvents, expected);
        expect(checksum(r.world)).toBe(digest);
        const projectile = [...r.bodies.values()].at(-1)!;
        for (const [t, kind, count, visitor, x] of expected) {
          if (kind !== 'S') continue;
          const frame = Number(t);
          const state = r.sensorStateHistory.get(frame)!;
          const ids = [...state.visitors.values()].flat();
          expect(ids).toHaveLength(Number(count));
          if (ids.length) expect(slot(ids[0]!)).toBe(Number(visitor));
          seekFrame(r.world, r.history, frame);
          expect(Math.abs(getPosition(r.world, projectile)[0]! - Number(x))).toBeLessThan(1e-6);
        }
      }
    }
  });
  it('restores Box' + dims + 'D slot eligibility across the eighth subscription change', () => {
    const r = replayBoxRecording(bytes, options);
    const digest = checksum(r.world);
    const i = 3;
    seekFrame(r.world, r.history, i);
    restore(r.world, snapshot(r.world));
    const resumed = replayBoxCommands(commandsAfterFrame(bytes, i), r.world, {
      ...options,
      ...r.massHistory.get(i)!,
      advance: wasm,
      bodies: r.bodies,
      shapeParts: r.shapeParts,
      subscriptions: r.subscriptionHistory.get(i)!,
      shapeFilters: r.filterHistory.get(i)!,
      surfaces: r.surfaceHistory.get(i)!,
      sensorState: structuredClone(r.sensorStateHistory.get(i)!),
    });
    expect(resumed.sensorEvents).toEqual(
      r.sensorEvents.filter((e) => e.frame > i).map((e) => ({ ...e, frame: e.frame - i }))
    );
    expect(checksum(resumed.world)).toBe(digest);
    for (const [t, state] of resumed.sensorStateHistory)
      expect(state).toEqual(r.sensorStateHistory.get(t + i)!);
  });
}

const gaps = read('-gaps.b3rec');
const gapTrace = rows('-gaps');
it('isolates Box3D empty compound, mesh and terrain reports from physical pairs', () => {
  for (const advance of [step, wasm]) {
    const ordinary = replayBoxRecording(gaps, { ...options, advance });
    expect(ordinary.sensorEvents).toEqual([]);
    const calls: number[][] = [];
    const r = replayBoxRecording(gaps, {
      ...historical,
      advance,
      customFilter: (a, b) => {
        calls.push([slot(a.shapeId!), slot(b.shapeId!)]);
        return true;
      },
    });
    expect(calls).toEqual(
      gapTrace.filter(([, k]) => k === 'F').map((row) => row.slice(2).map(Number))
    );
    transitions(r.sensorEvents, gapTrace);
    expect(r.sensorEvents).toHaveLength(6);
    expect(r.pairEvents).toEqual([]);
    expect(r.sensorHistory).toEqual(ordinary.sensorHistory);
    expect(checksum(r.world)).toBe(checksum(ordinary.world));
    const state = r.sensorStateHistory.get(1)!;
    expect(state.sensorMissReplay).toBe(version);
    expect(state.childVisitors?.size).toBe(0);
    expect([...state.visitors.values()].flat().map(slot)).toEqual([2, 4, 6]);
    seekFrame(r.world, r.history, 1);
    restore(r.world, snapshot(r.world));
    const resumed = replayBoxCommands(commandsAfterFrame(gaps, 1), r.world, {
      ...ordered,
      ...r.massHistory.get(1)!,
      advance: advance === step ? wasm : step,
      bodies: r.bodies,
      shapeParts: r.shapeParts,
      subscriptions: r.subscriptionHistory.get(1)!,
      shapeFilters: r.filterHistory.get(1)!,
      surfaces: r.surfaceHistory.get(1)!,
      sensorState: structuredClone(state),
    });
    expect(resumed.sensorStateHistory.get(1)).toEqual(r.sensorStateHistory.get(2));
    expect(resumed.sensorEvents).toEqual(r.sensorEvents.slice(3).map((e) => ({ ...e, frame: 1 })));
    expect(resumed.pairEvents).toEqual([]);
    expect(checksum(resumed.world)).toBe(checksum(ordinary.world));
  }
});
it('applies the native filter before historical sensor reports and validates replay markers', () => {
  const r = replayBoxRecording(gaps, {
    ...historical,
    customFilter: (a) => slot(a.shapeId!) !== 3,
  });
  expect(r.sensorEvents.map((e) => slot(e.sensorShapeId))).toEqual([1, 5, 1, 5]);
  const initial = decodeBoxSnapshot(gaps, historical);
  expect(initial.sensorState!.sensorMissReplay).toBe(version);
  expect(() => replayBoxRecording(gaps, { sensorMissReplay: version })).toThrow(
    'Box sensor timing'
  );
  expect(() => replayBoxRecording(gaps, { ...historical, sweepCallbacks: 'handles' })).toThrow(
    'Box sweep callbacks'
  );
  expect(() => decodeBoxSnapshot(read('.b2rec'), historical)).toThrow('Box3D');
  expect(() =>
    decodeBoxSnapshot(gaps, { ...historical, sensorMissReplay: 'bad' as never })
  ).toThrow('sensor miss replay');
  expect(() =>
    replayBoxCommands(gaps, initial.world, { ...initial, sensorMissReplay: 'physical' })
  ).toThrow('sensor miss checkpoint');
  expect(() =>
    replayBoxCommands(gaps, initial.world, {
      ...initial,
      sensorState: { ...initial.sensorState!, sensorMissReplay: 'bad' as never },
    })
  ).toThrow('sensor miss checkpoint');
});

it('restores the historical exits in a populated native image without inventing part overlaps', () => {
  const bytes = read('-gaps-loaded.b3rec');
  const initial = decodeBoxSnapshot(bytes, historical);
  expect([...initial.sensorState!.visitors.values()].flat().map(slot)).toEqual([2, 4, 6]);
  for (const advance of [step, wasm]) {
    const r = replayBoxCommands(bytes, initial.world, { ...initial, advance });
    expect(
      r.sensorEvents.map((e) => [e.frame, e.type, slot(e.sensorShapeId), slot(e.visitorShapeId)])
    ).toEqual([
      [1, 'sensorEnd', 1, 2],
      [1, 'sensorEnd', 3, 4],
      [1, 'sensorEnd', 5, 6],
    ]);
    expect(r.pairEvents).toEqual([]);
    for (const visitors of r.sensorHistory.values()) expect(visitors.size).toBe(0);
  }
});

it('keeps ordinary replay available for the native sensor controls', () => {
  for (const name of ['.b2rec', '.b3rec', '-gaps.b3rec', '-gaps-loaded.b3rec']) {
    const bytes = read(name);
    const ts = replayBoxRecording(bytes);
    const compiled = replayBoxRecording(bytes, { advance: wasm });
    expect(ts.sensorEvents).toEqual([]);
    expect(checksum(ts.world)).toBe(checksum(compiled.world));
  }
});
