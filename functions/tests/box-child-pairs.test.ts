import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  checksum,
  createWasmStepper,
  decodeBoxSnapshot,
  getLinearVelocity,
  replayBoxCommands,
  replayBoxRecording,
  restore,
  seekFrame,
  snapshot,
  step,
  type BoxFilterShape,
} from '../src/index';
import { commandsAfterFrame } from './box-frame';

const wasm = createWasmStepper();
const read = (file: string) => readFileSync(new URL('./fixtures/child-' + file, import.meta.url));
const ordered = {
  constraintOrder: 'box',
  contactSubscriptions: 'creation',
  contactCallbacks: 'box',
  reportContactEvents: true,
} as const;
const id = (n: number) => (BigInt(n) << 32n) | 1n;

function trace(deny: boolean, offset: number) {
  const queries: number[][] = [];
  function customFilter(a: BoxFilterShape, b: BoxFilterShape) {
    expect(a.shapeId).toBe(id(1));
    expect(b.shapeId).toBe(id(2));
    expect(a.childBounds).toBeUndefined();
    const tick = a.contactFrame! + offset;
    (queries[tick] ??= []).push(a.childIndex!);
    return !(deny && (tick === 3 || tick === 9));
  }
  return { queries, customFilter };
}
for (const mode of [0, 1])
  for (const cut of [0, 5]) {
    const input = read('pairs-' + mode + '-' + cut + '.b3rec');
    const offset = cut ? cut - 1 : 0;
    for (const deny of [false, true]) {
      const rows = read((deny ? 'veto-' : 'pairs-') + mode + '.csv')
        .toString()
        .trim()
        .split('\n')
        .slice(1)
        .map(
          (s) =>
            s.split(',').map(Number) as [
              number,
              number,
              number,
              number,
              number,
              number,
              number,
              ...number[],
            ]
        )
        .filter(([t]) => t > offset);
      it(`matches Box3D compound leaf slots, callbacks and response, rotation ${mode} image ${cut} veto ${deny}`, () => {
        const image = decodeBoxSnapshot(input, ordered);
        Object.assign(image.world.solver, {
          options: { ...image.world.solver.options, broadphase: mode ? 'tree' : 'sweep' },
        });
        let reference: string | undefined;
        for (const advance of [step, wasm]) {
          const log = trace(deny, offset);
          const run = replayBoxCommands(input, image.world, {
            ...image,
            ...ordered,
            customFilter: log.customFilter,
            advance,
          });
          const { world, history, contactEvents, bodies, shapeFilters } = run;
          reference ??= checksum(world);
          expect(checksum(world)).toBe(reference);
          const parts = run.shapeParts.get(id(1))!;
          const leaves = parts.map((h) => shapeFilters.get(h)!.childBounds !== undefined);
          // The two mesh triangles share the second child and occupy one slot.
          expect(leaves).toEqual([true, true, false, true, true, true]);
          expect(log.queries[9]).toEqual([4, 1]);
          for (const [t, calls, begin, end, capacity, vx, vy, ...slots] of rows) {
            const frame = t - offset;
            seekFrame(world, history, frame);
            expect(log.queries[t] ?? []).toHaveLength(calls);
            expect(
              contactEvents
                .filter((e) => e.frame === frame && e.type === 'contactBegin')
                .map((e) => e.contactSlot + 1)
            ).toEqual(begin ? [begin] : []);
            expect(
              contactEvents
                .filter((e) => e.frame === frame && e.type === 'contactEnd')
                .map((e) => e.contactSlot + 1)
            ).toEqual(end ? [end] : []);
            const actual = [0, 0, 0, 0, 0];
            const allocated = world.solver.box3D!.allocated!.pairs;
            expect(allocated).toHaveLength(capacity);
            for (const pair of allocated) {
              const child =
                shapeFilters.get(pair.colliderA)!.childIndex ??
                shapeFilters.get(pair.colliderB)!.childIndex!;
              actual[child] = pair.slot! + 1;
            }
            expect(actual).toEqual(slots);
            const v = getLinearVelocity(world, bodies.get(id(2))!);
            expect(Math.hypot(v[0]! - vx, v[1]! - vy)).toBeLessThan(1e-7);
          }
          const mark = 6 - offset;
          seekFrame(world, history, mark);
          restore(world, snapshot(world));
          const restarted = trace(deny, offset);
          const tail = replayBoxCommands(commandsAfterFrame(input, mark), world, {
            ...image,
            ...ordered,
            ...run.massHistory.get(mark)!,
            bodies,
            shapeParts: run.shapeParts,
            shapeFilters: structuredClone(run.filterHistory.get(mark)!),
            subscriptions: run.subscriptionHistory.get(mark)!,
            surfaces: run.surfaceHistory.get(mark)!,
            contactState: structuredClone(run.contactHistory.get(mark)!),
            customFilter: restarted.customFilter,
            advance: advance === step ? wasm : step,
          });
          expect(restarted.queries.slice(7)).toEqual(log.queries.slice(7));
          expect(tail.contactEvents).toEqual(
            contactEvents
              .filter((e) => e.frame > mark)
              .map((e) => ({ ...e, frame: e.frame - mark }))
          );
          expect(checksum(tail.world)).toBe(reference);
        }
      }, 30000);
    }
    it(`preserves ordinary compound playback, rotation ${mode} image ${cut}`, () => {
      const ts = replayBoxRecording(input);
      expect(checksum(replayBoxRecording(input, { advance: wasm }).world)).toBe(checksum(ts.world));
      for (const f of ts.shapeFilters.values()) expect(f.childBounds).toBeUndefined();
    }, 30000);
  }
it('checks compound contact bounds and reads older bindings without the local tree', () => {
  const input = read('pairs-0-5.b3rec');
  const image = decodeBoxSnapshot(input, ordered);
  const h = image.shapeParts!.get(id(1))![1]!;
  const edits = new Map(image.shapeFilters);
  const initial = edits.get(h)!;
  edits.set(h, { ...initial, childBounds: { min: [1, 0, 0], max: [0, 0, 0] } });
  const load = () =>
    replayBoxCommands(input, image.world, { ...image, ...ordered, shapeFilters: edits });
  expect(load).toThrow('invalid Box compound contact bounds');
  const { childBounds: _, ...missing } = initial;
  edits.set(h, missing);
  expect(load).toThrow('incomplete Box compound contact bounds');
  for (const [handle, { childBounds: _box, ...old }] of edits) edits.set(handle, old);
  expect(load().world.steps).toBeGreaterThan(0);
});
