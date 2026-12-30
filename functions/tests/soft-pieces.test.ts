import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  addSoftBody,
  createWorld,
  createWasmSoftStepper,
  getLinearVelocity,
  getPosition,
  hasBody,
  loadScenario,
  removeSoftBody,
  softCellPlasticDeformation,
  resetSoftPlasticity,
  restoreScenario,
  separateScenarioSoftBody,
  separateSoftPieces,
  serializeScenario,
  setLinearVelocity,
  setPosition,
  setSoftMaterial,
  softRope,
  softState,
  snapshotScenario,
  splitSoftCells,
  splitSoftRope,
  stepSoftBodies,
  type Scenario,
} from '../src/index';

interface State {
  x: number[];
  v: number[];
}
interface Trial {
  dim: 2 | 3;
  shift: number;
  dt: number;
  reverse: boolean;
  parts: (State & { ids: number[]; root: boolean; m: number[] })[];
  frames: { frame: number; states: State[] }[];
}
const trials: Trial[] = JSON.parse(
  readFileSync(new URL('./fixtures/rapier-pieces.json', import.meta.url), 'utf8')
);

for (const [label, advance] of [
  ['TypeScript', stepSoftBodies],
  ['WASM', createWasmSoftStepper()],
] as const)
  it(
    'tracks independently accelerated Rapier simplex pieces with ' + label,
    () => {
      let samples = 0,
        worstX = 0,
        worstV = 0,
        rootCount = 0;
      for (const { dim, shift, dt, reverse, parts, frames } of trials) {
        const p = (x = 0, y = 0, z = 0) => [x, y, z].slice(0, dim);
        const positions = [p(), p(1), p(0, 1)];
        if (dim === 3) positions.push(p(0, 0, 1));
        positions.push(p(1, 1, 1));
        const cells =
          dim === 2
            ? [
                [0, 1, 2],
                [1, 3, 2],
              ]
            : [
                [0, 1, 2, 3],
                [1, 2, 3, 4],
              ];
        const w = createWorld({ dims: dim, gravity: p() });
        const b = addSoftBody(w, {
          positions,
          cells,
          particleMass: 1.5,
          particleRadius: 0,
          elasticity: {
            model: 'corotational',
            youngModulus: 1200,
            poissonRatio: 0.25,
            elasticDampingRatio: 0,
            deformationDamping: 0,
          },
        });
        for (const [i, h] of b.particles.entries())
          setLinearVelocity(w, h, p(0.25 * i, 0.125 - i * 0.5, 0.75 + i));
        setPosition(w, b.particles[1]!, p(1 + shift, 0.5 * shift));
        const k = dim === 2 ? 0.5 : 0.375;
        const blade =
          dim === 2
            ? [
                [k, -1],
                [k, 2],
              ]
            : [
                [k, -1, -1],
                [k, 4, -1],
                [k, -1, 4],
              ];
        const seam = splitSoftCells(b, reverse ? blade.reverse() : blade)!;
        const origin = [...positions.keys(), ...seam.copies.map(([i]) => i)];
        const before = b.particles.slice();
        const separated = separateSoftPieces(b);
        expect(separated).toHaveLength(2);
        expect(separated[0]!.body === b).toBe(true);
        const match = parts.map((part) => {
          const own = separated.find((piece) =>
            piece.particleIndices.every((i) => part.ids.includes(origin[i]!))
          )!;
          const locals = part.ids.map((id) =>
            own.particleIndices.findIndex((i) => origin[i] === id)
          );
          if ((own.body === b) === part.root) rootCount++;
          expect(locals.map((i) => own.body.masses[i])).toEqual(part.m);
          for (const [local, i] of own.particleIndices.entries())
            expect(own.body.particles[local]).toBe(before[i]!);
          return { body: own.body, locals };
        });
        const bodies = separated.map((x) => x.body);
        for (let frame = 1; frame <= 8; frame++) {
          if (frame === 3) {
            const j = parts.findIndex((part) => part.ids.includes(0));
            const { body, locals } = match[j]!;
            setLinearVelocity(
              w,
              body.particles[locals[parts[j]!.ids.indexOf(0)]!]!,
              p(-0.35, 1.25, 0.75)
            );
          }
          advance(w, bodies, dt, { iterations: 1 });
          const ref = frames.find((entry) => entry.frame === frame);
          if (!ref) continue;
          for (const [j, { body, locals }] of match.entries()) {
            const { x, v } = ref.states[j]!;
            for (const [i, local] of locals.entries()) {
              const h = body.particles[local]!;
              const actual = getPosition(w, h),
                speed = getLinearVelocity(w, h);
              for (let axis = 0; axis < dim; axis++) {
                worstX = Math.max(worstX, Math.abs(x[i * dim + axis]! - actual[axis]!));
                worstV = Math.max(worstV, Math.abs(v[i * dim + axis]! - speed[axis]!));
                samples++;
              }
            }
          }
        }
      }
      expect(rootCount).toBe(48);
      expect(samples).toBe(1728);
      expect(worstX).toBeLessThan(1e-6);
      expect(worstV).toBeLessThan(1.5e-5);
    },
    30000
  );

