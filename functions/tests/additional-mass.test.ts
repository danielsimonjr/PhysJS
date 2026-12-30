import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  createWorld,
  addBody,
  addCollider,
  removeCollider,
  removeBody,
  applyAngularImpulse,
  getAngularVelocity,
  setAngularVelocity,
  setColliderMass,
  setAdditionalMass,
  getAdditionalMass,
  getMass,
  getBodyMassFrame,
  getBodyMassProperties,
  snapshot,
  restore,
  getBodyOriginPose,
  setBodyType,
  loadScenario,
  serializeScenario,
  snapshotScenario,
  restoreScenario,
  setDensity,
  step,
  createWasmStepper,
} from '../src/index';

const fixture = readFileSync(new URL('./fixtures/rapier-ballast.csv', import.meta.url), 'utf8')
  .trim()
  .split('\n')
  .slice(1)
  .map((line) => line.split(',').map(Number));
for (const dims of [2, 3] as const)
  it(
    'refits mass and effective inertia across Rapier collider and load replacements in ' +
      dims +
      'D',
    () => {
      const flat = dims === 2;
      const v = (x: number, y: number, z: number) => [x, y, z].slice(0, dims);
      const spin = (x: number, y: number, z: number) => (flat ? [z] : [x, y, z]);
      const data = fixture.filter((row) => row[0] === dims);
      let peak = 0,
        centre = 0,
        angular = 0,
        speed = 0;
      expect(data.length).toBe(84);
      for (const variant of [0, 1, 2])
        for (const load of [0, 1, 2, 3]) {
          const w = createWorld({ dims, gravity: v(0, 0, 0) });
          const b = addBody(w, { type: 'dynamic', massFrame: 'automatic' });
          const make = (radius: number, mass: number, offset: number[]) =>
            addCollider(w, b, {
              shape: flat ? { type: 'circle', radius } : { type: 'sphere', radius },
              density: 1,
              massOverride: mass,
              offset,
            });
          const a = make(0.5, 2, v(-0.875, 0.5, 0.25));
          const c = make(0.25, 3, v(0.875, variant * 0.375, -0.5));
          const assign = () =>
            setAdditionalMass(
              w,
              b,
              load <= 1
                ? load === 0
                  ? 0
                  : 2.25
                : {
                    mass: 2.25,
                    inertia: spin(1.25, 1.5, flat ? 1.5 : 2),
                    centroid: load === 2 ? v(0, 0, 0) : v(0.375, -0.25, 0.625),
                    ...(!flat && load === 3 && { rotation: [0.5, 0.5, 0.5, 0.5] }),
                  }
            );
          assign();
          for (const row of data.filter((row) => row[1] === variant && row[2] === load)) {
            const phase = row[3]!;
            if (phase === 1) setColliderMass(w, c, 4);
            if (phase === 2) removeCollider(w, a);
            if (phase === 3) setAdditionalMass(w, b, 0);
            if (phase === 4) assign();
            if (phase === 5) removeCollider(w, c);
            if (phase === 6) make(0.5, 1.25, v(1, -1, 0.25));
            const m = getBodyMassProperties(w, b);
            const arm = getBodyMassFrame(w, b).position;
            const tensor = m.effectiveWorldInverseInertia;
            const upper = flat
              ? [0, 0, 0, 0, 0, tensor[0]![0]!]
              : tensor.flatMap((r, i) => r.slice(i));
            const delta = (start: number, values: number[]) =>
              Math.max(...values.map((x, k) => Math.abs(x - row[start + k]!)));
            peak = Math.max(peak, delta(4, [m.mass === Infinity ? 0 : m.mass]));
            centre = Math.max(centre, delta(5, arm));
            angular = Math.max(angular, delta(8, upper));
            setAngularVelocity(w, b, spin(0, 0, 0));
            applyAngularImpulse(w, b, spin(0.5, -1, 0.2));
            speed = Math.max(speed, delta(flat ? 16 : 14, getAngularVelocity(w, b)));
            expect(w.colliders.byHandle.size).toBe(phase < 2 ? 2 : phase === 5 ? 0 : 1);
            for (const x of getBodyOriginPose(w, b).position) expect(x).toBeCloseTo(0, 12);
          }
        }
      expect(peak).toBeLessThan(2.4e-7);
      expect(centre).toBeLessThan(5.2e-8);
      expect(angular).toBeLessThan(flat ? 1.2e-7 : 2.7e-5);
      expect(speed).toBeLessThan(flat ? 9.1e-8 : 2.7e-5);
    }
  );

