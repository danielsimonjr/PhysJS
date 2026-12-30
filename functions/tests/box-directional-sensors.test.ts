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
  step,
  type BoxFilterShape,
  type ColliderHandle,
} from '../src/index';
import { commandsAfterFrame } from './box-frame';

const wasm = createWasmStepper();
const read = (name: string) => readFileSync(new URL('./fixtures/' + name, import.meta.url));
const slot = (id: bigint) => Number(id >> 32n);
const options = { sensorTiming: 'box', sensorCallbacks: 'box' } as const;

function capture() {
  const calls: string[] = [];
  const customFilter = (sensor: BoxFilterShape, other: BoxFilterShape) => {
    // No sweeps and no custom solid pairs in the four native controls.
    expect(sensor.sensor).toBe(true);
    expect(sensor.sensorQuery).toBe(true);
    expect(other.sensorQuery).toBe(true);
    expect(sensor.sweep).toBeUndefined();
    const a = sensor.shapeId!,
      b = other.shapeId!;
    const keep = slot(a) >= 7 || (slot(a) + 2 * slot(b)) % 4 !== 1;
    calls.push([a, b, +keep].join(','));
    return keep;
  };
  return { calls, customFilter };
}

for (const d of [2, 3])
  for (const loaded of [0, 1]) {
    const bytes = read('directional-' + loaded + '.b' + d + 'rec');
    const rows = read('directional-' + loaded + '-b' + d + '.csv')
      .toString()
      .trim()
      .split('\n')
      .map((r) => r.split(','));
    const filters = rows.filter((r) => r[1] === 'F');
    const expectedCalls = (after = 0) =>
      filters.filter((r) => Number(r[0]) > after).map((r) => r.slice(2).join(','));
    it(
      'replays ordered, independently filtered Box' +
        d +
        'D sensor visits across slot reuse, image ' +
        loaded,
      () => {
        const initial = decodeBoxSnapshot(bytes, options);
        expect(initial.sensorCallbacks).toBe('box');
        const first = capture();
        const run = replayBoxCommands(bytes, initial.world, {
          ...initial,
          advance: step,
          customFilter: first.customFilter,
        });
        expect(first.calls).toHaveLength(104);
        expect(first.calls).toEqual(expectedCalls());
        for (const type of ['sensorBegin', 'sensorEnd'] as const) {
          const observed = run.sensorEvents
            .filter((e) => e.type === type)
            .map((e) => [e.frame, e.sensorShapeId, e.visitorShapeId].join(','));
          expect(observed).toEqual(
            rows
              .filter((r) => r[1] === (type === 'sensorBegin' ? 'B' : 'E'))
              .map((r) => [r[0], ...r.slice(2)].join(','))
          );
        }
        for (const [frame, , sensor, ...visitors] of rows.filter((r) => r[1] === 'V')) {
          const i = Number(frame);
          const id = BigInt(sensor!);
          expect(run.sensorStateHistory.get(i)!.visitors.get(id)).toEqual(visitors.map(BigInt));
          const bindings = run.filterHistory.get(i)!;
          const h = [...bindings].find(([, f]) => f.shapeId === id)![0];
          const handles = run.sensorHistory.get(i)!.get(h) ?? [];
          expect(handles.map((v) => String(bindings.get(v)!.shapeId)).sort()).toEqual(
            visitors.sort()
          );
        }
        // Slot 1 rejects 2. Slot 2 accepts 1. The ordinary pair is unique.
        const active = run.sensorStateHistory.get(1)!.visitors;
        const id = (n: number) => [...active.keys()].find((k) => slot(k) === n)!;
        expect(active.get(id(1))).not.toContain(id(2));
        expect(active.get(id(2))).toContain(id(1));
        const bindings = run.filterHistory.get(1)!;
        const pairs = run.pairEvents.filter(
          ({ event, frame }) =>
            frame === 1 &&
            event.type === 'sensorBegin' &&
            [event.colliderA, event.colliderB]
              .map((h) => slot(bindings.get(h)!.shapeId!))
              .sort()
              .join() === '1,2'
        );
        expect(pairs).toHaveLength(loaded ? 0 : 1);
        // Slot 4's mask hides 5 before their positive group can force a query.
        expect(filters.some((r) => slot(BigInt(r[2]!)) === 4 && slot(BigInt(r[3]!)) === 5)).toBe(
          false
        );
        expect(filters.some((r) => slot(BigInt(r[2]!)) === 5 && slot(BigInt(r[3]!)) === 4)).toBe(
          true
        );
        // The last sensor retains the near gap, then drops the larger one.
        expect(run.sensorStateHistory.get(2)!.visitors.get(id(7))).toHaveLength(1);
        expect(run.sensorStateHistory.get(3)!.visitors.get(id(7))).toHaveLength(0);
        const digest = checksum(run.world);
        const cut = loaded ? 3 : 2;
        seekFrame(run.world, run.history, cut);
        restore(run.world, snapshot(run.world));
        const shapeFilters = run.filterHistory.get(cut)!;
        const shapeParts = new Map<bigint, ColliderHandle[]>();
        for (const [h, filter] of shapeFilters) shapeParts.set(filter.shapeId!, [h]);
        const sensorState = structuredClone(run.sensorStateHistory.get(cut)!);
        const next = capture();
        const resumed = replayBoxCommands(commandsAfterFrame(bytes, cut), run.world, {
          ...options,
          advance: wasm,
          customFilter: next.customFilter,
          ...run.massHistory.get(cut)!,
          bodies: run.bodies,
          config: initial.config,
          continuous: false,
          subscriptions: run.subscriptionHistory.get(cut)!,
          surfaces: run.surfaceHistory.get(cut)!,
          shapeParts,
          shapeFilters,
          sensorState,
        });
        expect(next.calls).toEqual(expectedCalls(cut));
        expect(checksum(resumed.world)).toBe(digest);
        expect(sensorState).toEqual(run.sensorStateHistory.get(cut)!);
        expect(resumed.sensorEvents).toEqual(
          run.sensorEvents.filter((e) => e.frame > cut).map((e) => ({ ...e, frame: e.frame - cut }))
        );
        expect(resumed.pairEvents).toEqual(
          run.pairEvents.filter((e) => e.frame > cut).map((e) => ({ ...e, frame: e.frame - cut }))
        );
        for (const [i, visitors] of resumed.sensorHistory)
          expect(visitors).toEqual(run.sensorHistory.get(cut + i)!);
      },
      120000
    );
  }