it('keeps material edits, force changes and deletion local to one strand', () => {
  const w = createWorld({ dims: 2, gravity: [0, 0] });
  const chain = addSoftBody(w, { ...softRope([0, 0], [6, 0], 7), particleRadius: 0 });
  expect(separateSoftPieces(chain)).toEqual([]);
  splitSoftRope(chain, 3, { minPiece: 1 });
  const pieces = separateSoftPieces(chain);
  const other = pieces[1]!.body;
  setSoftMaterial(other, { edgeHertz: 12 });
  expect(chain.material.edgeHertz).not.toBe(other.material.edgeHertz);
  for (const h of other.particles) setLinearVelocity(w, h, [2, 0]);
  stepSoftBodies(w, [chain, other], 0.01);
  expect(softState(chain).velocities.every((v) => Math.hypot(...v) < 1e-10)).toBe(true);
  removeSoftBody(other);
  stepSoftBodies(w, [chain], 0.01);
  for (const h of other.particles) expect(hasBody(w, h)).toBe(false);
  for (const h of chain.particles) expect(hasBody(w, h)).toBe(true);
  expect(w.bodies.alive.reduce((n, x) => n + x, 0)).toBe(chain.particles.length);
});

it('recovers repeated named divisions and rejects an invalid name before transfer', () => {
  const doc: Scenario = {
    version: 1,
    world: { dims: 2, gravity: [0, 0] },
    assets: [],
    instances: [],
    softBodies: [
      {
        id: 'strip',
        particleRadius: 0,
        mesh: {
          type: 'mesh',
          positions: [
            [0, 0],
            [1, 0],
            [0, 1],
            [1, 1],
            [2, 0],
            [2, 1],
          ],
          cells: [
            [0, 1, 2],
            [1, 3, 2],
            [1, 4, 3],
            [4, 5, 3],
          ],
        },
      },
    ],
  };
  for (const format of ['json', 'yaml'] as const) {
    const scene = loadScenario(serializeScenario(doc, format), format);
    const strip = scene.softBodies.get('strip')!;
    splitSoftCells(strip, [
      [1, -1],
      [1, 2],
    ]);
    const before = snapshotScenario(scene);
    for (const names of [['strip'], [''], [], ['other', 'other']])
      expect(() => separateScenarioSoftBody(scene, 'strip', names)).toThrow();
    expect(snapshotScenario(scene)).toEqual(before);
    const [left, right] = separateScenarioSoftBody(scene, 'strip', ['right']);
    expect(left!.body === strip).toBe(true);
    expect(scene.softBodies.get('right') === right!.body).toBe(true);
    splitSoftCells(right!.body, [
      [1.5, -1],
      [1.5, 2],
    ]);
    separateScenarioSoftBody(scene, 'right', ['tip']);
    setSoftMaterial(scene.softBodies.get('tip')!, { edgeHertz: 2 });
    for (const h of strip.particles) setLinearVelocity(scene.world, h, [0.25, 0.7]);
    stepSoftBodies(scene.world, [...scene.softBodies.values()], 0.01);
    const saved = snapshotScenario(scene),
      again = restoreScenario(saved);
    expect([...again.softBodies.keys()]).toEqual(['strip', 'right', 'tip']);
    expect(snapshotScenario(again)).toEqual(saved);
    for (const current of [scene, again])
      stepSoftBodies(current.world, [...current.softBodies.values()], 0.01);
    expect(snapshotScenario(again)).toEqual(snapshotScenario(scene));
  }
});

it('transfers permanent strain by cell and honors resets after named separation', () => {
  const doc: Scenario = {
    version: 1,
    world: { dims: 2, gravity: [0, 0] },
    assets: [],
    instances: [],
    softBodies: [
      {
        id: 'panel',
        mesh: {
          type: 'mesh',
          positions: [
            [0, 0],
            [1, 0],
            [0, 1],
            [1, 1],
          ],
          cells: [
            [0, 1, 2],
            [1, 3, 2],
          ],
        },
        elasticity: {
          youngModulus: 500,
          poissonRatio: 0.25,
          plasticYield: 0.04,
          plasticMax: 0.25,
          plasticCreep: 20,
        },
      },
    ],
  };
  const scene = loadScenario(serializeScenario(doc, 'json'), 'json');
  const panel = scene.softBodies.get('panel')!;
  setPosition(scene.world, panel.particles[0]!, [-0.25, 0]);
  stepSoftBodies(scene.world, [panel], 0.01, { iterations: 1 });
  const strain = softCellPlasticDeformation(panel, 0);
  expect(strain[0]![0]).toBeGreaterThan(1);
  splitSoftCells(panel, [
    [0.5, -1],
    [0.5, 2],
  ]);
  separateScenarioSoftBody(scene, 'panel', ['other']);
  expect(softCellPlasticDeformation(panel, 0)).toEqual(strain);
  const resumed = restoreScenario(snapshotScenario(scene));
  expect(softCellPlasticDeformation(resumed.softBodies.get('panel')!, 0)).toEqual(strain);
  resetSoftPlasticity(panel);
  const again = restoreScenario(snapshotScenario(scene));
  expect(softCellPlasticDeformation(again.softBodies.get('panel')!, 0)).toEqual([
    [1, 0],
    [0, 1],
  ]);
  expect(snapshotScenario(again)).toEqual(snapshotScenario(scene));
});
