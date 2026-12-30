import { it, expect } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  createWasmSoftStepper,
  stepSoftBodies,
  createWorld,
  addSoftBody,
  softRope,
  setPosition,
  setLinearVelocity,
  softPieces,
  getPendingSoftTears,
  setPendingSoftTears,
  separateSoftPieces,
  serializeScenario,
  loadScenario,
  snapshotScenario,
  restoreScenario,
  type Scenario,
} from '../src/index';

interface Control {
  dim: 2 | 3;
  n: number;
  min: number | null;
  limit: number;
  input?: number[];
  threshold?: number;
  event: { torn: number[]; split: number[]; groups: number[][] } | null;
}
const sorted = (xs: number[][]) =>
  xs.map((x) => x.slice().sort((a, b) => a - b)).sort((a, b) => a[0]! - b[0]!);
for (const [name, advance] of [
  ['TS', stepSoftBodies],
  ['WASM', createWasmSoftStepper()],
] as const)
  for (const mode of ['auto', 'pending'])
    it(
      'replays ' + mode + ' strand tears in Rapier 2D and 3D on ' + name,
      () => {
        const cases = JSON.parse(
          readFileSync(new URL('./fixtures/rapier-' + mode + '-rope.json', import.meta.url), 'utf8')
        ) as Control[];
        let hits = 0;
        for (const { dim, n, min, limit, input, threshold, event } of cases) {
          const p = (x = 0, y = 0, z = 0) => [x, y, z].slice(0, dim);
          const w = createWorld({ dims: dim, gravity: p() });
          const b = addSoftBody(w, {
            ...softRope(p(), p((n - 1) / 2), n),
            masses: Array.from({ length: n }, (_, i) => (i + 2) * 0.25),
            pinned: [0, n - 1],
            particleRadius: 0,
            material: {
              edgeHertz: 5,
              bendHertz: 5,
              dampingRatio: 0.25,
              tearSampling: 'rapier',
              ...(threshold && { tearStrain: threshold }),
            },
          });
          b.particles.forEach((h, j) => {
            setPosition(w, h, p(j * 0.53125, (j % 3) * 0.0625, j * 0.015625));
            if (j > 0 && j < n - 1)
              setLinearVelocity(w, h, p(0.25 * j, 0.125 * (j % 2), -0.0625 * j));
          });
          const options = { ...(min !== null && { minPiece: min }), maxTearsPerStep: limit };
          if (input) setPendingSoftTears(b, { edges: input, ...options });
          const endpoints = b.edges.map((e) => [e.a, e.b]);
          const report = advance(w, [b], 1 / 120, {
            iterations: 4,
            ...(!input && { ropeFracture: options }),
          });
          expect(getPendingSoftTears(b)).toBeNull();
          expect(report.tears).toEqual([]);
          const splits = report.ropeSplits ?? [];
          const pairs = splits.flatMap((t) => [t.copy, t.source]);
          expect(pairs).toEqual(event?.split ?? []);
          expect(splits.flatMap((e) => endpoints[e.edge]!)).toEqual(event?.torn ?? []);
          if (event) {
            hits++;
            expect(sorted(softPieces(b))).toEqual(sorted(event.groups));
          }
        }
        expect(hits).toBe(mode === 'auto' ? 192 : 304);
        expect(cases).toHaveLength(mode === 'auto' ? 216 : 432);
      },
      30000
    );

for (const format of ['json', 'yaml'] as const)
  it('persists one-shot tear requests across ' + format + ' and binary restore', () => {
    const spec: Scenario = {
      version: 1,
      world: { dims: 2, gravity: [0, 0] },
      assets: [],
      instances: [],
      softBodies: [
        {
          id: 'line',
          mesh: { type: 'rope', start: [0, 0], end: [5.5, 0], particles: 12 },
          pendingTears: { edges: [9, 1, 9], minPiece: 1, maxTearsPerStep: 2 },
        },
      ],
    };
    const scene = loadScenario(serializeScenario(spec, format), format);
    const b = scene.softBodies.get('line')!;
    const saved = snapshotScenario(scene);
    const expected = { edges: [1, 9], minPiece: 1, maxTearsPerStep: 2 };
    expect(getPendingSoftTears(b)).toEqual(expected);
    for (const invalid of [
      { edges: [-1] },
      { edges: [] },
      { edges: [1, 3.5] },
      { edges: [1], cells: [1] },
      { edges: [1], maxTearsPerStep: -1 },
      { cells: [0] },
      { edges: [1], minPiece: 0 },
    ]) {
      expect(() => setPendingSoftTears(b, invalid)).toThrow();
    }
    expect(() => stepSoftBodies(scene.world, [b], -1)).toThrow();
    expect(separateSoftPieces(b)).toEqual([]);
    expect(snapshotScenario(scene)).toEqual(saved);
    const resumed = restoreScenario(saved);
    const rb = resumed.softBodies.get('line')!;
    expect(getPendingSoftTears(rb)).toEqual(expected);
    const edges = [9, 1];
    setPendingSoftTears(b, null);
    expect(getPendingSoftTears(b)).toBeNull();
    setPendingSoftTears(b, { ...expected, edges });
    edges.pop();
    const req = getPendingSoftTears(b)!;
    (req.edges as number[]).pop();
    expect(getPendingSoftTears(b)).toEqual(expected);
    const dt = 1 / 120;
    const report = stepSoftBodies(scene.world, [b], dt);
    expect(report.ropeSplits?.map((s) => s.edge)).toEqual([1, 9]);
    expect(createWasmSoftStepper()(resumed.world, [rb], dt).ropeSplits).toEqual(report.ropeSplits);
    expect(snapshotScenario(resumed)).toEqual(snapshotScenario(scene));
    const done = restoreScenario(snapshotScenario(scene));
    const rope = done.softBodies.get('line')!;
    expect(getPendingSoftTears(rope)).toBeNull();
    expect(stepSoftBodies(done.world, [rope], dt).ropeSplits).toBeUndefined();
  });
