import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  checksum,
  createContactSimplexCache,
  createWasmStepper,
  decodeBoxSnapshot,
  getPosition,
  getRotation,
  replayBoxRecording,
  replayBoxCommands,
  restore,
  seekFrame,
  snapshot,
  step,
  type BoxContinuousImpact,
} from '../src/index';
import { commandsAfterFrame } from './box-frame';

const wasm = createWasmStepper();
const read = (name: string) => readFileSync(new URL('./fixtures/edge-' + name, import.meta.url));
const rows = (name: string) =>
  read(name + '.csv')
    .toString()
    .trim()
    .split('\n')
    .slice(1)
    .map((r) => r.split(','));
const deferred = { constraintOrder: 'box', sweepOrder: 'box' } as const;
const options = { ...deferred, toiRefinement: 'box' } as const;
type Run = ReturnType<typeof replayBoxRecording>;
const movers = (run: Run) => [...run.bodies.values()].filter((_, i) => i % 2);
function watch() {
  const events = Array.from({ length: 40 }, () => [] as BoxContinuousImpact[]);
  const preContinuous = (hit: BoxContinuousImpact) => {
    events[Math.round(hit.points[0]!.position[1]! / 3)]!.push(hit);
    return true;
  };
  return { events, preContinuous };
}
const compare = (a: number, b: string | undefined, error: number) =>
  expect(Math.abs(a - Number(b))).toBeLessThan(error);

// All lanes create the surface first. On restoring an owned planar chain
// the PhysJS handles can be reversed. Match native endpoint order by ID.
function witness(hit: BoxContinuousImpact, record: string[]) {
  const reverse = hit.shapeIdA! > hit.shapeIdB!;
  expect(reverse ? hit.shapeIdB : hit.shapeIdA).toBe(BigInt(record[0]!));
  expect(reverse ? hit.shapeIdA : hit.shapeIdB).toBe(BigInt(record[1]!));
  for (let i = 0; i < 3; i++) {
    compare(hit.points[0]!.position[i]!, record[2 + i], 8e-6);
    compare((reverse ? -1 : 1) * hit.normal[i]!, record[5 + i], 9e-5);
  }
  expect(hit.fraction).toBeGreaterThan(0);
  expect(hit.fraction).toBeLessThan(1);
}

