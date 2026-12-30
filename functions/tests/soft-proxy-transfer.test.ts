import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  createScenario,
  addBody,
  addJoint,
  stepScenarioSoftBodies,
  createWasmSoftStepper,
  getSoftClusterProxy,
  getPosition,
  getColliderPose,
  snapshotScenario,
  restoreScenario,
  stepSoftBodies,
  type ShapeDescriptor,
  type Scenario,
  setPendingSoftTears,
  addCollider,
} from '../src/index';
interface Row {
  dims: 2 | 3;
  n: number;
  weighted: boolean;
  input: number[];
  groups: number[][];
  proxies: { owner: number; same: boolean; position: number[]; num: number }[];
  colliders: { off: number[]; valid: boolean; owner: number; world: number[]; local: number[] }[];
}
const rows = JSON.parse(
  readFileSync(new URL('./fixtures/rapier-split-proxy.json', import.meta.url), 'utf8')
) as Row[];
function scenario({ dims, n, weighted, input, colliders }: Row): Scenario {
  const p = (x = 0) => [x, 0, 0].slice(0, dims);
  const shape: ShapeDescriptor =
    dims === 2 ? { type: 'circle', radius: 0.01 } : { type: 'sphere', radius: 0.01 };
  return {
    version: 1,
    world: { dims, gravity: p() },
    assets: [
      {
        id: 'sensors',
        body: { type: 'kinematic-velocity' },
        colliders: colliders.map(({ off }) => ({
          shape,
          offset: off,
          density: 1,
          contributesMass: false,
          sensor: true,
        })),
      },
    ],
    instances: [{ id: 'handle', asset: 'sensors' }],
    softBodies: [
      {
        id: 'line',
        mesh: { type: 'rope', start: p(), end: p(n - 1), particles: n },
        particleRadius: 0,
        masses: Array.from({ length: n }, (_, i) => (weighted ? (i + 2) * 0.25 : 1)),
        pendingTears: { edges: input, minPiece: 1 },
        material: { edgeHertz: 5, bendHertz: 5, dampingRatio: 0.25 },
      },
    ],
    softClusters: [
      {
        id: 'all',
        body: 'line',
        proxy: 'handle',
        particles: Array.from({ length: n }, (_, i) => i),
      },
    ],
  };
}
const wasm = createWasmSoftStepper();
for (const [name, advance] of [
  ['TS', stepSoftBodies],
  ['WASM', wasm],
] as const)
  it(
    'retains Rapier sensor poses and handles across strand separation on ' + name,
    () => {
      let transfers = 0,
        proxies = 0,
        count = 0;
      for (const row of rows) {
        const scene = createScenario(scenario(row));
        const { world: w } = scene;
        const primary = scene.bodies.get('handle')!;
        const report = stepScenarioSoftBodies(scene, 1 / 120, { advance, splitClusters: true });
        const ids = report.divisions[0]!.pieces.map((p) => p.id);
        expect(ids.length).toBe(row.groups.length);
        expect(report.clusterPieces.length).toBe(row.proxies.length);
        for (const { owner, same, position, num } of row.proxies) {
          const part = report.clusterPieces.find((piece) => piece.owner === ids[owner])!;
          const cluster = scene.softClusters.get(part.id)!;
          const h = getSoftClusterProxy(cluster)!;
          expect(h === primary).toBe(same);
          const center = getPosition(w, h);
          position.forEach((x, i) => expect(center[i]).toBeCloseTo(x, 5));
          const attached = [...w.colliders.byHandle].filter(([, c]) => c.body === h);
          expect(attached.length).toBe(num);
          proxies++;
          if (!same) continue;
          if (owner !== 0) transfers++;
          for (const [i, [handle]] of attached.entries()) {
            const target = row.colliders[i]!;
            expect(target.valid && target.owner === owner).toBe(true);
            const pose = getColliderPose(w, handle);
            target.world.forEach((x, j) => expect(pose.position[j]).toBeCloseTo(x, 5));
            target.local.forEach((x, j) =>
              expect(pose.position[j]! - center[j]!).toBeCloseTo(x, 5)
            );
            count++;
          }
        }
      }
      expect([proxies, count, transfers]).toEqual([108, 384, 10]);
    },
    30000
  );

it('carries a newly equipped fragment through another tear and a cross-backend restart', () => {
  const s = createScenario(
    scenario(rows.find((row) => row.dims === 2 && row.n === 12 && row.input[0] === 6)!)
  );
  const { clusterPieces } = stepScenarioSoftBodies(s, 1 / 120, { splitClusters: true });
  const part = clusterPieces.find((x) => x.id !== 'all')!;
  const h = getSoftClusterProxy(s.softClusters.get(part.id)!)!;
  const col = addCollider(s.world, h, {
    shape: { type: 'circle', radius: 0.09 },
    density: 1,
    sensor: true,
    offset: [0.3, 0.2],
  });
  const before = getColliderPose(s.world, col);
  setPendingSoftTears(s.softBodies.get(part.owner)!, { edges: [1], minPiece: 1 });
  const t = restoreScenario(snapshotScenario(s));
  for (const scene of [s, t]) {
    const r = stepScenarioSoftBodies(scene, 1 / 120, {
      advance: scene === s ? stepSoftBodies : wasm,
      splitClusters: true,
    });
    expect(r.divisions.length).toBe(1);
    expect(getSoftClusterProxy(scene.softClusters.get(part.id)!)).toBe(h);
    expect(getColliderPose(scene.world, col).position[0]).toBeCloseTo(before.position[0]!, 7);
  }
  const a = snapshotScenario(s);
  expect(snapshotScenario(t)).toEqual(a);
  expect(snapshotScenario(restoreScenario(a))).toEqual(a);
});

it('keeps a lattice together for an ordinary joint and restores joints added after an earlier split', () => {
  const tie = (scene: ReturnType<typeof createScenario>) => {
    const anchor = addBody(scene.world, { type: 'dynamic', mass: 1, position: [3, 0] });
    addJoint(scene.world, {
      type: 'revolute',
      bodyA: scene.bodies.get('handle')!,
      bodyB: anchor,
      anchorA: [0, 0],
    });
  };
  const scene = createScenario(scenario(rows[0]!));
  tie(scene);
  const r = stepScenarioSoftBodies(scene, 1 / 120, { splitClusters: true });
  expect(r.retained).toEqual(['line']);
  expect(r.divisions).toHaveLength(0);
  expect(getSoftClusterProxy(scene.softClusters.get('all')!)).toBe(scene.bodies.get('handle'));
  const other = createScenario(scenario(rows[0]!));
  stepScenarioSoftBodies(other, 1 / 120, { splitClusters: true });
  tie(other);
  const saved = snapshotScenario(other);
  expect(snapshotScenario(restoreScenario(saved))).toEqual(saved);
});
