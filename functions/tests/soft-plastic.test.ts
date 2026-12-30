import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  addSoftBody,
  createWorld,
  createWasmSoftStepper,
  softEdgePlasticStrain,
  setSoftMaterial,
  resetSoftPlasticity,
  loadScenario,
  serializeScenario,
  restoreScenario,
  snapshotScenario,
  setPosition,
  setLinearVelocity,
  softState,
  stepSoftBodies,
  tearSoftEdges,
  type Scenario,
  type SoftMaterial,
} from '../src/index';

interface Cycle {
  dim: 2 | 3;
  length: number;
  pinned: boolean;
  hz: number;
  damp: number;
  dt: number;
  yieldStrain: number;
  creep: number;
  limit: number;
  flow: 0 | 1 | 2;
  frames: [number, number, number, number, number, number, number, number][];
}
const cycles: Cycle[] = JSON.parse(
  readFileSync(new URL('./fixtures/rapier-plastic.json', import.meta.url), 'utf8')
);
const modes = ['both', 'compression', 'tension'] as const;

for (const [name, step] of [
  ['TypeScript', stepSoftBodies],
  ['scalar WASM', createWasmSoftStepper({ simd: 'off' })],
  ['SIMD WASM', createWasmSoftStepper({ simd: 'required' })],
] as const) {
  it(
    'replays 1,296 directional Rapier plastic returns and distinguishes applied and retained impulses on ' +
      name,
    () => {
      expect(cycles).toHaveLength(108);
      let gap = 0;
      for (const {
        dim,
        length,
        pinned,
        hz,
        damp,
        dt,
        yieldStrain,
        creep,
        limit,
        flow,
        frames,
      } of cycles) {
        const p = (x: number) => [x, 0, 0].slice(0, dim);
        const w = createWorld({ dims: dim, gravity: p(0) });
        const b = addSoftBody(w, {
          positions: [p(0), p(length)],
          edges: [[0, 1]],
          masses: [0.75, 1.25],
          pinned: pinned ? [0] : [],
          material: {
            edgeHertz: hz,
            dampingRatio: damp,
            tearForce: 1e6,
            tearStrain: 4,
            tearSampling: 'rapier',
            plasticYield: yieldStrain,
            plasticCreep: creep,
            plasticMax: limit,
            plasticFlow: modes[flow],
            plasticModel: 'rapier',
          },
        });
        expect(frames).toHaveLength(12);
        for (const [x, v, x2, v2, rest, plastic, retained, stress] of frames) {
          if (!pinned) {
            setPosition(w, b.particles[0]!, p(0));
            setLinearVelocity(w, b.particles[0]!, p(0));
          }
          setPosition(w, b.particles[1]!, p(x));
          setLinearVelocity(w, b.particles[1]!, p(v));
          step(w, [b], dt, { iterations: 1 });
          const state = softState(b),
            e = b.edges[0]!;
          expect(Math.abs(state.positions[1]![0]! - x2)).toBeLessThan(2.3e-7);
          expect(Math.abs(state.velocities[1]![0]! - v2)).toBeLessThan(4.7e-6);
          expect(Math.abs(e.restLength - rest)).toBeLessThan(2.1e-7);
          expect(Math.abs(softEdgePlasticStrain(b, 0) - plastic)).toBeLessThan(1.2e-7);
          expect(Math.abs(e.retainedImpulse - retained)).toBeLessThan(5e-6);
          expect(Math.abs(e.impulse - 1.25 * (v - v2))).toBeLessThan(6e-6);
          expect(Math.abs(e.stress - stress)).toBeLessThan(1.5e-8);
          expect(e.impulse).toBeCloseTo(1.25 * (v - state.velocities[1]![0]!), 11);
          gap = Math.max(gap, Math.abs(e.impulse - e.retainedImpulse));
        }
      }
      expect(gap).toBeGreaterThan(24);
    }
  );
}

const material: SoftMaterial = {
  plasticModel: 'rapier',
  plasticYield: 0.05,
  plasticCreep: 120,
  plasticMax: 0.2,
  plasticFlow: 'tension',
  tearSampling: 'rapier',
  tearForce: 1e4,
  edgeHertz: 5,
  dampingRatio: 0.2,
};
it('replays the retained force after yielding, including after a YAML and JSON checkpoint', () => {
  const doc: Scenario = {
    version: 1,
    world: { dims: 2, gravity: [0, 0] },
    assets: [],
    instances: [],
    softBodies: [
      {
        id: 'strand',
        mesh: {
          type: 'mesh',
          positions: [
            [0, 0],
            [1, 0],
          ],
          edges: [[0, 1]],
        },
        material,
      },
    ],
  };
  for (const format of ['yaml', 'json'] as const) {
    const scene = loadScenario(serializeScenario(doc, format), format),
      b = scene.softBodies.get('strand')!;
    setPosition(scene.world, b.particles[1]!, [1.2, 0]);
    stepSoftBodies(scene.world, [b], 1 / 120);
    const e = b.edges[0]!;
    expect(e.restLength).toBeCloseTo(1.2 / 1.05, 12);
    const held = e.retainedImpulse;
    expect(held).toBeCloseTo((e.impulse * (1.2 - e.restLength)) / 0.2, 12);
    const copy = restoreScenario(snapshotScenario(scene)),
      other = copy.softBodies.get('strand')!;
    expect(b.edges).toEqual(other.edges);
    for (const body of [b, other]) {
      setSoftMaterial(body, { edgeHertz: 0 });
      stepSoftBodies(body.world, [body], 1 / 120);
      expect(body.edges[0]!.stress).toBeCloseTo((held * 120) / 1e4, 12);
    }
    expect(snapshotScenario(copy)).toEqual(snapshotScenario(scene));
    resetSoftPlasticity(b);
    expect(softEdgePlasticStrain(b, 0)).toBe(0);
    tearSoftEdges(b, [0]);
    expect(e.retainedImpulse).toBe(0);
  }
});

it('applies directional limits to both models without allowing slack springs to creep under compression', () => {
  for (const plasticModel of ['exponential', 'rapier'] as const) {
    for (const plasticFlow of modes) {
      for (const tensionOnly of [false, true]) {
        const w = createWorld({ dims: 2, gravity: [0, 0] });
        const b = addSoftBody(w, {
          positions: [
            [0, 0],
            [1, 0],
          ],
          edges: [[0, 1]],
          material: { ...material, plasticModel, plasticFlow, tensionOnly },
        });
        setPosition(w, b.particles[1]!, [0.7, 0]);
        stepSoftBodies(w, [b], 1 / 120);
        const strain = softEdgePlasticStrain(b, 0);
        if (tensionOnly || plasticFlow === 'tension') expect(strain).toBe(0);
        else expect(strain).toBeLessThan(-0.1);
        expect(Math.abs(strain)).toBeLessThanOrEqual(0.2);
        expect(() => softEdgePlasticStrain(b, 1)).toThrow();
      }
    }
  }
});
