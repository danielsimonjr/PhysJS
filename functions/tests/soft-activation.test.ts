import { it, expect } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  createScenario,
  stepScenarioSoftBodies,
  restoreScenario,
  snapshotScenario,
  createWasmSoftStepper,
  stepSoftBodies,
  applyImpulse,
  getLinearVelocity,
  getPosition,
  setPendingSoftTears,
  getPendingSoftTears,
  isSoftBodyEnabled,
  setSoftBodyEnabled,
  setBodyEnabled,
  isBodyEnabled,
  getSoftClusterProxy,
  loadScenario,
  serializeScenario,
  type Scenario,
} from '../src/index';
interface RecordRow {
  dim: 2 | 3;
  gravity: number;
  drive: boolean;
  cut: boolean;
  proxy: boolean;
  logs: {
    index: number;
    enabled: boolean;
    pending: boolean;
    proxy?: boolean;
    mass: number;
    m: number;
    center: number[] | null;
    position: number[];
    velocity: number[];
    particles: number;
  }[];
}
const rows = JSON.parse(
  readFileSync(new URL('./fixtures/rapier-soft-pause.json', import.meta.url), 'utf8')
) as RecordRow[];
const wasm = createWasmSoftStepper();
function input({ dim, gravity, proxy }: RecordRow): Scenario {
  const p = (x = 0, y = 0) => [x, y, 0].slice(0, dim);
  return {
    version: 1,
    world: { dims: dim, gravity: p(0, gravity) },
    assets: proxy ? [{ id: 'driver', body: { type: 'kinematic-velocity' } }] : [],
    instances: proxy ? [{ id: 'proxy', asset: 'driver' }] : [],
    softBodies: [
      {
        id: 'rope',
        mesh: { type: 'rope', start: p(), end: p(4), particles: 5 },
        particleRadius: 0,
        particleMass: 1,
        linearDamping: 0,
        material: { edgeHertz: 5, bendHertz: 5, dampingRatio: 0.25 },
      },
    ],
    softClusters: proxy
      ? [{ id: 'group', body: 'rope', particles: [0, 1, 2], proxy: 'proxy' }]
      : [],
  };
}
for (const [name, advance] of [
  ['TS', stepSoftBodies],
  ['WASM', wasm],
] as const)
  it(
    'reproduces Rapier pause, edits, queued fracture and reactivation on ' + name,
    () => {
      let samples = 0;
      for (const row of rows) {
        let s = createScenario(input(row));
        for (const r of row.logs) {
          if (r.index === 5) s = restoreScenario(snapshotScenario(s));
          const b = s.softBodies.get('rope')!,
            w = s.world;
          const load = (v: number[]) =>
            b.particles.forEach((h, i) =>
              applyImpulse(
                w,
                h,
                v.slice(0, row.dim).map((x) => x * b.masses[i]!)
              )
            );
          if (!r.index) load([5, 2.5, -5]);
          if (r.index === 1) setSoftBodyEnabled(b, false);
          else if (r.index === 2) {
            if (row.drive) load([2, -3, 5]);
            if (row.cut) setPendingSoftTears(b, { edges: [2], minPiece: 1 });
          } else if (r.index === 7) setSoftBodyEnabled(b, true);
          else stepScenarioSoftBodies(s, 1 / 120, { advance, splitClusters: true });
          expect(isSoftBodyEnabled(b)).toBe(r.enabled);
          expect(!!getPendingSoftTears(b)).toBe(r.pending);
          expect(b.particles.length).toBe(r.particles);
          expect(b.masses[0]).toBe(r.m);
          expect(b.masses.reduce((a, x) => a + x, 0)).toBeCloseTo(r.mass, 6);
          const h = b.particles[0]!;
          const compare = (a: ArrayLike<number>, b: number[]) =>
            b.forEach((x, i) => expect(a[i]).toBeCloseTo(x, 5));
          compare(getPosition(w, h), r.position);
          compare(getLinearVelocity(w, h), r.velocity);
          if (r.center) {
            const proxy = getSoftClusterProxy(s.softClusters.get('group')!)!;
            expect(isBodyEnabled(w, proxy)).toBe(r.proxy!);
            compare(getPosition(w, proxy), r.center);
          }
          samples++;
        }
      }
      expect(samples).toBe(352);
    },
    30000
  );

it('preserves report indices and queued tears on another body, and rejects partially paused lattices', () => {
  const doc = input(rows[0]!);
  const original = doc.softBodies![0]!;
  for (const format of ['json', 'yaml'] as const) {
    const scene = loadScenario(
      serializeScenario(
        {
          ...doc,
          softBodies: [
            { ...original, enabled: false },
            { ...original, id: 'active', pendingTears: { edges: [1], minPiece: 1 } },
          ],
        },
        format
      ),
      format
    );
    const b = scene.softBodies.get('rope')!;
    expect(isSoftBodyEnabled(b)).toBe(false);
    const r = stepScenarioSoftBodies(scene, 0.01, {
      advance: wasm,
      surfaceContacts: { deformable: true },
    });
    expect(r.divisions[0]?.parent).toBe('active');
    expect(r.deformableContacts).toHaveLength(0);
    setBodyEnabled(scene.world, b.particles[0]!, true);
    expect(() => stepScenarioSoftBodies(scene, 0.01)).toThrow('disabled soft particle');
    setSoftBodyEnabled(b, true);
    expect(isSoftBodyEnabled(b)).toBe(true);
  }
});
