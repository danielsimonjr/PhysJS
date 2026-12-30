import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  createWorld,
  softGrid,
  softRope,
  addSoftBody,
  softState,
  stepSoftBodies,
  createWasmSoftStepper,
  setSoftVolumeFactor,
  setSoftVolumePreservation,
  isSoftVolumePreservationEnabled,
  createScenario,
  snapshotScenario,
  restoreScenario,
  serializeScenario,
  loadScenario,
  setLinearVelocity,
  tearSoftEdges,
} from '../src/index';

const cases = readFileSync(new URL('./fixtures/rapier-pressure.csv', import.meta.url), 'utf8')
  .trim()
  .split('\n')
  .slice(1)
  .map((line) => line.split(',').map(Number));
const wasm = createWasmSoftStepper();
const dt = 1 / 120;
for (const advance of [stepSoftBodies, wasm])
  for (const dim of [2, 3] as const)
    for (const count of [2, 3]) {
      const label =
        (advance === wasm ? 'WASM' : 'TS') +
        ' ' +
        dim +
        'D grid with ' +
        count ** dim +
        ' particles';
      it('matches Rapier pressure corrections and target changes on ' + label, () => {
        const rows = cases.filter((row) => row[0] === dim && row[1] === count);
        expect(rows.length).toBe(32 * 5);
        const v = (x = 0, y = 0, z = 0) => [x, y, z].slice(0, dim);
        for (let j = 0; j < rows.length; j += 5) {
          const [, , passes, pin, initial, target] = rows[j]!;
          const w = createWorld({ dims: dim, gravity: v() });
          const body = addSoftBody(w, {
            ...softGrid(v(), v(1, 0.75, 0.5), v(count, count, count)),
            volumeFactor: target!,
            volumePreservation: !!initial,
            maxVolumeCorrectionSpeed: 3,
            elementOrder: 'colored',
            pinned: pin ? [0] : [],
            particleRadius: 0,
            material: { edgeHertz: 12, bendHertz: 12, volumeHertz: 12, dampingRatio: 0.25 },
          });
          for (let i = 0; i < 5; i++) {
            const [, , , , , , step, enabled, factor, rest, volume, ...speeds] = rows[j + i]!;
            expect(step).toBe(i);
            if (i === 2) setSoftVolumePreservation(body, !initial);
            if (i === 3) setSoftVolumeFactor(body, 1.125);
            if (i === 4) setSoftVolumePreservation(body, true);
            if (i) advance(w, [body], dt, { iterations: passes! });
            expect(isSoftVolumePreservationEnabled(body)).toBe(!!enabled);
            expect(body.volumeFactor).toBe(factor!);
            expect(Math.abs(body.restVolume - rest!)).toBeLessThan(2e-6);
            const state = softState(body);
            expect(Math.abs(state.volume - volume!)).toBeLessThan(3e-6);
            const got = state.velocities.flat();
            expect(got.length).toBe(speeds.length);
            for (const [k, speed] of speeds.entries())
              expect(Math.abs(got[k]! - speed)).toBeLessThan(1e-5);
          }
        }
      });
    }

it('limits the pressure bias without limiting incoming velocity or changing legacy zero semantics', () => {
  const w = createWorld({ dims: 2, gravity: [0, 0] });
  const grid = softGrid([0, 0], [1, 1], [2, 2]);
  const b = addSoftBody(w, {
    ...grid,
    maxVolumeCorrectionSpeed: 0.25,
    volumeFactor: 10,
    material: { volumeHertz: 20 },
  });
  for (const h of b.particles) setLinearVelocity(w, h, [10, 0]);
  stepSoftBodies(w, [b], dt, { iterations: 1 });
  for (const [x, y] of softState(b).velocities)
    expect(Math.hypot(x! - 10, y!)).toBeCloseTo(0.25, 9);
  setSoftVolumeFactor(b, 0);
  expect(isSoftVolumePreservationEnabled(b)).toBe(false);
  setSoftVolumePreservation(b, true);
  expect(b.volumeFactor).toBe(1);
  tearSoftEdges(b, [0]);
  if (!b.restVolume) expect(isSoftVolumePreservationEnabled(b)).toBe(false);
  const strand = addSoftBody(w, { ...softRope([0, 0], [1, 0], 4), volumePreservation: false });
  expect(isSoftVolumePreservationEnabled(strand)).toBe(false);
  expect(() => setSoftVolumePreservation(strand, true)).toThrow();
  expect(() => addSoftBody(w, { ...grid, maxVolumeCorrectionSpeed: -1 })).toThrow();
  expect(() => addSoftBody(w, { ...grid, elementOrder: 'invalid' as 'colored' })).toThrow();
});

for (const format of ['json', 'yaml'] as const)
  it('restores a disabled zero target and a finite pressure limit from ' + format, () => {
    const scene = createScenario({
      version: 1,
      world: { dims: 2, gravity: [0, 0] },
      assets: [],
      instances: [],
      softBodies: [
        {
          id: 'pad',
          mesh: { type: 'grid', center: [0, 0], halfExtents: [1, 1], counts: [3, 3] },
          volumePreservation: true,
          volumeFactor: 1.25,
          elementOrder: 'colored',
          maxVolumeCorrectionSpeed: 0.25,
        },
      ],
    });
    const s = loadScenario(serializeScenario(scene.scenario, format), format);
    const a = s.softBodies.get('pad')!;
    setSoftVolumePreservation(a, false);
    setSoftVolumeFactor(a, 0);
    const t = restoreScenario(snapshotScenario(s));
    const b = t.softBodies.get('pad')!;
    expect(isSoftVolumePreservationEnabled(b)).toBe(false);
    expect(b.volumeFactor).toBe(0);
    expect(b.maxVolumeCorrectionSpeed).toBe(0.25);
    expect(b.elementOrder).toBe('colored');
    for (const body of [a, b]) setSoftVolumePreservation(body, true);
    stepSoftBodies(s.world, [a], dt, { iterations: 1 });
    wasm(t.world, [b], dt, { iterations: 1 });
    expect(softState(b).volume).toBeLessThan(4);
    expect(softState(b).volume).toBeCloseTo(softState(a).volume, 7);
  });
