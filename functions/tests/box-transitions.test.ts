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
  type BoxContactEvent,
  type ColliderHandle,
} from '../src/index';
import { commandsAfterFrame } from './box-frame';

const wasm = createWasmStepper();
const data = (name: string) =>
  readFileSync(new URL('./fixtures/ordered-transitions' + name, import.meta.url));
const samples = data('.txt')
  .toString('utf8')
  .trim()
  .split('\n')
  .map((s) => s.split(' '));
const settings = { constraintOrder: 'box', contactSubscriptions: 'creation' } as const;
const reports = { ...settings, reportContactEvents: true };

// The native event buffers are separate. The fixture lists ends first, in
// delivery order, then begins. A valid ended contact can touch again.
function eventRow(e: BoxContactEvent) {
  return [
    e.frame,
    +(e.type === 'contactBegin'),
    e.contactSlot + 1,
    e.shapeIdA,
    e.shapeIdB,
    +(e.type === 'contactBegin' || e.retained),
  ].map(String);
}

for (const dims of [2, 3])
  for (const mode of dims === 2 ? [0, 1, 3] : [0, 1, 2, 3]) {
    it(
      'matches Box' + dims + 'D ordered transitions in capture ' + mode,
      () => {
        const bytes = data('-' + mode + '.b' + dims + 'rec');
        const options = mode === 3 ? { ...settings, sleepOrder: 'box' as const } : settings;
        const rows = samples.filter((r) => Number(r[0]) === dims && Number(r[1]) === mode);
        const frames = rows.filter((r) => r.length === 5);
        expect(frames).toHaveLength(mode === 3 ? 9 : mode === 2 ? 11 : 13);
        const expected = rows.filter((r) => r.length > 5).map((r) => r.slice(2));
        const control = replayBoxRecording(bytes, options);
        const digest = checksum(control.world);
        expect(control.contactEvents).toEqual([]);
        expect(control.contactHistory.get(1)!.pairs.every((p) => p.touching === undefined)).toBe(
          true
        );
        for (const advance of [step, wasm]) {
          const initial = decodeBoxSnapshot(bytes, { ...options, reportContactEvents: true });
          expect(initial.reportContactEvents).toBe(true);
          const run = replayBoxCommands(bytes, initial.world, {
            ...initial,
            advance,
            reportHitEvents: advance === step,
          });
          const { contactEvents, world } = run;
          expect(checksum(world)).toBe(digest);
          expect(world.events).toEqual(control.world.events);
          expect(run.pairEvents).toEqual(control.pairEvents);
          expect(contactEvents.map(eventRow)).toEqual(expected);
          for (const row of frames) {
            const events = contactEvents.filter((e) => e.frame === Number(row[2]));
            expect(events.filter((e) => e.type === 'contactBegin')).toHaveLength(Number(row[3]));
            expect(events.filter((e) => e.type === 'contactEnd')).toHaveLength(Number(row[4]));
            for (const e of events) {
              // Endpoints keep the original generation across slot reuse.
              const filters = run.filterHistory.get(
                e.type === 'contactBegin' ? e.frame : e.frame - 1
              )!;
              expect(filters.get(e.colliderA)?.shapeId).toBe(e.shapeIdA!);
              expect(filters.get(e.colliderB)?.shapeId).toBe(e.shapeIdB!);
            }
          }
          if (mode === 0) {
            expect(contactEvents.filter((e) => e.frame === 1)).toHaveLength(dims === 2 ? 6 : 5);
            expect(run.pairEvents.filter((e) => e.frame === 1)).toHaveLength(4);
            expect(
              contactEvents
                .filter((e) => e.frame === 3)
                .slice(0, 2)
                .map((e) => e.contactSlot)
            ).toEqual([5, 4]);
          }
          if (mode === 2) {
            expect(contactEvents.map((e) => e.frame)).toEqual([1, 5, 6, 9, 10, 11]);
            expect(new Set(contactEvents.map((e) => e.colliderA)).size).toBe(1);
          }
          if (mode === 3) {
            expect(run.contactHistory.get(5)!.pairs[0]!.touching).toBe(true);
            expect(contactEvents.map((e) => e.frame)).toEqual([3, 4, 7, 8, 9]);
          }
          const cut = mode === 3 ? 5 : mode === 2 ? 4 : advance === step ? 2 : 7;
          seekFrame(world, run.history, cut);
          restore(world, snapshot(world));
          const shapeFilters = run.filterHistory.get(cut)!;
          const shapeParts = new Map<bigint, ColliderHandle[]>();
          for (const [handle, { shapeId }] of shapeFilters) {
            const parts = shapeParts.get(shapeId!) ?? [];
            parts.push(handle);
            shapeParts.set(shapeId!, parts);
          }
          const saved = structuredClone(run.contactHistory.get(cut)!);
          const restart = replayBoxCommands(commandsAfterFrame(bytes, cut), world, {
            ...options,
            reportContactEvents: true,
            advance: advance === step ? wasm : step,
            continuous: false,
            config: initial.config,
            bodies: run.bodies,
            shapeParts,
            shapeFilters,
            ...(dims === 2 && { shapeSlots: run.shapeSlotHistory.get(cut)! }),
            ...(mode === 3 && { sweepState: run.sweepStateHistory.get(cut)! }),
            ...run.massHistory.get(cut)!,
            subscriptions: run.subscriptionHistory.get(cut)!,
            contactState: saved,
            surfaces: run.surfaceHistory.get(cut)!,
          });
          expect(checksum(restart.world)).toBe(digest);
          expect(saved).toEqual(run.contactHistory.get(cut)!);
          expect(restart.contactEvents.map((e) => ({ ...e, frame: e.frame + cut }))).toEqual(
            contactEvents.filter((e) => e.frame > cut)
          );
        }
      },
      120000
    );
  }

it('validates ordered contact options and active subscriptions before replay', () => {
  const bytes = data('-1.b3rec');
  expect(() => decodeBoxSnapshot(bytes, { reportContactEvents: 1 as never })).toThrow(/boolean/);
  expect(() =>
    replayBoxRecording(bytes, { constraintOrder: 'box', reportContactEvents: true })
  ).toThrow(/creation/);
  expect(() =>
    replayBoxRecording(bytes, { contactSubscriptions: 'creation', reportContactEvents: true })
  ).toThrow(/ordered/);
  const initial = decodeBoxSnapshot(bytes, reports);
  const { world, contactState, ...other } = initial;
  const digest = checksum(world);
  expect(() => replayBoxCommands(bytes, world, other)).toThrow(/subscriptions/);
  const state = contactState!;
  for (const patch of [{ touching: 1 as never }, { enabled: false, touching: true }]) {
    const pairs = state.pairs.map((p, i) => (i === 0 ? { ...p, ...patch } : p));
    expect(() =>
      replayBoxCommands(bytes, world, { ...other, contactState: { ...state, pairs } })
    ).toThrow(/subscription/);
  }
  expect(checksum(world)).toBe(digest);
}, 30000);

it('resumes old contact histories without extra begins and bounds new histories', () => {
  const bytes = data('-1.b2rec');
  const legacy = decodeBoxSnapshot(bytes, settings);
  const replay = replayBoxCommands(bytes, legacy.world, {
    ...legacy,
    reportContactEvents: true,
    capacity: 3,
  });
  expect([...replay.contactHistory.keys()]).toEqual([11, 12, 13]);
  expect(replay.contactEvents.map(eventRow)).toEqual(
    samples.filter((r) => r[0] === '2' && r[1] === '1' && r.length > 5).map((r) => r.slice(2))
  );
}, 30000);