it('keeps added properties in the authored frame across edits and checkpoints', () => {
  const w = createWorld({ dims: 2 });
  const b = addBody(w, { type: 'dynamic', massFrame: 'automatic' });
  const c = addCollider(w, b, {
    shape: { type: 'circle', radius: 1 },
    offset: [-1, 0],
    density: 1 / Math.PI,
  });
  const weight = { mass: 1, centroid: [1, 0], inertia: [2] };
  setAdditionalMass(w, b, weight);
  const st = snapshot(w);
  weight.centroid[0] = 10;
  const copy = getAdditionalMass(w, b);
  expect(copy).toEqual({ mass: 1, centroid: [1, 0], inertia: [2] });
  if (typeof copy !== 'number') (copy.centroid as number[])[0] = 4;
  expect(getMass(w, b)).toBeCloseTo(2, 13);
  expect(getBodyMassProperties(w, b).principalInertia[0]).toBeCloseTo(4.5, 13);
  setDensity(w, c, 3 / Math.PI);
  expect(getMass(w, b)).toBeCloseTo(4, 13);
  expect(getBodyMassFrame(w, b).position[0]).toBeCloseTo(-0.5, 13);
  setAdditionalMass(w, b, 0);
  expect(getMass(w, b)).toBeCloseTo(3, 13);
  restore(w, st);
  expect(snapshot(w)).toEqual(st);
  setBodyType(w, b, 'static');
  setBodyType(w, b, 'dynamic');
  expect(getMass(w, b)).toBeCloseTo(2, 13);
  removeBody(w, b);
  expect(() => getAdditionalMass(w, b)).toThrow();
  expect(getAdditionalMass(w, addBody(w, { type: 'dynamic', mass: 2 }))).toBe(0);
});

it('rejects unbalanced principal frames and invalid additions atomically', () => {
  const w = createWorld({ dims: 3 });
  const b = addBody(w, { type: 'dynamic' });
  addCollider(w, b, { shape: { type: 'sphere', radius: 1 }, density: 1 });
  setAdditionalMass(w, b, 1);
  const st = snapshot(w);
  for (const load of [
    -1,
    Infinity,
    { mass: 1, inertia: [1, 1, 1], centroid: [0, 1, 0] },
    { mass: 1, inertia: [1, 1, -1] },
    { mass: 1, inertia: [0] },
  ]) {
    expect(() => setAdditionalMass(w, b, load)).toThrow();
    expect(snapshot(w)).toEqual(st);
  }
});

it('round trips a shared mass model and instance replacements through JSON and YAML', () => {
  const a = loadScenario(
    JSON.stringify({
      version: 1,
      world: { dims: 2 },
      assets: [
        {
          id: 'weight',
          body: { type: 'dynamic', massFrame: 'automatic' },
          additionalMass: { mass: 1, centroid: [1, 0], inertia: [2] },
          colliders: [{ shape: { type: 'circle', radius: 1 }, density: 1 / Math.PI }],
        },
      ],
      instances: [
        { id: 'off', asset: 'weight' },
        { id: 'scaled', asset: 'weight', position: [3, 0], additionalMass: 1 },
        { id: 'empty', asset: 'weight', position: [6, 0], additionalMass: 0 },
      ],
    })
  );
  const b = restoreScenario(
    snapshotScenario(loadScenario(serializeScenario(a.scenario, 'yaml'), 'yaml'))
  );
  expect(getBodyMassFrame(a.world, a.bodies.get('off')!).position[0]).toBeCloseTo(0.5, 13);
  expect(getMass(a.world, a.bodies.get('scaled')!)).toBeCloseTo(2, 13);
  expect(getMass(a.world, a.bodies.get('empty')!)).toBeCloseTo(1, 13);
  step(a.world, 0.05);
  createWasmStepper()(b.world, 0.05);
  expect(snapshot(a.world)).toEqual(snapshot(b.world));
});

it('accumulates nearby first moments and added inertia far from the authored origin', () => {
  const w = createWorld({ dims: 2 });
  const b = addBody(w, { type: 'dynamic', massFrame: 'automatic' });
  addCollider(w, b, {
    shape: { type: 'circle', radius: 1 },
    density: 1,
    massOverride: 2,
    offset: [1e8, 0],
  });
  setAdditionalMass(w, b, { centroid: [1e8 + 1, 0], mass: 1, inertia: [1] });
  expect(getBodyMassProperties(w, b).principalInertia[0]).toBeCloseTo(2 + 2 / 3, 13);
  expect(getBodyMassFrame(w, b).position[0]).toBe(1e8 + 1 / 3);
});
