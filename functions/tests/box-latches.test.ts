import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  checksum,
  createWasmStepper,
  decodeBoxSnapshot,
  getLinearVelocity,
  getPosition,
  isBodyContactRecyclingEnabled,
  replayBoxCommands,
  replayBoxRecording,
  restore,
  seekFrame,
  snapshot,
  step,
  type BoxContactState,
} from '../src/index';
import { commandsAfterFrame } from './box-frame';

const read = (name: string) => readFileSync(new URL('./fixtures/latches-' + name, import.meta.url));
const wasm = createWasmStepper();
const ordered = {
  constraintOrder: 'box',
  contactSubscriptions: 'creation',
  reportContactEvents: true,
} as const;
const options = { ...ordered, contactRecycling: 'box' } as const;
const slot = (value: bigint) => Number(value >> 32n);
const id = (i: number) => (BigInt(i) << 32n) | 1n;

for (const d of [2, 3]) {
  for (const mode of [0, 1, 2, 3]) {
    const bytes = read(mode + '.b' + d + 'rec');
    const offset = mode === 1 ? 2 : mode === 3 ? 10 : 0;
    const rows = read((mode === 2 ? 'fresh-' : '') + 'b' + d + '.csv')
      .toString()
      .trim()
      .split('\n')
      .map((s) => s.split(','))
      .filter(([t]) => Number(t) > offset);
    it(
      'matches Box' + d + 'D material edits and contact recycling latches in capture ' + mode,
      () => {
        const init = decodeBoxSnapshot(bytes, options);
        let digest: string | undefined;
        for (const advance of [step, wasm]) {
          const run = replayBoxRecording(bytes, { ...options, advance });
          digest ??= checksum(run.world);
          expect(checksum(run.world)).toBe(digest);
          expect(run.contactHistory.get(0)).toEqual(init.contactState!);
          const laneOf = (pair: BoxContactState['pairs'][number]) =>
            Math.floor((slot(run.shapeFilters.get(pair.colliderA)!.shapeId!) - 1) / 2);
          for (const kind of ['B', 'E']) {
            const reports = run.contactEvents
              .filter((e) => e.type === (kind === 'B' ? 'contactBegin' : 'contactEnd'))
              .map((e) => [
                String(e.frame + offset),
                kind,
                String(slot(e.shapeIdA!)),
                String(slot(e.shapeIdB!)),
              ]);
            expect(reports).toEqual(rows.filter(([, k]) => k === kind));
          }
          for (const [t, kind, index, b, enabled, capacity, touching, x, y, vx, vy] of rows) {
            if (kind !== 'S') continue;
            const frame = Number(t) - offset;
            const lane = Number(index);
            seekFrame(run.world, run.history, frame);
            const body = run.bodies.get(id(Number(b)))!;
            expect(isBodyContactRecyclingEnabled(run.world, body)).toBe(!!Number(enabled));
            const pairs = run.contactHistory.get(frame)!.pairs.filter((p) => laneOf(p) === lane);
            expect(pairs).toHaveLength(Number(capacity));
            expect(pairs[0]!.touching).toBe(!!Number(touching));
            // Body switches change on frame 2, contact switches on reallocation at 9.
            expect(pairs[0]!.recycle).toBe(Number(t) < 9 ? !(lane % 2) : !!(lane % 2));
            const p = getPosition(run.world, body),
              v = getLinearVelocity(run.world, body);
            expect(Math.abs(p[0]! - Number(x))).toBeLessThan(5e-7);
            expect(Math.abs(p[1]! - Number(y))).toBeLessThan(5e-7);
            const gap = d === 2 && mode !== 2 && lane === 3 && Number(t) === 12;
            expect(Math.abs(v[0]! - Number(vx))).toBeLessThan(gap ? 2e-4 : 2e-6);
            expect(Math.abs(v[1]! - Number(vy))).toBeLessThan(gap ? 0.0042 : 2e-6);
          }
          const cut = mode === 1 ? 6 : mode === 3 ? 1 : mode === 2 ? 10 : 2;
          seekFrame(run.world, run.history, cut);
          restore(run.world, snapshot(run.world));
          const saved = structuredClone(run.contactHistory.get(cut)!);
          if (mode === 0) {
            const target = run.shapeParts.get(id(1))![0]!;
            expect(run.world.colliders.byHandle.get(target)!.restitution).toBe(0.75);
            expect(saved.pairs.find((p) => laneOf(p) === 0)!.material!.restitution).toBe(0);
          }
          const tail = replayBoxCommands(commandsAfterFrame(bytes, cut), run.world, {
            ...ordered,
            ...run.massHistory.get(cut)!,
            config: init.config,
            subscriptions: run.subscriptionHistory.get(cut)!,
            surfaces: run.surfaceHistory.get(cut)!,
            bodies: run.bodies,
            shapeParts: run.shapeParts,
            shapeFilters: run.filterHistory.get(cut)!,
            contactState: saved,
            advance: advance === step ? wasm : step,
          });
          expect(saved).toEqual(run.contactHistory.get(cut)!);
          expect(checksum(tail.world)).toBe(digest);
          for (const [frame, state] of tail.contactHistory)
            expect(state).toEqual(run.contactHistory.get(frame + cut)!);
        }
      },
      30000
    );
  }
  it(
    'keeps Box' + d + 'D body updates immediate in ordinary replay and validates saved materials',
    () => {
      const bytes = read('1.b' + d + 'rec');
      const ordinary = replayBoxRecording(bytes, ordered);
      const state = ordinary.contactHistory.get(1)!;
      expect(state.pairs.every((p) => p.material === undefined && p.recycle === undefined)).toBe(
        true
      );
      seekFrame(ordinary.world, ordinary.history, 1);
      expect(getLinearVelocity(ordinary.world, ordinary.bodies.get(id(2))!)[0]).toBeCloseTo(0.5, 5);
      const init = decodeBoxSnapshot(bytes, options);
      const saved = init.contactState!;
      const index = saved.pairs.findIndex((p) => p.material !== undefined);
      const pair = saved.pairs[index]!;
      const base = pair.material!;
      const digest = checksum(init.world);
      for (const patch of [
        { recycle: 1 as never },
        { recycle: false },
        { material: { ...base, friction: -1 } },
        { material: { ...base, restitution: NaN } },
        { material: { ...base, rollingFriction: Infinity } },
        { material: { ...base, relativeSurfaceVelocity: [0] } },
      ]) {
        const pairs = [...saved.pairs];
        pairs[index] = { ...pair, ...patch };
        expect(() =>
          replayBoxCommands(bytes, init.world, { ...init, contactState: { ...saved, pairs } })
        ).toThrow(/contact/);
      }
      expect(checksum(init.world)).toBe(digest);
    },
    30000
  );
}
