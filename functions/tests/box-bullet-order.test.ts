import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  checksum,
  createWasmStepper,
  decodeBoxSnapshot,
  getLinearVelocity,
  getPosition,
  replayBoxCommands,
  replayBoxRecording,
  restore,
  seekFrame,
  snapshot,
  step,
  type BoxContinuousImpact,
  type BoxSweepState,
  type ColliderHandle,
} from '../src/index';
import { commandsAfterFrame } from './box-frame';

const wasm = createWasmStepper();
const read = (suffix: string) =>
  readFileSync(new URL('./fixtures/bullet-order' + suffix, import.meta.url));
const samples = read('.txt')
  .toString()
  .trim()
  .split('\n')
  .slice(1)
  .map((row) => row.split(' '));
const slot = (id: bigint) => Number(id >> 32n);

// Normalise PhysJS handle order to the native callback's target, bullet order.
// The middle tip passes through its wall, regardless of which end is A.
function observe(mode: number, advance: typeof step, frame = 0) {
  const calls = new Map<
    number,
    { target: bigint; tip: bigint; x: number; y: number; nx: number; accept: boolean }[]
  >();
  const run: typeof step = (w, dt, hooks) => {
    frame++;
    advance(w, dt, hooks);
  };
  function preContinuous(hit: BoxContinuousImpact) {
    const a = hit.shapeIdA!,
      b = hit.shapeIdB!;
    const first = mode % 2 ? slot(a) <= 3 : slot(a) > 15;
    const p = hit.points[0]!.position;
    const accept = Math.abs(p[1]!) > 0.25;
    const list = calls.get(frame) ?? [];
    list.push({
      target: first ? b : a,
      tip: first ? a : b,
      x: p[0]!,
      y: p[1]!,
      nx: first ? -hit.normal[0]! : hit.normal[0]!,
      accept,
    });
    calls.set(frame, list);
    return accept;
  }
  return { calls, options: { advance: run, preContinuous } };
}

