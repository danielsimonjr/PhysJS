import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  checksum,
  timeOfImpact,
  type ShapeMotion,
  createWasmStepper,
  decodeBoxSnapshot,
  getLinearVelocity,
  getPosition,
  getRotation,
  isSleeping,
  replayBoxCommands,
  replayBoxRecording,
  restore,
  seekFrame,
  snapshot,
  step,
  type BodyHandle,
  type BoxContinuousImpact,
  type BoxSweepState,
  type ColliderHandle,
} from '../src/index';
import { commandsAfterFrame } from './box-frame';

const read = (suffix: string) =>
  readFileSync(new URL('./fixtures/ccd-bodies' + suffix, import.meta.url));
const samples = read('.txt')
  .toString()
  .trim()
  .split('\n')
  .slice(1)
  .map((r) => r.split(' '));
const wasm = createWasmStepper();
const options = { sweepOrder: 'box', rotationIntegration: 'box' } as const;
type Report = readonly [bigint, bigint, number, number, number, number, boolean];

// Every body owns one primitive, so body and shape IDs share their slots
// and generations here. Report each pair in target, projectile order.
function observe(
  shots: ReadonlySet<bigint>,
  veto: bigint | undefined,
  advance: typeof step,
  frame = 0
) {
  const calls = new Map<number, Report[]>();
  function preContinuous(hit: BoxContinuousImpact) {
    const a = hit.shapeIdA!,
      b = hit.shapeIdB!;
    const reverse = shots.has(a);
    const fast = reverse ? a : b;
    const p = hit.points[0]!.position;
    const sign = reverse ? -1 : 1;
    const list = calls.get(frame) ?? [];
    list.push([
      reverse ? b : a,
      fast,
      p[0]!,
      p[1]!,
      sign * hit.normal[0]!,
      sign * hit.normal[1]!,
      fast !== veto,
    ]);
    calls.set(frame, list);
    return fast !== veto;
  }
  const run: typeof step = (world, dt, hooks) => {
    frame++;
    advance(world, dt, hooks);
  };
  return { calls, hooks: { preContinuous, advance: run } };
}
function close(value: number, expected: string, tolerance: number) {
  expect(Math.abs(value - Number(expected))).toBeLessThan(tolerance);
}
const key = (value: string) => BigInt(value.split('/')[0]!);

