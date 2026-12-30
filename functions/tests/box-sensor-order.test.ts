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
  type BoxSensorEvent,
  type BoxSensorState,
  type ColliderHandle,
} from '../src/index';
import { commandsAfterFrame } from './box-frame';

const wasm = createWasmStepper();
const read = (ext: string) =>
  readFileSync(new URL('./fixtures/sensor-order' + ext, import.meta.url));
const samples = read('.txt')
  .toString()
  .trim()
  .split('\n')
  .slice(1)
  .map((row) => row.split(' '));
const options = { sensorTiming: 'box' } as const;
const name = (a: bigint, b: bigint) => a + '/' + b;
const report = (e: BoxSensorEvent) => name(e.sensorShapeId, e.visitorShapeId);
const binding = (i: number, g = 1) => (BigInt(i) << 32n) | BigInt(g);

for (const dims of [2, 3] as const) {
  for (let mode = 0; mode < 4; mode++) {
    const bytes = read('-' + mode + '.b' + dims + 'rec');
    it(
      'replays Box' + dims + 'D directional sensor events and capped sweep, layout ' + mode,
      () => {
        const initial = decodeBoxSnapshot(bytes, options);
        const expected = samples.filter(([d, m]) => Number(d) === dims && Number(m) === mode);
        expect(expected).toHaveLength(18);
        // One capture includes creation from scratch and an extra settling step.
        const offset = mode === 1 ? 1 : 0;
        if (mode === 3) {
          // Slot two was destroyed and reinserted before recording. The old
          // visitor in slot five is gone but its generation still needs an exit.
          const state = initial.sensorState!;
          expect([...state.visitors.keys()]).toEqual([
            binding(1),
            binding(4),
            binding(3),
            binding(2, 2),
          ]);
          expect(initial.shapeParts.has(binding(5))).toBe(false);
          expect(state.visitors.get(binding(1))!).toContain(binding(5));
        }
        let digest: string | undefined;
        for (const advance of [step, wasm]) {
          const full = replayBoxCommands(bytes, initial.world, { ...initial, ...options, advance });
          const { world, history, sensorEvents, sensorStateHistory } = full;
          digest ??= checksum(world);
          expect(checksum(world)).toBe(digest);
          expect(sensorEvents.length).toBe(mode === 3 ? 90 : 48);
          for (const [, , t, kind, ...pairs] of expected) {
            const frame = Number(t) + offset;
            if (kind === 'V') {
              // The C client drains each sensor independently. Compare the
              // ordered visitor list for every active and inactive sensor.
              const visitors = sensorStateHistory.get(frame)!.visitors;
              expect(visitors.size).toBe(mode === 3 ? 4 : 12);
              for (const [sensor, list] of visitors)
                expect(list.map((v) => name(sensor, v))).toEqual(
                  pairs.filter((p) => p.startsWith(sensor + '/'))
                );
            } else {
              const type = kind === 'B' ? 'sensorBegin' : 'sensorEnd';
              expect(
                sensorEvents.filter((e) => e.frame === frame && e.type === type).map(report)
              ).toEqual(pairs);
            }
          }
          // The crossing visitor is outside at each cut. Shape destruction
          // after the first cut prevents using the final shape map there.
          const cut = offset + (advance === step ? 1 : mode === 3 ? 3 : 5);
          seekFrame(world, history, cut);
          restore(world, snapshot(world));
          const filters = full.filterHistory.get(cut)!;
          const shapeParts = new Map<bigint, ColliderHandle[]>();
          for (const [h, f] of filters) shapeParts.set(f.shapeId!, [h]);
          const sensorState = structuredClone(sensorStateHistory.get(cut)!);
          const resumed = replayBoxCommands(commandsAfterFrame(bytes, cut), world, {
            ...initial,
            ...options,
            ...full.massHistory.get(cut)!,
            bodies: full.bodies,
            shapeParts,
            subscriptions: full.subscriptionHistory.get(cut)!,
            shapeFilters: filters,
            surfaces: full.surfaceHistory.get(cut)!,
            sensorState,
            advance: advance === step ? wasm : step,
          });
          expect(sensorState).toEqual(sensorStateHistory.get(cut)!);
          expect(checksum(resumed.world)).toEqual(digest);
          expect(resumed.sensorEvents).toEqual(
            sensorEvents.filter((e) => e.frame > cut).map((e) => ({ ...e, frame: e.frame - cut }))
          );
          for (const [i, state] of resumed.sensorStateHistory)
            expect(state).toEqual(sensorStateHistory.get(i + cut)!);
          for (const [i, visitors] of resumed.sensorHistory)
            expect(visitors).toEqual(full.sensorHistory.get(i + cut)!);
        }
        const limited = replayBoxRecording(bytes, {
          ...options,
          capacity: 2,
          constraintOrder: 'box',
        });
        expect([...limited.sensorStateHistory.keys()]).toEqual([offset + 5, offset + 6]);
        expect(limited.sensorEvents.length).toBe(mode === 3 ? 90 : 48);
        if (mode === 0) {
          const plain = replayBoxRecording(bytes, {
            sensorTiming: 'frame-end',
            continuousResponse: 'deferred',
          });
          expect(plain.sensorStateHistory.size).toBe(0);
          expect(plain.sensorEvents).toHaveLength(0);
          expect(checksum(plain.world)).toBe(digest!);
        }
      },
      120000
    );
  }
  it('rejects inconsistent Box' + dims + 'D ordered visitor lists and proxy indices', () => {
    const bytes = read('-3.b' + dims + 'rec');
    const initial = decodeBoxSnapshot(bytes, options);
    const before = checksum(initial.world);
    const bad = (sensorState: BoxSensorState) =>
      expect(() =>
        replayBoxCommands(bytes, initial.world, { ...initial, ...options, sensorState })
      ).toThrow(/ordered Box sensor/);
    const state = initial.sensorState!;
    bad({ ...state, visitors: new Map() });
    const lists = new Map(state.visitors);
    lists.set(binding(1), [binding(3), binding(3)]);
    bad({ ...state, visitors: lists });
    const corrupt = structuredClone(state);
    const tree = corrupt.discovery.trees[0]!;
    tree.nodes.get(tree.root)!.children![1] = tree.root;
    bad(corrupt);
    expect(checksum(initial.world)).toBe(before);
    expect(() =>
      replayBoxRecording(bytes, { ...options, continuousResponse: 'immediate' })
    ).toThrow(/deferred CCD/);
  });
}
