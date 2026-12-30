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
  type BoxMixCallback,
} from '../src/index';
import { commandsAfterFrame } from './box-frame';

const settings = {
  constraintOrder: 'box',
  contactCallbacks: 'box',
  contactSubscriptions: 'creation',
  contactRecycling: 'box',
  reportContactEvents: true,
} as const;
const file = (name: string) => readFileSync(new URL('./fixtures/empty-' + name, import.meta.url));
const id = (n: number) => (BigInt(n) << 32n) | 1n;
const wasm = createWasmStepper();

function observe(advance: typeof step, base: number, veto: boolean) {
  const calls: number[][] = [];
  let current: number[] = [],
    lane = -1;
  const run: typeof step = (world, dt, hooks) => {
    current = [0, 0, 0, 0, 0];
    calls.push(current);
    advance(world, dt, hooks);
  };
  const mix =
    (digit: number): BoxMixCallback =>
    (_a, x, _b, y) => {
      expect(x).toBe(y);
      lane = Number(x);
      current[lane] = current[lane]! * 10 + digit;
      return 0;
    };
  return {
    calls,
    hooks: {
      advance: run,
      frictionCallback: mix(1),
      restitutionCallback: mix(2),
      preSolve: () => {
        expect(current[lane]! % 100).toBe(12);
        current[lane] = current[lane]! * 10 + 3;
        const frame = base + calls.length;
        return (
          !veto || !((frame === 3 && lane === 1) || (frame === 9 && (lane === 3 || lane === 4)))
        );
      },
    },
  };
}

for (const d of [2, 3]) {
  for (const variant of ['fresh', 'loaded', 'veto'] as const) {
    const base = variant === 'loaded' ? 2 : 0;
    const veto = variant === 'veto';
    const bytes = file('round-' + (base ? 3 : 0) + '.b' + d + 'rec');
    const rows = file((veto ? 'veto' : 'round') + '-b' + d + '.csv')
      .toString()
      .trim()
      .split('\n')
      .slice(1 + 5 * base)
      .map((line) => line.split(',').map(Number));
    it(
      'matches Box' + d + 'D empty and occupied ball clips with ' + variant + ' state',
      () => {
        let digest: string | undefined;
        for (const advance of [step, wasm]) {
          const { calls, hooks } = observe(advance, base, veto);
          const r = replayBoxRecording(bytes, { ...settings, ...hooks });
          const { world, history } = r;
          digest ??= checksum(world);
          expect(checksum(world)).toBe(digest);
          for (const row of rows) {
            const i = row[1]!,
              frame = row[0]! - base;
            if (!i) seekFrame(world, history, frame);
            expect(calls[frame - 1]![i]).toBe(row[4]!);
            const vx = getLinearVelocity(world, r.bodies.get(id(2 * i + 2 - (i % 2)))!)[0]!;
            expect(Math.abs(vx - row[5]!)).toBeLessThan(1e-6);
            const a = r.shapes.get(id(2 * i + 1))!,
              b = r.shapes.get(id(2 * i + 2))!;
            const low = Math.min(a, b),
              high = Math.max(a, b);
            const pairs = r.contactHistory
              .get(frame)!
              .pairs.filter((p) => p.colliderA === low && p.colliderB === high);
            expect(pairs).toHaveLength(row[2]!);
            expect(Number(pairs[0]?.touching)).toBe(row[3]!);
            const impulses = world.solver.cache.get(low + ':' + high) ?? [];
            expect(impulses).toHaveLength(row[3]!);
            expect(Math.abs((impulses[0]?.normal ?? 0) - row[6]!)).toBeLessThan(
              d === 2 ? 1e-7 : 1.4e-5
            );
          }
          if (!veto) continue;
          // Restart after the frame-three veto and before the contact in
          // lanes two and three has activated. The other backend continues.
          const cut = 4;
          seekFrame(world, history, cut);
          restore(world, snapshot(world));
          const contactState = structuredClone(r.contactHistory.get(cut)!);
          const next = observe(advance === step ? wasm : step, cut, true);
          const initial = decodeBoxSnapshot(bytes, settings);
          const resume = () =>
            replayBoxCommands(commandsAfterFrame(bytes, cut), world, {
              ...initial,
              ...settings,
              ...r.massHistory.get(cut)!,
              bodies: r.bodies,
              shapeParts: r.shapeParts,
              shapeSlots: r.shapeSlotHistory.get(cut)!,
              shapeFilters: r.filterHistory.get(cut)!,
              surfaces: r.surfaceHistory.get(cut)!,
              subscriptions: r.subscriptionHistory.get(cut)!,
              jointState: r.jointHistory.get(cut)!,
              contactState,
              ...next.hooks,
            });
          const empty = contactState.pairs.filter((p) => p.emptyRoundPose);
          expect(empty).toHaveLength(d === 2 ? 2 : 3);
          const p = empty[0]!,
            pose = p.emptyRoundPose!;
          for (const invalid of [
            pose.slice(1),
            [NaN, ...pose.slice(1)],
            Array<number>(11).fill(0),
          ]) {
            Reflect.set(p, 'emptyRoundPose', invalid);
            expect(resume).toThrow('invalid Box empty round pose');
          }
          Reflect.set(p, 'emptyRoundPose', pose);
          const tail = resume();
          expect(next.calls).toEqual(calls.slice(cut));
          expect(checksum(tail.world)).toBe(digest);
          expect(tail.contactEvents.map((e) => ({ ...e, frame: e.frame + cut }))).toEqual(
            r.contactEvents.filter((e) => e.frame > cut)
          );
        }
      },
      30000
    );
  }
  it(
    'requires both Box' + d + 'D replay options to defer a fresh clip',
    () => {
      const bytes = file('round-3.b' + d + 'rec');
      for (const change of [
        { contactCallbacks: 'detection' },
        { contactRecycling: 'conservative' },
      ] as const) {
        const r = replayBoxRecording(bytes, { ...settings, ...change });
        expect(r.contactHistory.get(1)!.pairs.filter((p) => p.touching)).toHaveLength(5);
      }
      const initial = decodeBoxSnapshot(bytes, settings);
      const state = structuredClone(initial.contactState!);
      const empty = state.pairs.filter((p) => p.emptyRoundPose);
      expect(empty).toHaveLength(3);
      for (const p of empty) Reflect.deleteProperty(p, 'emptyRoundPose');
      const resumed = replayBoxCommands(bytes, initial.world, {
        ...initial,
        ...settings,
        contactState: state,
      });
      expect(resumed.contactHistory.get(1)!.pairs.filter((p) => p.touching)).toHaveLength(5);
    },
    30000
  );
}
