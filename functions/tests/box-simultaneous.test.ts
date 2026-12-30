import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  checksum,
  createWasmStepper,
  decodeBoxSnapshot,
  getPosition,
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

const read = (file: string) => readFileSync(new URL('./fixtures/simul-' + file, import.meta.url));
const key = (slot: number, generation = 1) => (BigInt(slot) << 32n) | BigInt(generation);
const wasm = createWasmStepper();
const options = {
  constraintOrder: 'box',
  contactSubscriptions: 'creation',
  contactCallbacks: 'box',
  reportContactEvents: true,
  reportContactImpulses: true,
} as const;
function callbacks(offset: number) {
  const calls: bigint[][] = [];
  function customFilter(a: BoxFilterShape, b: BoxFilterShape) {
    expect(a.shapeId).toBe(key(1));
    (calls[a.contactFrame! + offset] ??= []).push(b.shapeId!);
    return true;
  }
  return { calls, customFilter };
}

for (const reuse of [0, 1])
  for (const start of [0, 2]) {
    const input = read(reuse + '-' + start + '.b3rec');
    const offset = start ? start - 1 : 0;
    const rows = read(reuse + '.csv')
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
            number,
            number,
            number,
            number,
          ]
      )
      .filter(([t]) => t > offset);
    it(`matches Box3D simultaneous proxy moves after dense swaps, reuse ${reuse} image ${start}`, () => {
      const initial = decodeBoxSnapshot(input, options);
      let hash: string | undefined;
      for (const advance of [step, wasm]) {
        const log = callbacks(offset);
        const run = replayBoxCommands(input, initial.world, {
          ...initial,
          ...options,
          advance,
          customFilter: log.customFilter,
        });
        const { world, history, bodies, contactHistory, contactEvents } = run;
        hash ??= checksum(world);
        expect(checksum(world)).toBe(hash);
        expect(run.sweepStateHistory.size).toBe(0);
        // Remove the first and third moving bodies, swap the tails into their
        // holes, then append both owners. Handles differ from dense indices.
        expect(contactHistory.get(1 - offset)!.awakeBodies).toEqual(
          [6, 3, 5, 2, 4].map((slot) => bodies.get(key(slot))!)
        );
        for (const [t, slot, gen, rank, begin, end, capacity, touch, impulse, v, x] of rows) {
          const frame = t - offset;
          if (slot === 2) seekFrame(world, history, frame);
          const shape = key(slot, gen),
            collider = run.shapes.get(shape)!;
          const body = bodies.get(key(2 + Math.floor((slot - 2) / 2)))!;
          const owns = (p: { colliderA: number; colliderB: number }) =>
            p.colliderA === collider || p.colliderB === collider;
          expect((log.calls[t]?.indexOf(shape) ?? -1) + 1).toBe(rank);
          const events = contactEvents.filter((e) => e.frame === frame && owns(e));
          expect(
            events.filter((e) => e.type === 'contactBegin').map((e) => e.contactSlot + 1)
          ).toEqual(begin ? [begin] : []);
          expect(
            events.filter((e) => e.type === 'contactEnd').map((e) => e.contactSlot + 1)
          ).toEqual(end ? [end] : []);
          // The native shape capacity getter returns the owning body's total.
          expect(
            contactHistory
              .get(frame)!
              .pairs.filter((pair) =>
                [pair.colliderA, pair.colliderB].some(
                  (h) => world.colliders.byHandle.get(h)!.body === body
                )
              )
          ).toHaveLength(capacity);
          const active = world.solver.box3D!.allocated!.pairs.find(owns);
          expect(active ? active.slot! + 1 : 0).toBe(touch);
          const report = run.contactImpulseHistory.get(frame)!.find(owns);
          expect(Math.abs((report?.normalImpulse ?? 0) - impulse)).toBeLessThan(6e-6);
          expect(Math.abs(getLinearVelocity(world, body)[0]! - v)).toBeLessThan(1e-8);
          expect(Math.abs(getPosition(world, body)[0]! - x)).toBeLessThan(1e-8);
        }
        // Resume between the integration pass and the ten simultaneous contacts.
        const cut = 3 - offset;
        seekFrame(world, history, cut);
        restore(world, snapshot(world));
        const next = callbacks(offset);
        const saved = structuredClone(contactHistory.get(cut)!);
        const tail = replayBoxCommands(commandsAfterFrame(input, cut), world, {
          ...initial,
          ...options,
          ...run.massHistory.get(cut)!,
          bodies,
          shapeParts: run.shapeParts,
          shapeFilters: run.filterHistory.get(cut)!,
          subscriptions: run.subscriptionHistory.get(cut)!,
          surfaces: run.surfaceHistory.get(cut)!,
          contactState: saved,
          customFilter: next.customFilter,
          advance: advance === step ? wasm : step,
        });
        expect(next.calls.slice(4)).toEqual(log.calls.slice(4));
        expect(saved).toEqual(contactHistory.get(cut)!);
        for (const [f, impulses] of tail.contactImpulseHistory)
          expect(impulses).toEqual(run.contactImpulseHistory.get(f + cut)!);
        expect(checksum(tail.world)).toBe(hash);
      }
    }, 30000);
    it(`preserves ordinary replay and shares the active body order with CCD, reuse ${reuse} image ${start}`, () => {
      const ts = replayBoxRecording(input);
      expect(checksum(replayBoxRecording(input, { advance: wasm }).world)).toBe(checksum(ts.world));
      const withSweeps = replayBoxRecording(input, { ...options, sweepOrder: 'box' });
      for (const [frame, state] of withSweeps.contactHistory)
        expect(state.awakeBodies).toEqual(withSweeps.sweepStateHistory.get(frame)!.awakeBodies!);
    }, 30000);
  }
it('validates saved sweep and contact body order before replay and accepts legacy checkpoints', () => {
  const bytes = read('1-2.b3rec');
  const init = decodeBoxSnapshot(bytes, { ...options, sweepOrder: 'box' });
  const { awakeBodies, ...legacy } = init.contactState!;
  const reverse = [...awakeBodies!].reverse();
  const load = (contactState: typeof init.contactState) =>
    replayBoxCommands(bytes, init.world, { ...init, ...options, contactState: contactState! });
  expect(() => load({ ...legacy, awakeBodies: reverse })).toThrow('awake body order');
  expect(() => load({ ...legacy, awakeBodies: reverse.slice(1) })).toThrow('awake body order');
  expect(load(legacy).contactHistory.get(0)!.awakeBodies).toEqual(awakeBodies!);
  const old = decodeBoxSnapshot(bytes, options);
  const stale = [...awakeBodies!];
  stale[0] = stale[1]!;
  expect(() =>
    replayBoxCommands(bytes, old.world, {
      ...old,
      ...options,
      contactState: { ...legacy, awakeBodies: stale },
    })
  ).toThrow('awake body order');
});