for (const dims of [2, 3])
  for (const loaded of [0, 1]) {
    it(
      'compares ordered Box' +
        dims +
        'D surface sweeps in ' +
        (loaded ? 'a populated moving world' : 'a new world'),
      () => {
        const scene = 'impact-' + loaded;
        const bytes = read(scene + '.b' + dims + 'rec');
        const measured = rows(scene).filter((r) => Number(r[0]) === dims);
        expect(measured).toHaveLength(40);
        const baseline = watch();
        const control = replayBoxRecording(bytes, {
          ...deferred,
          preContinuous: baseline.preContinuous,
        });
        expect(baseline.events.flat()).toHaveLength(dims === 2 ? 26 : 32);
        let digest: string | undefined;
        for (const advance of [step, wasm]) {
          const { events, preContinuous } = watch();
          const run = replayBoxRecording(bytes, {
            ...options,
            advance,
            preContinuous,
            ...(advance === wasm && { simplexCache: createContactSimplexCache() }),
          });
          digest ??= checksum(run.world);
          expect(checksum(run.world)).toBe(digest);
          expect(events.flat()).toHaveLength(dims === 2 ? 34 : 32 + loaded);
          const projectiles = movers(run);
          for (const [i, row] of measured.entries()) {
            const p = getPosition(run.world, projectiles[i]!);
            const q = getRotation(run.world, projectiles[i]!);
            compare(p[0]!, row[2], dims === 2 ? 2.8e-6 : 1.5e-5);
            compare(p[1]!, row[3], 3.5e-6);
            compare(p[2] ?? 0, row[4], 1e-7);
            compare(dims === 2 ? q[0]! : 2 * Math.atan2(q[3]!, q[0]!), row[5], 5.4e-6);
            expect(events[i]).toHaveLength(Number(row[6]));
            events[i]!.forEach((h, j) => witness(h, row.slice(7 + j * 8, 15 + j * 8)));
          }
          if (dims === 2) {
            // A projected ghost is not an actual neighbouring proxy. Front
            // sweeps stop near either exposed end, but the back is culled.
            for (const i of [20, 21, 22, 32, 33, 34, 35]) {
              expect(baseline.events[i]).toHaveLength(0);
              expect(events[i]).toHaveLength(1);
            }
            expect(events[38]).toHaveLength(0);
            expect(events[39]).toHaveLength(1);
            // Replacing an earlier contact is different from a shared-slot tie.
            expect(events[25]).toHaveLength(2);
            expect(events[25]![1]!.fraction).toBeLessThan(events[25]![0]!.fraction);
            expect(events[26]).toHaveLength(1);
            expect(events[27]).toHaveLength(1);
          } else {
            expect(events[32]).toHaveLength(0); // height field hole
            expect(events[34]).toHaveLength(1);
            expect(events[38]).toHaveLength(0); // back of the terrain
            expect(events[39]).toHaveLength(0); // back of the mesh
            if (loaded) {
              const sample = rows('graze')[3]!;
              expect(sample.slice(0, 2)).toEqual(['3', '3']);
              expect(Number(sample[4])).toBeGreaterThan(0.005);
              expect(Number(sample[6])).toBeGreaterThan(0.005);
              expect(Number(sample[6])).toBeLessThan(0.00625);
              expect(baseline.events[7]).toHaveLength(0);
              expect(getPosition(control.world, movers(control)[7]!)[0]).toBeCloseTo(0.65, 6);
              const h = events[7]![0]!;
              compare(h.fraction, sample[2], 9e-6);
              compare(h.fraction, sample[3], 9e-6);
              compare(-h.points[0]!.depth, sample[6], 1.2e-5);
            }
          }
          if (loaded || advance !== step) continue;
          const { world, history } = run;
          seekFrame(world, history, 1);
          restore(world, snapshot(world));
          const restart = watch();
          const resumed = replayBoxCommands(commandsAfterFrame(bytes, 1), world, {
            ...options,
            config: decodeBoxSnapshot(bytes, options).config,
            continuous: true,
            sweepState: structuredClone(run.sweepStateHistory.get(1)!),
            ...run.massHistory.get(1)!,
            chains: run.chains,
            shapeParts: run.shapeParts,
            shapeFilters: run.filterHistory.get(1)!,
            subscriptions: run.subscriptionHistory.get(1)!,
            surfaces: run.surfaceHistory.get(1)!,
            advance: wasm,
            preContinuous: restart.preContinuous,
          });
          expect(checksum(resumed.world)).toBe(digest);
          expect(restart.events).toEqual(events);
        }
      },
      120000
    );
  }

it('respects a host contact margin smaller than the grazing clearance', () => {
  const bytes = read('impact-1.b3rec');
  const { world, ...initial } = decodeBoxSnapshot(bytes, options);
  const solver = { ...world.solver, options: { ...world.solver.options!, contactMargin: 0.005 } };
  const { events, preContinuous } = watch();
  const run = replayBoxCommands(
    bytes,
    { ...world, solver },
    { ...initial, ...options, preContinuous }
  );
  expect(events[7]).toHaveLength(0);
  expect(getPosition(run.world, movers(run)[7]!)[0]).toBeCloseTo(0.65, 6);
  expect(events[34]).toHaveLength(1);
}, 120000);

for (const dims of [2, 3]) {
  it(
    'compares a Box' + dims + 'D tangential clearance sweep across the native tolerance band',
    () => {
      const bytes = read('tangent.b' + dims + 'rec');
      const measured = rows('tangent').filter((r) => Number(r[0]) === dims);
      expect(measured).toHaveLength(18);
      const control = watch();
      replayBoxRecording(bytes, { ...deferred, preContinuous: control.preContinuous });
      expect(control.events.flat()).toHaveLength(0);
      for (const advance of [step, wasm]) {
        const { events, preContinuous } = watch();
        const run = replayBoxRecording(bytes, { ...options, advance, preContinuous });
        const projectiles = movers(run);
        for (const [i, row] of measured.entries()) {
          const x = getPosition(run.world, projectiles[i]!)[0]!;
          // Lane 15 enters the tolerance band on the flat part of the
          // distance curve. Float rounding shifts its X by several µm.
          const flat = dims === 2 && i === 15;
          compare(x, row[2], flat ? 1e-5 : 5e-7);
          if (flat) expect(Math.abs(events[i]![0]!.normal[0]!)).toBeLessThan(1e-12);
          expect(events[i]).toHaveLength(Number(row[6]));
          if (events[i]!.length) witness(events[i]![0]!, row.slice(7));
        }
        expect(events.flat()).toHaveLength(dims === 2 ? 16 : 0);
      }
    },
    120000
  );
}