for (const dims of [2, 3] as const) {
  for (let mode = 0; mode < 4; mode++) {
    const bytes = read('-' + mode + '.b' + dims + 'rec');
    const rows = samples.filter(([d, m]) => Number(d) === dims && Number(m) === mode);
    const offset = mode === 1 ? 1 : 0;
    const projectiles = rows.filter((r) => r[3] === 'M').map((r) => r.slice(4).map(key));
    const shots = new Set(projectiles.flat());
    const veto = mode >= 2 ? projectiles[0]![1] : undefined;
    it(
      'replays Box' + dims + 'D solver-set bullet order and rotating targets, layout ' + mode,
      () => {
        expect(rows).toHaveLength(32);
        for (const advance of [step, wasm]) {
          const { calls, hooks } = observe(shots, veto, advance);
          const full = replayBoxRecording(bytes, { ...options, ...hooks });
          const { world, history, sweepStateHistory } = full;
          const digest = checksum(world);
          for (const [, , sample, kind, ...entries] of rows) {
            const f = Number(sample) + offset;
            const state = sweepStateHistory.get(f)!;
            const handles = state.bodies!;
            if (kind === 'A') {
              const shotsAtFrame = projectiles[Number(sample) - 1]!;
              expect(state.fastRotation).toEqual(new Set([shotsAtFrame[3]!]));
              if (dims === 2) {
                expect(state.safetyFactors!.get(shotsAtFrame[3]!)).toBe(0.25);
                expect(state.safetyFactors!.get(shotsAtFrame[0]!)).toBe(
                  Number(sample) < 3 ? 0.5 : 0.125
                );
              }
              const expected = entries.map((id) => handles.get(BigInt(id))!);
              expect(state.awakeBodies).toEqual(expected);
              if (f === 1 && !offset)
                expect(sweepStateHistory.get(0)!.awakeBodies).toEqual(expected);
            } else if (kind === 'C') {
              const actual = calls.get(f)!;
              expect(actual.length).toBe(entries.length);
              entries.forEach((s, i) => {
                const [a, b, x, y, nx, ny, accept] = s.split('/');
                const report = actual[i]!;
                expect(report[0]).toBe(BigInt(a!));
                expect(report[1]).toBe(BigInt(b!));
                close(report[2], x!, 5e-7);
                close(report[3], y!, 5e-7);
                close(report[4], nx!, 1e-7);
                close(report[5], ny!, 1e-7);
                expect(report[6]).toBe(accept === '1');
              });
            } else {
              seekFrame(world, history, f);
              for (const s of entries) {
                const [id, x, y, u, v] = s.split('/');
                const h = handles.get(BigInt(id!))!;
                const pos = getPosition(world, h);
                if (kind === 'M') {
                  close(pos[0]!, x!, 7e-7);
                  expect(getLinearVelocity(world, h)[0]).toBe(Number(y));
                } else {
                  close(pos[0]!, x!, 2e-7);
                  close(pos[1]!, y!, 2e-7);
                  const q = getRotation(world, h);
                  close(dims === 2 ? Math.cos(q[0]!) : 1 - 2 * q[3]! ** 2, u!, 1e-7);
                  close(dims === 2 ? Math.sin(q[0]!) : 2 * q[3]! * q[0]!, v!, 1e-7);
                }
              }
            }
          }
          const last = sweepStateHistory.get(8 + offset)!;
          // A sleeping projectile received a transform and zero velocity.
          expect(isSleeping(world, last.bodies!.get(projectiles[7]![6]!)!)).toBe(true);
          // A crossing target clears the lane before CCD. No callback fires.
          expect(getPosition(world, last.bodies!.get(projectiles[7]![5]!)!)[0]).toBeCloseTo(4, 6);
          // Cut before body replacement or with one projectile disabled.
          const cut = offset + (advance === step ? 3 : 6);
          seekFrame(world, history, cut);
          restore(world, snapshot(world));
          const state = structuredClone(sweepStateHistory.get(cut)!);
          const filters = full.filterHistory.get(cut)!;
          const shapeParts = new Map<bigint, ColliderHandle[]>();
          for (const [h, f] of [...filters].reverse()) shapeParts.set(f.shapeId!, [h]);
          const next = observe(shots, veto, advance === step ? wasm : step, cut);
          const {
            bodies: _initial,
            safetyFactors: _safety,
            fastRotation: _spin,
            ...base
          } = decodeBoxSnapshot(bytes, options);
          const resumed = replayBoxCommands(commandsAfterFrame(bytes, cut), world, {
            ...base,
            ...options,
            ...full.massHistory.get(cut)!,
            shapeParts,
            shapeFilters: filters,
            subscriptions: full.subscriptionHistory.get(cut)!,
            surfaces: full.surfaceHistory.get(cut)!,
            sweepState: state,
            ...next.hooks,
          });
          expect(state).toEqual(sweepStateHistory.get(cut)!);
          expect(next.calls).toEqual(new Map([...calls].filter(([i]) => i > cut)));
          expect(checksum(resumed.world)).toBe(digest);
          for (const [i, entry] of resumed.sweepStateHistory)
            expect(entry).toEqual(sweepStateHistory.get(i + cut)!);
        }
      },
      30000
    );
  }
  it(
    'rejects stale Box' + dims + 'D body bindings and duplicate, missing or inert awake slots',
    () => {
      const bytes = read('-0.b' + dims + 'rec');
      const initial = decodeBoxSnapshot(bytes, options);
      const state = initial.sweepState!;
      const order = state.awakeBodies!;
      const before = checksum(initial.world);
      const invalid = (patch: Partial<BoxSweepState>) =>
        expect(() =>
          replayBoxCommands(bytes, initial.world, {
            ...initial,
            sweepState: { ...state, ...patch },
          })
        ).toThrow(/awake body/);
      invalid({ awakeBodies: order.slice(1) });
      const wrong = (h: BodyHandle) => invalid({ awakeBodies: [h, ...order.slice(1)] });
      wrong(order[1]!);
      wrong([...initial.bodies.values()].find((h) => !order.includes(h))!);
      const swapped = new Map(initial.bodies);
      const [a, b] = [...swapped.keys()];
      swapped.set(a!, initial.bodies.get(b!)!);
      swapped.set(b!, initial.bodies.get(a!)!);
      invalid({ bodies: swapped });
      expect(checksum(initial.world)).toBe(before);
    }
  );
}

// Only the near-end contact moves toward the ball at about 0.01 m per
// sweep. The opposite edge of this 60 m bar moves about 300 times faster.
for (const dims of [2, 3] as const) {
  it('locates a slow grazing hit on a rotating ' + dims + 'D face in either pair order', () => {
    const v = (x: number, y: number) => [x, y, 0].slice(0, dims);
    const theta = 0.0025;
    const height = (0.15 + 0.1 * Math.sin(theta)) / Math.cos(theta);
    const bar: ShapeMotion = {
      shape: { type: dims === 2 ? 'rectangle' : 'box', halfExtents: [30, 0.05, 1].slice(0, dims) },
      displacement: v(1, 2),
      angularDisplacement: dims === 2 ? [0.1] : [0, 0, 0.1],
    };
    const ball: ShapeMotion = {
      shape: { type: dims === 2 ? 'circle' : 'sphere', radius: 0.1 },
      position: v(0.1, height),
      displacement: v(1, 2),
    };
    for (const [a, b] of [
      [bar, ball],
      [ball, bar],
    ] as const) {
      const hit = timeOfImpact(a, b)!;
      expect(Math.abs(hit.fraction - theta / 0.1)).toBeLessThan(2e-7);
      expect(timeOfImpact(a, b, { maxFraction: theta / 0.1 - 0.0001 })).toBeUndefined();
    }
  });
}
