import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  checksum,
  createWasmStepper,
  decodeBoxSnapshot,
  findContacts,
  getLinearVelocity,
  getPosition,
  replayBoxCommands,
  replayBoxRecording,
  restore,
  seekFrame,
  setBodyContactRecycling,
  setContactRecycleDistance,
  setPosition,
  setRotation,
  snapshot,
  step,
} from '../src/index';
import { commandsAfterFrame } from './box-frame';

const wasm = createWasmStepper();
const read = (name: string) => readFileSync(new URL('./fixtures/' + name, import.meta.url));
const trace = (name: string) =>
  read(name)
    .toString()
    .trim()
    .split('\n')
    .map((s) => s.split(','));
const ordered = {
  constraintOrder: 'box',
  contactSubscriptions: 'creation',
  reportContactEvents: true,
  reportContactImpulses: true,
} as const;
const options = { ...ordered, contactRecycling: 'box' } as const;
const id = (slot: number) => (BigInt(slot) << 32n) | 1n;
const slot = (shape: bigint) => Number(shape >> 32n);
const suffix = (mode: number) => (mode === 2 ? 'fresh-' : mode === 3 ? 'cold-' : '');

for (const d of [2, 3] as const) {
  for (const mode of [0, 1, 2, 3]) {
    const offset = mode === 1 ? 2 : 0;
    const bytes = read('separated-' + mode + '.b' + d + 'rec');
    const rows = trace('separated-' + suffix(mode) + 'b' + d + '.csv').filter(
      ([f]) => Number(f) > offset
    );
    it(
      'matches Box' +
        d +
        'D retained contact events, motion and relaxed impulses for image ' +
        mode,
      () => {
        const initial = decodeBoxSnapshot(bytes, options);
        if (mode === 1) expect(initial.world.solver.manifolds!.size).toBe(4);
        let digest: string | undefined;
        for (const advance of [step, wasm]) {
          const run = replayBoxRecording(bytes, { ...options, advance });
          digest ??= checksum(run.world);
          expect(checksum(run.world)).toBe(digest);
          expect(
            run.contactEvents.map((e) => [
              String(e.frame + offset),
              e.type === 'contactBegin' ? 'B' : 'E',
              String(slot(e.shapeIdA!)),
              String(slot(e.shapeIdB!)),
            ])
          ).toEqual(rows.filter(([, type]) => type !== 'S'));
          for (const [f, k, lane, bodySlot, count, , , impulse, x, v] of rows) {
            if (k !== 'S') continue;
            const frame = Number(f) - offset;
            seekFrame(run.world, run.history, frame);
            const body = run.bodies.get(id(Number(bodySlot)))!;
            const measured = run.contactImpulseHistory
              .get(frame)!
              .filter(
                (point) =>
                  Math.floor((slot(run.shapeFilters.get(point.colliderA)!.shapeId!) - 1) / 2) ===
                  Number(lane)
              );
            expect(measured).toHaveLength(Number(count));
            expect(Math.abs((measured[0]?.normalImpulse ?? 0) - Number(impulse))).toBeLessThan(
              d === 2 ? 1e-7 : 6e-5
            );
            expect(Math.abs(getPosition(run.world, body)[0]! - Number(x))).toBeLessThan(5e-8);
            expect(Math.abs(getLinearVelocity(run.world, body)[0]! - Number(v))).toBeLessThan(5e-7);
          }
          const cut = 3 - offset;
          seekFrame(run.world, run.history, cut);
          restore(run.world, snapshot(run.world));
          // Lane four has a 44 mm gap immediately before the reversal.
          const free = run.bodies.get(id(10))!;
          expect(findContacts(run.world).some((c) => c.bodyA === free || c.bodyB === free)).toBe(
            false
          );
          const saved = structuredClone(run.contactHistory.get(cut)!);
          expect(saved.contactRecycling).toBe('box');
          const resumed = replayBoxCommands(commandsAfterFrame(bytes, cut), run.world, {
            ...ordered,
            ...run.massHistory.get(cut)!,
            config: initial.config,
            advance: advance === step ? wasm : step,
            bodies: run.bodies,
            shapeParts: run.shapeParts,
            shapeFilters: run.filterHistory.get(cut)!,
            surfaces: run.surfaceHistory.get(cut)!,
            subscriptions: run.subscriptionHistory.get(cut)!,
            contactState: saved,
          });
          expect(saved).toEqual(run.contactHistory.get(cut)!);
          expect(checksum(resumed.world)).toBe(digest);
          for (const [frame, points] of resumed.contactImpulseHistory)
            expect(points).toEqual(run.contactImpulseHistory.get(frame + cut)!);
          expect(resumed.contactEvents).toEqual(
            run.contactEvents
              .filter((e) => e.frame > cut)
              .map((e) => ({ ...e, frame: e.frame - cut }))
          );
        }
      },
      30000
    );
  }

  it(
    'preserves ordinary conservative Box' +
      d +
      'D replay and handles all measured callback transitions',
    () => {
      const bytes = read('separated-0.b' + d + 'rec');
      const plain = replayBoxRecording(bytes, ordered);
      const conservative = replayBoxRecording(bytes, {
        ...ordered,
        contactRecycling: 'conservative',
        advance: wasm,
      });
      expect(checksum(plain.world)).toBe(checksum(conservative.world));
      expect(plain.contactHistory.get(1)!.contactRecycling).toBeUndefined();
      seekFrame(plain.world, plain.history, 4);
      expect(getLinearVelocity(plain.world, plain.bodies.get(id(10))!)[0]).toBe(-8);
      expect(getPosition(plain.world, plain.bodies.get(id(10))!)[0]).toBeCloseTo(0.464, 6);
      const counts: number[] = [];
      replayBoxRecording(bytes, {
        ...options,
        advance: (world, dt, hooks) =>
          step(world, dt, {
            ...hooks,
            profile: ({ candidatePairs, manifolds }) => {
              expect(candidatePairs).toBeGreaterThanOrEqual(manifolds);
              counts.push(candidatePairs);
            },
          }),
      });
      expect(Math.max(...counts)).toBe(6);

      const input = read('admission-0.b' + d + 'rec');
      for (const advance of [step, wasm]) {
        const run = replayBoxRecording(input, {
          ...options,
          advance,
          contactCallbacks: 'box',
          customFilter: (a) => !!((a.contactFrame! + Math.floor((slot(a.shapeId!) - 1) / 2)) % 2),
        });
        for (const kind of ['B', 'E']) {
          const events = run.contactEvents
            .filter((e) => e.type === (kind === 'B' ? 'contactBegin' : 'contactEnd'))
            .map((e) => [
              String(e.frame),
              kind,
              String(slot(e.shapeIdA!)),
              String(slot(e.shapeIdB!)),
            ]);
          expect(events).toEqual(trace('admission-b' + d + '.csv').filter(([, k]) => k === kind));
        }
      }
    },
    30000
  );

  it(
    'rejects stale Box' + d + 'D projections after lateral motion, rotation or recycling changes',
    () => {
      const bytes = read('separated-1.b' + d + 'rec');
      for (const edit of ['slide', 'rotate', 'body', 'distance', 'veto']) {
        const initial = decodeBoxSnapshot(bytes, options);
        const { world } = initial;
        const free = initial.bodies.get(id(10))!;
        if (edit === 'slide') setPosition(world, free, [0.529, 12.01, 0].slice(0, d));
        if (edit === 'rotate')
          setRotation(world, free, d === 2 ? [0.1] : [Math.cos(0.05), 0, 0, Math.sin(0.05)]);
        if (edit === 'body') setBodyContactRecycling(world, free, false);
        // 30 mm since the clip exceeds 25 mm, even though each move was just 15 mm.
        if (edit === 'distance') setContactRecycleDistance(world, 0.025);
        const subscriptions = new Map(initial.subscriptions);
        if (edit === 'veto')
          subscriptions.set(id(10), { ...subscriptions.get(id(10))!, preSolve: true });
        const run = replayBoxCommands(bytes, world, {
          ...initial,
          ...options,
          subscriptions,
          preSolve: () => false,
        });
        seekFrame(run.world, run.history, 2);
        expect(getLinearVelocity(run.world, free)[0]).toBe(-8);
      }
    },
    30000
  );
}

it('validates contact recycling and checkpoint mode before stepping', () => {
  const bytes = read('separated-1.b3rec');
  expect(() => decodeBoxSnapshot(bytes, { contactRecycling: 'box' })).toThrow(/creation-time/);
  expect(() =>
    replayBoxRecording(bytes, { ...ordered, contactRecycling: 'always' as never })
  ).toThrow(/recycling/);
  const init = decodeBoxSnapshot(bytes, options);
  const before = checksum(init.world);
  expect(() =>
    replayBoxCommands(bytes, init.world, { ...init, contactRecycling: 'conservative' })
  ).toThrow(/checkpoint/);
  expect(checksum(init.world)).toBe(before);
});
