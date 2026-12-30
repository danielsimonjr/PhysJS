import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  checksum,
  createWasmStepper,
  decodeBoxSnapshot,
  getChainSegments,
  getChainMaterial,
  getPosition,
  replayBoxCommands,
  replayBoxRecording,
  seekFrame,
  snapshot,
  restore,
  step,
  type BoxShapeSlots,
} from '../src/index';
import { commandsAfterFrame } from './box-frame';

const read = (file: string) => readFileSync(new URL('./fixtures/' + file, import.meta.url));
const samples = (file: string, mode: number) =>
  read(file + '.txt')
    .toString()
    .trim()
    .split('\n')
    .slice(1)
    .map((s) => s.split(' '))
    .filter(([n]) => Number(n) === mode);
const wasm = createWasmStepper();
const options = { sensorTiming: 'box' } as const;

for (let mode = 0; mode < 3; mode++) {
  const bytes = read('chain-visitors-' + mode + '.b2rec');
  const rows = samples('chain-visitors', mode);
  const offset = mode === 0 ? 1 : 0;
  it(
    'tracks Box2D chain child IDs, materials and two-sided visitors through reuse, layout ' + mode,
    () => {
      expect(rows).toHaveLength(48);
      for (const advance of [step, wasm]) {
        const consulted = new Set<bigint>();
        const full = replayBoxRecording(bytes, {
          ...options,
          advance,
          customFilter(a, b) {
            if (a.sensor && b.shapeId !== undefined) consulted.add(b.shapeId);
            return true;
          },
        });
        const {
          world,
          history,
          sensorStateHistory,
          shapeSlotHistory,
          subscriptionHistory,
          surfaceHistory,
          filterHistory,
        } = full;
        const after = checksum(world);
        for (const [, t, kind, ...expected] of rows) {
          const frame = Number(t) + offset;
          const state = sensorStateHistory.get(frame)!;
          const slots = shapeSlotHistory.get(frame)!;
          expect(state.shapeSlots).toEqual(slots);
          if (kind === 'S') {
            seekFrame(world, history, frame);
            const [chain] = slots.chains.values();
            expect(slots.chains.size).toBe(1);
            const children = getChainSegments(world, chain!);
            expect(children).toHaveLength(expected.length);
            expected.forEach((item, i) => {
              const [id, enabled, friction, material] = item.split('/');
              const key = BigInt(id!);
              expect(slots.live.get(key)).toBe(children[i]!);
              expect(filterHistory.get(frame)!.get(children[i]!)!.shapeId).toBe(key);
              expect(subscriptionHistory.get(frame)!.get(key)!.sensor).toBe(enabled === '1');
              expect(surfaceHistory.get(frame)!.get(children[i]!)!.userMaterialId).toBe(
                BigInt(material!)
              );
              expect(getChainMaterial(world, chain!, i).friction).toBe(Number(friction));
            });
          } else if (kind === 'V') {
            const [sensor, ...keys] = expected.map(BigInt);
            const h = slots.live.get(sensor!)!;
            expect(state.visitors.get(sensor!)).toEqual(keys);
            expect(full.sensorHistory.get(frame)!.get(h) ?? []).toEqual(
              keys.map((k) => slots.live.get(k)!).sort((a, b) => a - b)
            );
            for (const id of keys) expect(consulted.has(id)).toBe(true);
          } else {
            const type = kind === 'B' ? 'sensorBegin' : 'sensorEnd';
            expect(
              full.sensorEvents
                .filter((e) => e.frame === frame && e.type === type)
                .map((e) => e.visitorShapeId)
            ).toEqual(expected.map(BigInt));
          }
        }
        const cut = offset + (advance === step ? 4 : 6);
        seekFrame(world, history, cut);
        restore(world, snapshot(world));
        const state = structuredClone(sensorStateHistory.get(cut)!);
        const resumed = replayBoxCommands(commandsAfterFrame(bytes, cut), world, {
          ...options,
          advance: advance === step ? wasm : step,
          config: decodeBoxSnapshot(bytes).config,
          ...full.massHistory.get(cut)!,
          sensorState: state,
          subscriptions: subscriptionHistory.get(cut)!,
          surfaces: surfaceHistory.get(cut)!,
          shapeFilters: filterHistory.get(cut)!,
        });
        expect(state).toEqual(sensorStateHistory.get(cut)!);
        expect(resumed.sensorEvents).toEqual(
          full.sensorEvents
            .filter((e) => e.frame > cut)
            .map((e) => ({ ...e, frame: e.frame - cut }))
        );
        for (const [i, s] of resumed.sensorStateHistory)
          expect(s).toEqual(sensorStateHistory.get(cut + i)!);
        expect(checksum(resumed.world)).toBe(after);
      }
      // The default replay also accepts edits referring to implicit child IDs.
      const plain = replayBoxRecording(bytes, { capacity: 3 });
      expect(plain.shapeParts.size).toBe(5);
      expect(plain.sensorEvents).toHaveLength(0);
      expect([...plain.shapeSlotHistory.keys()]).toEqual([10 + offset, 11 + offset, 12 + offset]);
    },
    60000
  );
}

