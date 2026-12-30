import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  checksum,
  createContactSimplexCache,
  createWasmStepper,
  decodeBoxSnapshot,
  getPosition,
  getRotation,
  replayBoxCommands,
  replayBoxRecording,
  restore,
  seekFrame,
  snapshot,
  step,
  type BoxContinuousImpact,
} from '../src/index';
import { commandsAfterFrame } from './box-frame';

const wasm = createWasmStepper();
const data = (file: string) => readFileSync(new URL('./fixtures/' + file, import.meta.url));
const samples = (name: string, dims: number) =>
  data(name + '.csv')
    .toString('utf8')
    .trim()
    .split('\n')
    .slice(1)
    .map((row) => row.split(',').map(Number))
    .filter(([d]) => d === dims);
const deferred = {
  continuousResponse: 'deferred',
  rotationIntegration: 'box',
  useContactDefaults: true,
} as const;
const ordered = { constraintOrder: 'box', toiRefinement: 'box' } as const;
type Run = ReturnType<typeof replayBoxRecording>;
const movers = (run: Run) => [...run.bodies.values()].filter((_, i) => i % 2 === 1);
function pose(run: Run, i: number) {
  const b = movers(run)[i]!;
  const p = getPosition(run.world, b),
    q = getRotation(run.world, b);
  return [
    p[0]!,
    p[1]!,
    p[2] ?? 0,
    run.world.dims === 2 ? q[0]! : 2 * Math.atan2(q[3]!, q[0]!),
  ] as const;
}

