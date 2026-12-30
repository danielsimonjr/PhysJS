import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { commandsAfterFrame } from './box-frame';
import {
  checksum,
  createWasmStepper,
  decodeBoxSnapshot,
  replayBoxCommands,
  replayBoxRecording,
  seekFrame,
  step,
  type BoxContactState,
} from '../src/index';

const creation = { contactSubscriptions: 'creation' } as const;
const wasm = createWasmStepper();
const native = readFileSync(new URL('./fixtures/contact-switch.txt', import.meta.url), 'utf8')
  .trim()
  .split('\n')
  .map((line) => line.split(' ').map(Number));
function load(dims: 2 | 3, name: string) {
  return readFileSync(new URL(`./fixtures/${name}.b${dims}rec`, import.meta.url));
}

// Each bit encodes one horizontal lane, two colliders per lane in insertion order.
// The fourth column records native Contact_IsValid at an end event.
function trace(replay: ReturnType<typeof replayBoxRecording>, offset: number) {
  const rows = native.slice(offset).map(([frame]) => [frame!, 0, 0, 0]);
  for (const { frame, event, retained } of replay.pairEvents) {
    const row = rows[frame - 1]!;
    const bit = 1 << Math.floor((event.colliderA - 1) / 2);
    const column = event.type === 'contactBegin' ? 1 : 2;
    expect(row[column]! & bit).toBe(0);
    row[column] = row[column]! | bit;
    if (event.type === 'contactEnd') expect(typeof retained).toBe('boolean');
    else expect(retained).toBeUndefined();
    if (retained) row[3] = row[3]! | bit;
  }
  return rows;
}