it('rejects alien, duplicated and stale Box2D shape allocations before replay', () => {
  const bytes = read('chain-visitors-1.b2rec');
  const initial = decodeBoxSnapshot(bytes);
  const slots = initial.shapeSlots!;
  const before = checksum(initial.world);
  expect(slots.free.length).toBeGreaterThan(1);
  const invalid = (patch: Partial<BoxShapeSlots>) =>
    expect(() =>
      replayBoxCommands(bytes, initial.world, { ...initial, shapeSlots: { ...slots, ...patch } })
    ).toThrow(/shape slot/);
  invalid({ worldIndex: slots.worldIndex + 1 });
  invalid({ free: [slots.free[0]!, slots.free[0]!] });
  invalid({ live: new Map() });
  invalid({ free: [...slots.free.slice(0, -1), 0n] });
  expect(checksum(initial.world)).toBe(before);
});

for (let mode = 0; mode < 2; mode++) {
  const bytes = read('child-visitors-' + mode + '.b3rec');
  const rows = samples('child-visitors', mode);
  it(
    'preserves Box3D compound and independent child visits across a sweep and restore, layout ' +
      mode,
    () => {
      expect(rows).toHaveLength(11);
      for (const advance of [step, wasm]) {
        const full = replayBoxRecording(bytes, { ...options, advance });
        const { world, history, sensorStateHistory, sensorEvents, shapeParts } = full;
        const [sensor, visitor] = shapeParts.keys();
        const children = shapeParts.get(sensor!)!;
        const other = shapeParts.get(visitor!)![0]!;
        const moving = [...full.bodies.values()][1]!;
        const digest = checksum(world);
        expect(children).toHaveLength(3);
        for (const [, t, overlap, leaves, begins, ends, x] of rows) {
          const frame = Number(t);
          seekFrame(world, history, frame);
          expect(getPosition(world, moving)[0]!).toBeCloseTo(Number(x), 6);
          const state = sensorStateHistory.get(frame)!;
          expect(state.visitors.get(sensor!)).toEqual(overlap === '1' ? [visitor!] : []);
          children.forEach((h, i) => {
            const values = Number(leaves) & (1 << i) ? [other] : [];
            expect(full.sensorHistory.get(frame)!.get(h) ?? []).toEqual(values);
            expect(state.childVisitors!.get(h) ?? []).toEqual(values);
          });
          if (frame === 0) continue;
          const events = sensorEvents.filter((e) => e.frame === frame);
          expect(events.filter((e) => e.type === 'sensorBegin')).toHaveLength(Number(begins));
          expect(events.filter((e) => e.type === 'sensorEnd')).toHaveLength(Number(ends));
        }
        expect(full.pairEvents.filter((e) => e.frame === 1)).toHaveLength(0);
        const cut = 9;
        seekFrame(world, history, cut);
        const sensorState = structuredClone(sensorStateHistory.get(cut)!);
        const restart = {
          ...decodeBoxSnapshot(bytes, options),
          sensorState,
          advance: advance === step ? wasm : step,
        };
        const tail = commandsAfterFrame(bytes, cut);
        const resumed = replayBoxCommands(tail, world, restart);
        expect(resumed.sensorEvents).toEqual(
          sensorEvents.filter((e) => e.frame === 10).map((e) => ({ ...e, frame: 1 }))
        );
        expect(resumed.pairEvents).toEqual(
          full.pairEvents.filter((e) => e.frame === 10).map((e) => ({ ...e, frame: 1 }))
        );
        expect(resumed.pairEvents).toHaveLength(3);
        expect(checksum(resumed.world)).toBe(digest);
        expect(() =>
          replayBoxCommands(tail, world, {
            ...restart,
            sensorState: { ...sensorState, childVisitors: new Map([[other, children]]) },
          })
        ).toThrow(/sensor state/);
      }
    },
    60000
  );
}