for (const dims of [2, 3]) {
  it(
    'refines the rotating Box' + dims + 'D projectile stops without changing the default path',
    () => {
      const bytes = data('swept-boxes.b' + dims + 'rec'),
        rows = samples('swept-boxes', dims);
      expect(rows).toHaveLength(32);
      const original = replayBoxRecording(bytes, deferred);
      const explicit = replayBoxRecording(bytes, { ...deferred, toiRefinement: 'conservative' });
      expect(checksum(explicit.world)).toBe(checksum(original.world));
      const originalPeak = Math.max(...rows.map((r, i) => Math.abs(pose(original, i)[0] - r[2]!)));
      expect(originalPeak).toBeGreaterThan(dims === 2 ? 0.00195 : 0.00118);
      let digest: string | undefined;
      for (const advance of [step, wasm]) {
        const run = replayBoxRecording(bytes, {
          ...deferred,
          advance,
          toiRefinement: 'box',
          ...(advance === wasm && { simplexCache: createContactSimplexCache() }),
        });
        digest ??= checksum(run.world);
        expect(checksum(run.world)).toBe(digest);
        let hits = 0;
        for (const [i, row] of rows.entries()) {
          const [x, y, , angle] = pose(run, i);
          if (x < 0.7) hits++;
          expect(x < 0.7).toBe(row[2]! < 0.7);
          expect(Math.abs(x - row[2]!)).toBeLessThan(1.1e-7);
          expect(Math.abs(y - row[3]!)).toBeLessThan(1e-7);
          expect(Math.abs(angle - row[5]!)).toBeLessThan(1.2e-7);
        }
        expect(hits).toBe(26);
      }
    },
    120000
  );

  it(
    'compares tilted Box' +
      dims +
      'D plates with native TOI, callback witnesses and released motion',
    () => {
      const bytes = data('tilted-plates.b' + dims + 'rec'),
        rows = samples('tilted-plates', dims);
      const initial = decodeBoxSnapshot(bytes, ordered);
      const base = replayBoxRecording(bytes, { constraintOrder: 'box' });
      let digest: string | undefined;
      for (const advance of [step, wasm]) {
        const impacts = new Map<number, BoxContinuousImpact>();
        const run = replayBoxRecording(bytes, {
          ...ordered,
          advance,
          preContinuous(h) {
            const lane = (h.colliderA - 1) / 2;
            expect(impacts.has(lane)).toBe(false);
            impacts.set(lane, h);
            return true;
          },
          ...(advance === wasm && { simplexCache: createContactSimplexCache() }),
        });
        digest ??= checksum(run.world);
        expect(checksum(run.world)).toBe(digest);
        expect(impacts.size).toBe(dims === 2 ? 27 : 28);
        expect(rows).toHaveLength(32);
        let worst = 0;
        for (const [i, row] of rows.entries()) {
          const [x, y, z, angle] = pose(run, i);
          const [, , , , , , state, fraction, start, end, gap, sampledAt, calls] = row;
          const h = impacts.get(i);
          expect(calls).toBe(state === 3 ? 1 : 0);
          expect(Math.abs(start! + (end! - start!) * fraction! - row[2]!)).toBeLessThan(1e-5);
          if (dims === 3 && i === 30) {
            // The native standalone TOI query and the simulated step miss
            // this crossing. The native distance query independently proves
            // that the capsule penetrates by 7.496 mm at 71.875% of the path.
            expect(state).toBe(4);
            expect(fraction).toBe(1);
            expect(gap).toBeCloseTo(-0.00749604, 7);
            expect(sampledAt).toBe(0.71875);
            expect(x).toBe(pose(base, i)[0]);
            expect(h!.fraction).toBeCloseTo(0.7043954, 6);
            expect(h!.points[0]!.depth).toBeCloseTo(0.005, 7);
            continue;
          }
          worst = Math.max(worst, Math.abs(pose(base, i)[0] - row[2]!));
          expect(!!h).toBe(state === 3);
          expect(Math.abs(x - row[2]!)).toBeLessThan(dims === 2 ? 1.1e-5 : 4.4e-6);
          expect(Math.abs(y - row[3]!)).toBeLessThan(4.4e-6);
          expect(Math.abs(z - row[4]!)).toBeLessThan(1e-8);
          expect(Math.abs(angle - row[5]!)).toBeLessThan(3.7e-6);
          if (!h) continue;
          expect(Math.abs(h.fraction - fraction!)).toBeLessThan(6.8e-6);
          expect(h.shapeIdA).toBe((BigInt(2 * i + 1) << 32n) | 1n);
          expect(h.shapeIdB).toBe((BigInt(2 * i + 2) << 32n) | 1n);
          for (let k = 0; k < 3; k++) {
            expect(Math.abs(h.normal[k]! - row[16 + k]!)).toBeLessThan(3.5e-5);
            expect(Math.abs(h.points[0]!.position[k]! - row[13 + k]!)).toBeLessThan(5.5e-6);
          }
          // Rounded cores stop after 5 mm penetration, boxes at 5 mm clearance.
          expect(Math.abs(h.points[0]!.depth - (i < 16 ? -0.005 : 0.005))).toBeLessThan(0.001251);
        }
        expect(worst).toBeGreaterThan(dims === 2 ? 0.00136 : 0.00556);
        if (advance === wasm) continue;
        const { world } = run;
        seekFrame(world, run.history, 1);
        restore(world, snapshot(world));
        const restart = replayBoxCommands(commandsAfterFrame(bytes, 1), world, {
          ...ordered,
          advance: wasm,
          continuous: true,
          config: initial.config,
          bodies: run.bodies,
          shapeParts: run.shapeParts,
          shapeFilters: run.filterHistory.get(1)!,
          subscriptions: run.subscriptionHistory.get(1)!,
          surfaces: run.surfaceHistory.get(1)!,
          ...(dims === 2 && { shapeSlots: run.shapeSlotHistory.get(1)! }),
          ...run.massHistory.get(1)!,
        });
        expect(checksum(restart.world)).toBe(digest);
      }
      // Optional host vetoes still decide whether the refined hit clips motion.
      const unimpeded = replayBoxRecording(bytes, { ...ordered, preContinuous: () => false });
      for (const [i, row] of rows.entries())
        expect(Math.abs(pose(unimpeded, i)[0] - row[9]!)).toBeLessThan(1e-7);
    },
    120000
  );
}

it('rejects unknown refinement settings and immediate clipping before stepping', () => {
  const bytes = data('swept-boxes.b2rec');
  expect(() => replayBoxRecording(bytes, { toiRefinement: 'invalid' as never })).toThrow(
    /refinement/
  );
  expect(() => replayBoxRecording(bytes, { toiRefinement: 'box' })).toThrow(/deferred/);
  expect(() =>
    replayBoxRecording(bytes, { toiRefinement: 'box', continuousResponse: 'immediate' })
  ).toThrow(/deferred/);
});