for (const dims of [2, 3] as const) {
  const fresh = load(dims, 'contact-switch');
  const populated = load(dims, 'contact-switch-initial');
  it(`latches Box${dims}D subscriptions on contact allocation, including separated and restored pairs`, () => {
    for (const advance of [step, wasm]) {
      for (const [start, bytes] of [fresh, populated].entries()) {
        const replay = replayBoxRecording(bytes, { ...creation, advance });
        expect(trace(replay, start)).toEqual(native.slice(start));
        for (const [frame, n] of [
          [1, 4],
          [3, 4],
          [5, 0],
          [6, 4],
          [8, 4],
          [12, 0],
        ] as const) {
          const state = replay.contactHistory.get(frame - start)!;
          expect(state.pairs.length).toBe(n);
          expect(state.pairs.filter((p) => p.enabled)).toHaveLength(n / 2);
        }
        // Opting in only changes the subscribed reports.
        const standard = replayBoxRecording(bytes, { advance });
        expect(standard.contactHistory.size).toBe(0);
        expect(standard.pairEvents).not.toEqual(replay.pairEvents);
        expect(checksum(standard.world)).toBe(checksum(replay.world));
        expect(standard.world.events).toEqual(replay.world.events);
      }
    }
    const usual = replayBoxRecording(fresh);
    const explicit = replayBoxRecording(fresh, { contactSubscriptions: 'detection' });
    expect(usual.pairEvents).toEqual(explicit.pairEvents);
    expect(usual.pairEvents.filter((p) => p.frame === 2)).toHaveLength(2);
  }, 60000);
  it(`resumes Box${dims}D switches at every frame with detached, capacity-bounded history`, () => {
    const image = decodeBoxSnapshot(populated, creation);
    const initial = structuredClone(image.contactState);
    expect(initial?.pairs).toHaveLength(4);
    expect(initial?.bounds.size).toBe(8);
    expect(image.world.solver.touching.size).toBe(2);
    const full = replayBoxCommands(populated, image.world, image);
    expect(full.contactHistory.get(0)).toEqual(initial);
    const final = checksum(full.world);
    for (let cut = 1; cut < 11; cut++) {
      seekFrame(full.world, full.history, cut);
      const resumed = replayBoxCommands(commandsAfterFrame(populated, cut), full.world, {
        ...image,
        ...full.massHistory.get(cut)!,
        advance: wasm,
        subscriptions: full.subscriptionHistory.get(cut)!,
        shapeFilters: full.filterHistory.get(cut)!,
        contactState: full.contactHistory.get(cut)!,
        capacity: 2,
      });
      expect(trace(resumed, cut + 1)).toEqual(native.slice(cut + 1));
      expect(checksum(resumed.world)).toBe(final);
      expect([...resumed.contactHistory.keys()]).toEqual([10 - cut, 11 - cut]);
    }
    expect(image.contactState).toEqual(initial);
  }, 60000);
  it(`rejects invalid Box${dims}D contact bindings without mutating the source image`, () => {
    const image = decodeBoxSnapshot(populated, creation);
    const before = checksum(image.world);
    const state = image.contactState!;
    const first = state.pairs[0]!;
    const invalid: BoxContactState[] = [
      { ...state, bounds: new Map() },
      {
        ...state,
        bounds: new Map(state.bounds).set(first.colliderA, { min: [0, 1, 0], max: [0, 0, 0] }),
      },
      { ...state, pairs: [...state.pairs, first] },
      { ...state, pairs: [{ ...first, colliderA: first.colliderB }] },
      { ...state, pairs: [{ ...first, enabled: 3 as never }] },
    ];
    for (const contactState of invalid)
      expect(() => replayBoxCommands(populated, image.world, { ...image, contactState })).toThrow(
        'Box contact'
      );
    expect(() => replayBoxRecording(populated, { contactSubscriptions: 'late' as never })).toThrow(
      'subscriptions mode'
    );
    expect(checksum(image.world)).toBe(before);
  });
  it(`keeps Box${dims}D sensor timing and pre-solve vetoes independent of solid subscriptions`, () => {
    const bytes = load(dims, 'subscriptions');
    for (const sensorTiming of ['detection', 'frame-end'] as const) {
      const options = { sensorTiming, preSolve: () => false };
      const standard = replayBoxRecording(bytes, options);
      const replay = replayBoxRecording(bytes, { ...options, ...creation });
      expect(replay.sensorHistory).toEqual(standard.sensorHistory);
      expect(replay.pairEvents.filter((p) => p.event.type.startsWith('sensor'))).toEqual(
        standard.pairEvents.filter((p) => p.event.type.startsWith('sensor'))
      );
      expect(checksum(replay.world)).toBe(checksum(standard.world));
    }
  });
}

it('keeps one Box3D mesh contact across a triangle boundary and a brief gap', () => {
  const bytes = load(3, 'contact-switch-mesh');
  const mesh = readFileSync(new URL('./fixtures/contact-switch-mesh.txt', import.meta.url), 'utf8')
    .trim()
    .split('\n')
    .map((line) => line.split(' ').map(Number));
  for (const advance of [step, wasm]) {
    const replay = replayBoxRecording(bytes, { ...creation, advance });
    const rows = mesh.map(([frame]) => {
      const reports = replay.pairEvents.filter((e) => e.frame === frame);
      return [
        frame,
        reports.filter((e) => e.event.type === 'contactBegin').length,
        reports.filter((e) => e.event.type === 'contactEnd').length,
        reports.filter((e) => e.retained).length,
      ];
    });
    expect(rows).toEqual(mesh);
    expect(replay.contactHistory.get(2)?.pairs).toHaveLength(1);
    expect(replay.contactHistory.get(3)?.bounds.size).toBe(2);
  }
});

it('keeps individual proxies for compound sphere and capsule children', () => {
  const bytes = load(3, 'moving-palette');
  const replay = replayBoxRecording(bytes, creation);
  const initial = [...replay.contactHistory.get(0)!.bounds.values()];
  expect(initial).toHaveLength(2);
  expect(initial[0]).not.toEqual(initial[1]);
  expect(replay.contactHistory.get(3)!.bounds.size).toBe(1);
});
