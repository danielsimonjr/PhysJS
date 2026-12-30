import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  checksum,
  createWasmStepper,
  decodeBoxSnapshot,
  getAngularVelocity,
  getAxisLocks,
  getBodyType,
  getJoint,
  getLinearVelocity,
  getPosition,
  isBodyEnabled,
  replayBoxCommands,
  replayBoxRecording,
  restore,
  seekFrame,
  setAxisLocks,
  snapshot,
  step,
  type AxisLocks,
} from '../src/index';
import { commandsAfterFrame } from './box-frame';
const read = (name: string) => readFileSync(new URL('./fixtures/locks-' + name, import.meta.url));
const wasm = createWasmStepper();
const ordered = { constraintOrder: 'box', sleepOrder: 'box', reportContactImpulses: true } as const;
const options = { ...ordered, motionLockTiming: 'box' } as const;
const id = (slot: number) => (BigInt(slot) << 32n) | 1n;
type Sample = [
  frame: number,
  lane: number,
  slot: number,
  type: number,
  enabled: number,
  flags: number,
  x: number,
  y: number,
  z: number,
  vx: number,
  vy: number,
  vz: number,
  wx: number,
  wz: number,
  count: number,
  fx: number,
];
function mask({ translation: t, rotation: r }: Required<AxisLocks>) {
  const rot =
    typeof r === 'boolean'
      ? r
        ? t.length === 2
          ? 32
          : 56
        : 0
      : Number(r[0]) * 8 + Number(r[1]) * 16 + Number(r[2]) * 32;
  return rot + Number(t[0]) + Number(t[1]) * 2 + Number(t[2] ?? false) * 4;
}
for (const d of [2, 3]) {
  for (const mode of [0, 1, 2, 3, 4]) {
    const bytes = read(mode + '.b' + d + 'rec');
    const offset = mode === 1 ? 1 : mode === 2 || mode === 4 ? 5 : 0;
    const rows = read((mode >= 3 ? 'forced-' : '') + 'b' + d + '.csv')
      .toString()
      .trim()
      .split('\n')
      .map((s) => s.split(',').map(Number) as Sample);
    it(
      'keeps Box' +
        d +
        'D motion locks through type changes and active constraints in capture ' +
        mode,
      () => {
        const initial = decodeBoxSnapshot(bytes, options);
        expect(initial.motionLockTiming).toBe('box');
        const before = checksum(initial.world);
        let digest: string | undefined;
        for (const advance of [step, wasm]) {
          const full = replayBoxRecording(bytes, { ...options, advance });
          const { world, history, bodies, joints } = full;
          digest ??= checksum(world);
          expect(checksum(world)).toBe(digest);
          expect(full.motionLockTiming).toBe('box');
          for (const [
            f,
            lane,
            slot,
            type,
            enabled,
            flags,
            x,
            y,
            z,
            vx,
            vy,
            vz,
            wx,
            wz,
            count,
            fx,
          ] of rows) {
            if (f < offset) continue;
            const frame = f - offset;
            seekFrame(world, history, frame);
            const body = bodies.get(id(slot))!;
            expect(getBodyType(world, body)).toBe(
              (['static', 'kinematic-velocity', 'dynamic'] as const)[type]!
            );
            expect(isBodyEnabled(world, body)).toBe(Boolean(enabled));
            expect(mask(getAxisLocks(world, body))).toBe(flags);
            const p = getPosition(world, body),
              v = getLinearVelocity(world, body),
              w = getAngularVelocity(world, body);
            for (const [i, expected] of [x, y, z].entries())
              expect(Math.abs((p[i] ?? 0) - expected)).toBeLessThan(4e-7);
            for (const [i, expected] of [vx, vy, vz].entries())
              expect(Math.abs((v[i] ?? 0) - expected)).toBeLessThan(4e-7);
            expect(Math.abs((d === 2 ? 0 : w[0]!) - wx)).toBeLessThan(4e-7);
            expect(Math.abs(w.at(-1)! - wz)).toBeLessThan(4e-7);
            if (!frame) continue;
            expect(
              full.contactImpulseHistory
                .get(frame)!
                .filter(
                  (p) =>
                    world.colliders.byHandle.get(p.colliderA)!.body === body ||
                    world.colliders.byHandle.get(p.colliderB)!.body === body
                )
            ).toHaveLength(count);
            if (lane === 2) {
              const reaction = getJoint(world, [...joints.values()][0]!)!.reaction!.force;
              expect(Math.abs(reaction[0]! - fx)).toBeLessThan(d === 2 ? 7e-6 : 0.002);
            }
          }
          const cut = (offset === 5 ? 7 : 5) - offset;
          seekFrame(world, history, cut);
          restore(world, snapshot(world));
          const resumed = replayBoxCommands(commandsAfterFrame(bytes, cut), world, {
            ...initial,
            ...full.massHistory.get(cut)!,
            bodies,
            shapeParts: full.shapeParts,
            shapeFilters: full.filterHistory.get(cut)!,
            surfaces: full.surfaceHistory.get(cut)!,
            subscriptions: full.subscriptionHistory.get(cut)!,
            jointState: structuredClone(full.jointHistory.get(cut)!),
            sweepState: structuredClone(full.sweepStateHistory.get(cut)!),
            advance: advance === step ? wasm : step,
          });
          expect(checksum(resumed.world)).toBe(digest);
          expect(resumed.jointState).toEqual(full.jointState);
          expect(checksum(initial.world)).toBe(before);
        }
      },
      30000
    );
  }
  it(
    'retains immediate velocity projection by default in Box' + d + 'D and validates the opt-in',
    () => {
      const bytes = read('3.b' + d + 'rec');
      const ordinary = replayBoxRecording(bytes, ordered);
      const explicit = replayBoxRecording(bytes, {
        ...ordered,
        motionLockTiming: 'physical',
        advance: wasm,
      });
      expect(checksum(ordinary.world)).toBe(checksum(explicit.world));
      seekFrame(ordinary.world, ordinary.history, 5);
      expect(getLinearVelocity(ordinary.world, ordinary.bodies.get(id(3))!)[0]).toBe(0);
      expect(getLinearVelocity(ordinary.world, ordinary.bodies.get(id(5))!)[0]).toBe(0);
      const loaded = read('4.b' + d + 'rec');
      const init = decodeBoxSnapshot(loaded, options);
      expect(getLinearVelocity(init.world, init.bodies.get(id(3))!)[0]).toBeCloseTo(-0.22131884, 5);
      expect(getLinearVelocity(init.world, init.bodies.get(id(5))!)[0]).toBeCloseTo(
        d === 2 ? -0.01354006 : 0,
        5
      );
      const physical = decodeBoxSnapshot(loaded);
      expect(getLinearVelocity(physical.world, physical.bodies.get(id(3))!)[0]).toBe(0);
      // Passive locks belong to imported Box state. The general setter
      // is still restricted to dynamic bodies.
      const passive = decodeBoxSnapshot(read('1.b' + d + 'rec'));
      for (const slot of [1, 2]) {
        const h = passive.bodies.get(id(slot))!;
        expect(getAxisLocks(passive.world, h).translation[0]).toBe(true);
        expect(() => setAxisLocks(passive.world, h, {})).toThrow(/dynamic/);
      }
      expect(() => decodeBoxSnapshot(bytes, { motionLockTiming: 'box' })).toThrow(/ordered/);
      const before = checksum(init.world);
      expect(() =>
        replayBoxCommands(loaded, init.world, { ...init, motionLockTiming: 'invalid' as never })
      ).toThrow(/lock timing/);
      expect(checksum(init.world)).toBe(before);
    },
    30000
  );
}