for (const d of [2, 3] as const) {
  for (let mode = 0; mode < 4; mode++) {
    const bytes = read('-' + mode + '.b' + d + 'rec');
    const rows = samples.filter(([dim, m]) => Number(dim) === d && Number(m) === mode);
    // Mode 1 also captures creation and a settling frame. Others start with a populated image.
    const offset = mode === 1 ? 1 : 0;
    it(
      'orders Box' + d + 'D bullet callbacks and eight shared sensor slots, layout ' + mode,
      () => {
        expect(rows).toHaveLength(24);
        for (const sensors of [true, false]) {
          const options = sensors
            ? { sensorTiming: 'box' as const }
            : { sweepOrder: 'box' as const };
          const initial = decodeBoxSnapshot(bytes, options);
          const advance = sensors ? step : wasm;
          const { calls, options: hooks } = observe(mode, advance);
          const full = replayBoxRecording(bytes, { ...options, ...hooks });
          const { world, history, sensorEvents, sweepStateHistory } = full;
          const mover = [...full.bodies.values()][mode % 2 ? 0 : 15]!;
          const digest = checksum(world);
          if (!sensors) {
            expect(full.sensorStateHistory.size).toBe(0);
            expect(sensorEvents).toHaveLength(0);
          }
          for (const [, , t, kind, ...values] of rows) {
            const f = offset + Number(t);
            if (kind === 'M') {
              seekFrame(world, history, f);
              expect(Math.abs(getPosition(world, mover)[0]! - Number(values[0]))).toBeLessThan(
                3e-7
              );
              expect(getLinearVelocity(world, mover)[0]).toBe(Number(values[1]));
              const ids = values.slice(2).map(BigInt);
              expect(sweepStateHistory.get(f)!.bodyShapes!.get(mover)).toEqual(ids);
              if (!offset && Number(t) === 1)
                expect(sweepStateHistory.get(0)!.bodyShapes!.get(mover)).toEqual(ids);
            } else if (kind === 'C') {
              const actual = calls.get(f) ?? [];
              expect(actual.length).toBe(values.length);
              values.forEach((record, i) => {
                const [target, tip, x, y, nx, accepted] = record.split('/');
                const hit = actual[i]!;
                expect(hit.target).toBe(BigInt(target!));
                expect(hit.tip).toBe(BigInt(tip!));
                expect(hit.accept).toBe(accepted === '1');
                expect(hit.nx).toBe(Number(nx));
                expect(Math.abs(hit.x - Number(x))).toBeLessThan(2e-7);
                expect(Math.abs(hit.y - Number(y))).toBeLessThan(2e-7);
              });
            } else if (sensors) {
              const type = kind === 'B' ? 'sensorBegin' : 'sensorEnd';
              expect(
                sensorEvents
                  .filter((e) => e.frame === f && e.type === type)
                  .map((e) => e.sensorShapeId + '/' + e.visitorShapeId)
              ).toEqual(values);
            }
          }
          // Restore before edits or after two slot reuses. Deliberately bind the
          // shape IDs in reverse order, with independent cloned state.
          const cut = offset + (sensors ? 1 : 4);
          seekFrame(world, history, cut);
          restore(world, snapshot(world));
          const filters = full.filterHistory.get(cut)!;
          const shapeParts = new Map<bigint, ColliderHandle[]>();
          for (const [h, filter] of [...filters].reverse()) shapeParts.set(filter.shapeId!, [h]);
          const state = sensors
            ? { sensorState: full.sensorStateHistory.get(cut)! }
            : { sweepState: sweepStateHistory.get(cut)! };
          const next = observe(mode, sensors ? wasm : step, cut);
          const resumed = replayBoxCommands(commandsAfterFrame(bytes, cut), world, {
            ...initial,
            ...options,
            ...full.massHistory.get(cut)!,
            bodies: full.bodies,
            shapeParts,
            shapeFilters: filters,
            subscriptions: full.subscriptionHistory.get(cut)!,
            surfaces: full.surfaceHistory.get(cut)!,
            ...structuredClone(state),
            ...next.options,
          });
          expect(next.calls).toEqual(new Map([...calls].filter(([i]) => i > cut)));
          expect(resumed.sensorEvents).toEqual(
            sensorEvents.filter((e) => e.frame > cut).map((e) => ({ ...e, frame: e.frame - cut }))
          );
          expect(checksum(resumed.world)).toBe(digest);
          for (const [i, entry] of resumed.sweepStateHistory)
            expect(entry).toEqual(sweepStateHistory.get(i + cut)!);
        }
      },
      20000
    );
  }
  it('checks Box' + d + 'D source ownership and bounded sweep histories', () => {
    const bytes = read('-0.b' + d + 'rec');
    const initial = decodeBoxSnapshot(bytes, { sweepOrder: 'box' });
    const before = checksum(initial.world);
    const state = initial.sweepState!;
    const [mover, ids] = [...state.bodyShapes!][0]!;
    const [foreign] = initial.shapeParts.keys();
    const other = [...initial.bodies.values()][0]!;
    const invalid = (bodyShapes: NonNullable<BoxSweepState['bodyShapes']>) =>
      expect(() =>
        replayBoxCommands(bytes, initial.world, {
          ...initial,
          sweepState: { ...state, bodyShapes },
        })
      ).toThrow(/body shape order/);
    invalid(new Map());
    invalid(new Map([[mover, [ids[0]!, ids[1]!, ids[1]!]]]));
    invalid(new Map([[mover, [ids[0]!, ids[1]!, foreign!]]]));
    invalid(
      new Map([
        [mover, ids],
        [other, ids],
      ])
    );
    expect(checksum(initial.world)).toBe(before);
    expect(() =>
      replayBoxRecording(bytes, { sweepOrder: 'box', continuousResponse: 'immediate' })
    ).toThrow(/deferred CCD/);
    expect(() => replayBoxRecording(bytes, { sweepOrder: 'legacy', sensorTiming: 'box' })).toThrow(
      /sweep order/
    );
    const bounded = replayBoxRecording(bytes, {
      sweepOrder: 'box',
      constraintOrder: 'box',
      capacity: 2,
    });
    expect([...bounded.sweepStateHistory.keys()]).toEqual([5, 6]);
    const legacy = observe(0, step);
    const plain = replayBoxRecording(bytes, { continuousResponse: 'deferred', ...legacy.options });
    expect(plain.sweepStateHistory.size).toBe(0);
    expect(legacy.calls.get(1)!.map((e) => slot(e.tip))).toEqual([17, 18]);
    const old = decodeBoxSnapshot(bytes, { sensorTiming: 'box' });
    const { visitors, discovery, dims } = old.sensorState!;
    const loaded = replayBoxCommands(bytes, old.world, {
      ...old,
      sensorState: { visitors, discovery, dims },
    });
    expect(loaded.sensorStateHistory.get(0)!.bodyShapes).toEqual(state.bodyShapes);
  });
}
