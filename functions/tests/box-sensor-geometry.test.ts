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
} from '../src/index';
import { commandsAfterFrame } from './box-frame';

const read = (name: string) => readFileSync(new URL('./fixtures/' + name, import.meta.url));
const wasm = createWasmStepper();
const mode = { sensorTiming: 'box', sensorCallbacks: 'box' } as const;
const slot = (id: bigint) => Number(id >> 32n);

for (const d of [2, 3])
  for (const loaded of [0, 1]) {
    const stem = 'sensor-geometry-' + loaded;
    const bytes = read(stem + '.b' + d + 'rec');
    const samples = read(stem + '-b' + d + '.csv')
      .toString()
      .trim()
      .split('\n')
      .map((r) => r.split(','));
    const visitors = samples.filter((r) => r[1] === 'V');
    it(
      'matches directional Box' + d + 'D non-round sensor visits and event order, image ' + loaded,
      () => {
        const run = replayBoxRecording(bytes, { ...mode, advance: step });
        const spatial = d === 3;
        expect(visitors).toHaveLength((12 + loaded) * (spatial ? 7 : 5));
        for (const [frame, , key, ...ids] of visitors) {
          const id = BigInt(key!),
            index = Number(frame);
          const expected = ids.map(BigInt);
          const state = run.sensorStateHistory.get(index)!;
          expect(state.visitors.get(id)).toEqual(expected);
          const parts = run.shapeParts.get(id)!;
          const children = run.sensorHistory.get(index)!;
          const filters = run.filterHistory.get(index)!;
          const active = parts.filter((h) => children.has(h));
          const parents = new Set(
            active.flatMap((h) => children.get(h)!.map((v) => filters.get(v)!.shapeId))
          );
          expect([...parents]).toEqual(expected);
          // The compound visitor moves from hull 0 to hull 1, then to
          // a rotated mesh child. The native shape still has one ID.
          if (spatial && slot(id) === 4 && active.length) {
            expect(active).toHaveLength(1);
            expect(filters.get(active[0]!)!.childIndex).toBe(index < 4 ? 0 : index < 9 ? 1 : 2);
          }
        }
        for (const type of ['sensorBegin', 'sensorEnd'] as const) {
          const expected = samples.filter((r) => r[1] === (type === 'sensorBegin' ? 'B' : 'E'));
          expect(
            run.sensorEvents
              .filter((e) => e.type === type)
              .map((e) => [e.frame, e.sensorShapeId, e.visitorShapeId].join(','))
          ).toEqual(expected.map(([frame, , a, b]) => [frame, a, b].join(',')));
        }
        const ids = [...run.shapeParts.keys()];
        const id = (n: number) => ids.find((key) => slot(key) === n)!;
        const list = (n: number, frame: number) =>
          run.sensorStateHistory.get(frame)!.visitors.get(id(n));
        if (spatial) {
          expect(samples[0]).toEqual(['H', '80', '64']);
          // The same box passes the standalone slop test and misses the
          // unexpanded compound and mesh leaf bounds at the same gap.
          expect(list(5, 1)).toEqual([id(10)]);
          for (const sensor of [1, 2, 3, 4]) expect(list(sensor, 1)).toEqual([]);
          expect(list(3, 9)).toEqual([]); // hole
          expect(list(3, 10)).toEqual([id(8)]);
          // A sensor's hull remains complete. Its visitor proxy is bounded.
          expect(list(11, 6)).toEqual([id(12)]);
          expect(list(12, 6)).toEqual([]);
          expect(list(12, 2)).toEqual([id(11)]);
        } else {
          // The native float distance is exactly the excluded endpoint.
          const distance = samples.find((r) => r[0] === '5' && r[1] === 'D')!;
          expect(Math.fround(Number(distance[8]))).toBe(10 * 2 ** -23);
          expect(list(5, 4)).toEqual([id(6)]);
          expect(list(5, 5)).toEqual([]);
        }
        const digest = checksum(run.world);
        // A full WASM replay and a restart from a TS frame must see the
        // same one-way decisions, including the next exit of a child.
        const second = replayBoxRecording(bytes, { ...mode, advance: wasm });
        expect(second.sensorEvents).toEqual(run.sensorEvents);
        expect(second.sensorHistory).toEqual(run.sensorHistory);
        expect(checksum(second.world)).toBe(digest);
        const cut = spatial ? 6 : 4;
        seekFrame(run.world, run.history, cut);
        restore(run.world, snapshot(run.world));
        const state = structuredClone(run.sensorStateHistory.get(cut)!);
        const resumed = replayBoxCommands(commandsAfterFrame(bytes, cut), run.world, {
          ...mode,
          advance: wasm,
          config: decodeBoxSnapshot(bytes).config,
          continuous: false,
          bodies: run.bodies,
          shapeParts: run.shapeParts,
          ...run.massHistory.get(cut)!,
          sensorState: state,
          shapeFilters: run.filterHistory.get(cut)!,
          subscriptions: run.subscriptionHistory.get(cut)!,
          surfaces: run.surfaceHistory.get(cut)!,
        });
        expect(state).toEqual(run.sensorStateHistory.get(cut)!);
        for (const [i, children] of resumed.sensorHistory)
          expect(children).toEqual(run.sensorHistory.get(i + cut)!);
        expect(resumed.sensorEvents).toEqual(
          run.sensorEvents.filter((e) => e.frame > cut).map((e) => ({ ...e, frame: e.frame - cut }))
        );
        expect(resumed.pairEvents).toEqual(
          run.pairEvents.filter((e) => e.frame > cut).map((e) => ({ ...e, frame: e.frame - cut }))
        );
        expect(checksum(resumed.world)).toBe(digest);
      },
      60000
    );
  }

it('keeps the ordinary sensor cache and mirrored overlap mode on the full hull', () => {
  const bytes = read('sensor-geometry-0.b3rec');
  const directed = replayBoxRecording(bytes, mode);
  const implicit = replayBoxRecording(bytes, { sensorTiming: 'box' });
  const explicit = replayBoxRecording(bytes, { sensorTiming: 'box', sensorCallbacks: 'pairs' });
  expect(implicit.sensorHistory).toEqual(explicit.sensorHistory);
  expect(implicit.sensorEvents).toEqual(explicit.sensorEvents);
  expect(checksum(implicit.world)).toBe(checksum(directed.world));
  const id = [...implicit.shapeParts.keys()].find((k) => slot(k) === 12)!;
  expect(implicit.sensorStateHistory.get(6)!.visitors.get(id)).toHaveLength(1);
  expect(directed.sensorStateHistory.get(6)!.visitors.get(id)).toHaveLength(0);
}, 60000);