it('keeps the legacy observer mode for unselected directional callbacks', () => {
  const bytes = read('directional-0.b3rec');
  const test = (sensorCallbacks?: 'pairs') =>
    replayBoxRecording(bytes, {
      sensorTiming: 'box',
      ...(sensorCallbacks && { sensorCallbacks }),
      customFilter(a, b) {
        expect(a.sensorQuery).toBeUndefined();
        return slot(a.shapeId!) !== 1 || slot(b.shapeId!) !== 2;
      },
    });
  const implicit = test(),
    explicit = test('pairs');
  expect(explicit.sensorEvents).toEqual(implicit.sensorEvents);
  expect(explicit.sensorHistory).toEqual(implicit.sensorHistory);
  expect(checksum(explicit.world)).toBe(checksum(implicit.world));
  const lists = implicit.sensorStateHistory.get(1)!.visitors;
  const [a, b] = [...lists.keys()];
  expect(lists.get(a!)!.includes(b!)).toBe(lists.get(b!)!.includes(a!));
}, 120000);

it('validates the directional sensor mode and leaves the input untouched on host error', () => {
  const bytes = read('directional-1.b2rec');
  expect(() => decodeBoxSnapshot(bytes, { sensorCallbacks: 'unknown' as never })).toThrow(
    /sensor callbacks/
  );
  expect(() =>
    replayBoxRecording(bytes, { sensorCallbacks: 'box', sensorTiming: 'frame-end' })
  ).toThrow(/sensor timing/);
  const initial = decodeBoxSnapshot(bytes, options);
  const before = checksum(initial.world),
    previous = structuredClone(initial.sensorState!);
  expect(() =>
    replayBoxCommands(bytes, initial.world, { ...initial, customFilter: () => null as never })
  ).toThrow(/boolean/);
  expect(checksum(initial.world)).toBe(before);
  expect(initial.sensorState).toEqual(previous);
}, 120000);

it('combines ordered compound sweeps with frame-end decisions without duplicating a visitor', () => {
  const bytes = read('child-visitors-1.b3rec');
  const run = replayBoxRecording(bytes, { ...options, sweepCallbacks: 'box', advance: wasm });
  const [sensor, visitor] = run.shapeParts.keys();
  const children = run.shapeParts.get(sensor!)!;
  const other = run.shapeParts.get(visitor!)![0]!;
  const crossing = run.sensorStateHistory.get(9)!;
  expect(crossing.visitors.get(sensor!)).toEqual([visitor!]);
  expect(children).toHaveLength(3);
  for (const child of children) expect(crossing.childVisitors!.get(child)).toEqual([other]);
  expect(run.sensorEvents.filter((e) => e.frame === 10 && e.type === 'sensorEnd')).toHaveLength(1);
}, 120000);
