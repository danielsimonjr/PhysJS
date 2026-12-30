import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  checksum,
  createWasmStepper,
  decodeBoxSnapshot,
  replayBoxRecording,
  replayBoxCommands,
  restore,
  seekFrame,
  snapshot,
  step,
  type BoxHitEvent,
} from '../src/index';
import { commandsAfterFrame } from './box-frame';

const wasm = createWasmStepper();
const data = (name: string) =>
  readFileSync(new URL('./fixtures/ordered-hits' + name, import.meta.url));
const samples = data('.txt')
  .toString('utf8')
  .trim()
  .split('\n')
  .map((s) => s.split(' '));
const order = { constraintOrder: 'box' } as const;
const options = { ...order, reportHitEvents: true };
function check(h: BoxHitEvent, row: string[], dims: number) {
  expect(h.contactSlot! + 1).toBe(Number(row[3]));
  expect(h.shapeIdA).toBe(BigInt(row[4]!));
  expect(h.shapeIdB).toBe(BigInt(row[5]!));
  expect(h.userMaterialIdA).toBe(dims === 3 ? BigInt(row[6]!) : undefined);
  expect(h.userMaterialIdB).toBe(dims === 3 ? BigInt(row[7]!) : undefined);
  expect(Math.abs(h.approachSpeed - Number(row[8]))).toBeLessThan(1.2e-7);
  for (const [i, n] of h.point.entries())
    expect(Math.abs(n - Number(row[9 + i]))).toBeLessThan(5.1e-7);
  for (const [i, n] of h.normal.entries())
    expect(Math.abs(n - Number(row[12 + i]))).toBeLessThan(1e-6);
}
for (const dims of [2, 3])
  for (const mode of dims === 2 ? [0, 1] : [0, 1, 2]) {
    it(
      'matches Box' + dims + 'D ordered hit slots, positions and thresholds in scene ' + mode,
      () => {
        const bytes = data('-' + mode + '.b' + dims + 'rec');
        const rows = samples.filter((row) => Number(row[0]) === dims && Number(row[1]) === mode);
        const frames = rows.filter((row) => row.length === 4);
        expect(frames).toHaveLength(mode === 2 ? 6 : 9);
        const control = replayBoxRecording(bytes, order);
        expect(control.hitEvents).toEqual([]);
        expect(control.hitThresholdHistory.size).toBe(0);
        const digest = checksum(control.world);
        let first: BoxHitEvent[] | undefined;
        for (const advance of [step, wasm]) {
          const initial = decodeBoxSnapshot(bytes, options);
          expect(initial.reportHitEvents).toBe(true);
          const run = replayBoxCommands(bytes, initial.world, {
            ...initial,
            advance,
            reportContactImpulses: advance === step,
          });
          const { world, hitEvents, history } = run;
          expect(checksum(world)).toBe(digest);
          expect(world.events).toEqual(control.world.events);
          expect(hitEvents).toHaveLength(mode === 2 ? 6 : dims === 2 ? 48 : 41);
          for (const row of frames) {
            const frame = Number(row[2]);
            const expected = rows.filter((r) => Number(r[2]) === frame && r.length > 4);
            const actual = hitEvents.filter((h) => h.frame === frame);
            expect(actual).toHaveLength(Number(row[3]));
            for (const [i, h] of actual.entries()) {
              check(h, expected[i]!, dims);
              expect(run.filterHistory.get(frame)?.get(h.colliderA)?.shapeId).toBe(h.shapeIdA!);
              expect(run.filterHistory.get(frame)?.get(h.colliderB)?.shapeId).toBe(h.shapeIdB!);
            }
          }
          first ??= hitEvents;
          expect(hitEvents).toEqual(first);
          if (advance !== step) continue;
          // A second run with the same native bindings switches to WASM after
          // two shapes swapped slots. A hit subscription changes again later.
          const cut = mode === 2 ? 3 : 5;
          seekFrame(world, history, cut);
          restore(world, snapshot(world));
          const resumed = replayBoxCommands(commandsAfterFrame(bytes, cut), world, {
            ...options,
            advance: wasm,
            continuous: false,
            config: initial.config,
            bodies: run.bodies,
            shapeParts: run.shapeParts,
            ...(dims === 2 && { shapeSlots: run.shapeSlotHistory.get(cut)! }),
            ...run.massHistory.get(cut)!,
            subscriptions: run.subscriptionHistory.get(cut)!,
            hitSpeedThreshold: run.hitThresholdHistory.get(cut)!,
            shapeFilters: run.filterHistory.get(cut)!,
            surfaces: run.surfaceHistory.get(cut)!,
          });
          expect(checksum(resumed.world)).toBe(digest);
          expect(resumed.hitEvents.map((h) => ({ ...h, frame: h.frame + cut }))).toEqual(
            first.filter((h) => h.frame > cut)
          );
        }
      },
      120000
    );
  }
it('bounds threshold checkpoints and requires explicit ordered replay', () => {
  const bytes = data('-0.b2rec');
  const run = replayBoxRecording(bytes, { ...options, capacity: 3 });
  expect([...run.hitThresholdHistory.keys()]).toEqual([7, 8, 9]);
  expect(run.hitSpeedThreshold).toBe(9);
  expect(run.hitEvents.at(0)?.frame).toBe(1);
  expect(() => replayBoxRecording(bytes, { reportHitEvents: true })).toThrow(/ordered/);
  expect(() => decodeBoxSnapshot(bytes, { reportHitEvents: 1 as never })).toThrow(/boolean/);
}, 30000);

it('can resume ordered contacts from checkpoints predating endpoint orientation', () => {
  const bytes = data('-1.b3rec');
  const image = decodeBoxSnapshot(bytes, { ...options, contactSubscriptions: 'creation' });
  const graph = image.world.solver.box3D!;
  const state = graph.allocated!;
  expect(state.pairs.some((p) => p.reversed)).toBe(true);
  graph.allocated = { ...state, pairs: state.pairs.map(({ reversed: _, ...pair }) => pair) };
  restore(image.world, snapshot(image.world));
  const run = replayBoxCommands(bytes, image.world, image);
  // Equal types fall back to the sorted handles for a surviving legacy pair.
  expect(run.hitEvents[0]).toMatchObject({
    shapeIdA: 4294967297n,
    shapeIdB: 8589934593n,
    frame: 1,
  });
  expect(run.hitEvents).toHaveLength(41);
  // Replacing the shape reconstructs the exact native order.
  const later = samples.find((r) => r[0] === '3' && r[1] === '1' && r[2] === '5' && r[3] === '3')!;
  check(
    run.hitEvents.find((h) => h.frame === 5 && h.contactSlot === 2)!,
    later,
    3
  );
}, 30000);
