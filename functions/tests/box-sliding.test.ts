import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  checksum,
  createWasmStepper,
  decodeBoxSnapshot,
  getAngularVelocity,
  getLinearVelocity,
  getPosition,
  replayBoxCommands,
  replayBoxRecording,
  restore,
  seekFrame,
  snapshot,
  step,
} from '../src/index';
import { commandsAfterFrame } from './box-frame';

const read = (name: string) => readFileSync(new URL('./fixtures/sliding-' + name, import.meta.url));
type Sample = [
  frame: number,
  lane: number,
  bodySlot: number,
  contactCount: number,
  x: number,
  y: number,
  vx: number,
  vy: number,
  spin: number,
  separation: number,
  impulse: number,
  ballArmX: number,
];
const trace = (name: string) =>
  read(name)
    .toString()
    .trim()
    .split('\n')
    .map((s) => s.split(',').map(Number) as Sample);
const wasm = createWasmStepper();
const ordered = {
  constraintOrder: 'box',
  contactSubscriptions: 'creation',
  reportContactEvents: true,
  reportContactImpulses: true,
} as const;
const options = { ...ordered, contactRecycling: 'box' } as const;
const id = (slot: number) => (BigInt(slot) << 32n) | 1n;
for (const d of [2, 3]) {
  for (const mode of [0, 1, 2, 3]) {
    const offset = mode === 1 ? 2 : 0;
    const bytes = read(mode + '.b' + d + 'rec');
    const rows = trace((mode === 2 ? 'fresh-' : mode === 3 ? 'cold-' : '') + 'b' + d + '.csv');
    it(
      'matches sliding and rolling against a Box' + d + 'D capsule, capture ' + mode,
      () => {
        let final: string | undefined;
        for (const advance of [step, wasm]) {
          const run = replayBoxRecording(bytes, { ...options, advance });
          final ??= checksum(run.world);
          expect(checksum(run.world)).toBe(final);
          for (const row of rows) {
            const [f, lane, slot, count, x, y, vx, vy, spin, , impulse, arm] = row;
            if (f <= offset) continue;
            const t = f - offset;
            seekFrame(run.world, run.history, t);
            const body = run.bodies.get(id(slot))!;
            const measurements = run.contactImpulseHistory.get(t)!.filter((p) => {
              const shape = run.shapeFilters.get(p.colliderA)!.shapeId!;
              return Math.floor((Number(shape >> 32n) - 1) / 2) === lane;
            });
            expect(measurements).toHaveLength(count);
            expect(Math.abs((measurements[0]?.normalImpulse ?? 0) - impulse)).toBeLessThan(
              d === 2 ? 5e-7 : 0.0012
            );
            const position = getPosition(run.world, body),
              velocity = getLinearVelocity(run.world, body);
            expect(Math.abs(position[0]! - x)).toBeLessThan(8e-7);
            expect(Math.abs(position[1]! - y)).toBeLessThan(8e-7);
            expect(Math.abs(velocity[0]! - vx)).toBeLessThan(1e-5);
            expect(Math.abs(velocity[1]! - vy)).toBeLessThan(1e-5);
            expect(Math.abs(getAngularVelocity(run.world, body).at(-1)! - spin)).toBeLessThan(4e-6);
            if (count && mode !== 2 && lane !== 3) {
              const m = measurements[0]!;
              const saved = run.world.solver.manifolds!.get(m.colliderA + ':' + m.colliderB)!;
              const center = saved.manifold.bodyA === body ? saved.poseA : saved.poseB;
              expect(
                Math.abs(saved.manifold.points[0]!.position[0]! - center[0]! - arm)
              ).toBeLessThan(2e-7);
            }
          }
          const cut = 4 - offset;
          seekFrame(run.world, run.history, cut);
          restore(run.world, snapshot(run.world));
          const tail = replayBoxCommands(commandsAfterFrame(bytes, cut), run.world, {
            ...ordered,
            ...run.massHistory.get(cut)!,
            config: decodeBoxSnapshot(bytes, options).config,
            bodies: run.bodies,
            shapeParts: run.shapeParts,
            subscriptions: run.subscriptionHistory.get(cut)!,
            shapeFilters: run.filterHistory.get(cut)!,
            surfaces: run.surfaceHistory.get(cut)!,
            contactState: structuredClone(run.contactHistory.get(cut)!),
            advance: advance === step ? wasm : step,
          });
          expect(checksum(tail.world)).toBe(final);
          for (const [frame, points] of tail.contactImpulseHistory)
            expect(points).toEqual(run.contactImpulseHistory.get(frame + cut)!);
          for (const [frame, state] of tail.contactHistory)
            expect(state).toEqual(run.contactHistory.get(frame + cut)!);
        }
      },
      30000
    );
  }
  it(
    'guards the Box' + d + 'D capsule endpoint and preserves conservative playback',
    () => {
      const crossing = read('4.b' + d + 'rec');
      const native = trace('end-b' + d + '.csv')[1]!;
      expect(native[3]).toBe(1);
      expect(native[6]).toBe(0);
      expect(native[10]).toBeGreaterThan(0);
      for (const advance of [step, wasm]) {
        const run = replayBoxRecording(crossing, { ...options, advance });
        const ball = run.bodies.get(id(2))!;
        // At Y=.638 the old support ends 38 mm below the ball. The
        // complete motion keeps the spherical end cap clear.
        expect(run.contactImpulseHistory.get(2)).toHaveLength(0);
        const p = getPosition(run.world, ball);
        expect(Math.hypot(p[0]!, p[1]! - 0.6)).toBeGreaterThan(0.5);
        expect(getLinearVelocity(run.world, ball)[0]).toBeCloseTo(-2.6, 6);
      }
      const bytes = read('0.b' + d + 'rec');
      const plain = replayBoxRecording(bytes, ordered);
      expect(checksum(plain.world)).toBe(
        checksum(
          replayBoxRecording(bytes, { ...ordered, contactRecycling: 'conservative', advance: wasm })
            .world
        )
      );
      seekFrame(plain.world, plain.history, 4);
      expect(getLinearVelocity(plain.world, plain.bodies.get(id(2))!)[0]).toBe(-6);
    },
    30000
  );
}
