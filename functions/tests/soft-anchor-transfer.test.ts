import { decodeEnvelope, encodeEnvelope } from '../src/world/snapshot';
import { quaternionRotate } from '@danielsimonjr/mathts-functions';
import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  setPosition,
  softClusterFrame,
  setPendingSoftTears,
  removeSoftClusterJoint,
  createScenario,
  createWasmSoftStepper,
  isSoftClusterJointLive,
  restoreScenario,
  snapshotScenario,
  stepScenarioSoftBodies,
  stepSoftBodies,
  type Scenario,
} from '../src/index';

const inputs = JSON.parse(
  readFileSync(new URL('./fixtures/rapier-cluster-joints.json', import.meta.url), 'utf8')
) as {
  n: number;
  mass: number;
  reverse: boolean;
  input: number[];
  groups: number[][];
  joints: { anchor: number[]; owner: number; change: boolean; local: number[] }[];
}[];
const wasm = createWasmSoftStepper();
function specimen({ n, mass, input, reverse, joints }: (typeof inputs)[number]): Scenario {
  const particles = Array.from({ length: n }, (_, i) => i);
  return {
    version: 1,
    world: { dims: 2, gravity: [0, 0] },
    assets: [{ id: 'support', body: { type: 'static' }, colliders: [] }],
    instances: [{ id: 'pin', asset: 'support', position: [0, 3] }],
    softBodies: [
      {
        id: 'line',
        mesh: { type: 'rope', start: [0, 0], end: [n - 1, 0], particles: n },
        masses: particles.map((i) => (mass ? (i + 2) / 4 : 1)),
        particleRadius: 0,
        material: { edgeHertz: 5, bendHertz: 5, dampingRatio: 0.25 },
        pendingTears: { edges: input, minPiece: 1 },
      },
      {
        id: 'base',
        mesh: { type: 'rope', start: [-1, 3], end: [1, 3], particles: 2 },
        pinned: [0, 1],
        particleRadius: 0,
      },
    ],
    softClusters: [
      { id: 'beam', body: 'line', particles },
      { id: 'fixture', body: 'base', particles: [0, 1] },
    ],
    softClusterJoints: joints.map(({ anchor }, i) => ({
      id: 'load' + i,
      type: 'rope',
      maxLength: 100,
      ...(reverse
        ? { cluster: 'fixture', targetCluster: 'beam', anchorB: anchor }
        : { cluster: 'beam', body: 'pin', anchorA: anchor }),
    })),
  };
}
for (const [name, advance] of [
  ['TS', stepSoftBodies],
  ['WASM', wasm],
] as const)
  it(
    'follows Rapier rest-distance endpoint transfers and rebases both anchor directions on ' + name,
    () => {
      let total = 0,
        moved = 0,
        peak = 0;
      for (const data of inputs) {
        const scene = createScenario(specimen(data));
        const old = [...scene.softClusterJoints.values()];
        const result = stepScenarioSoftBodies(scene, 1 / 120, {
          advance,
          splitClusters: true,
          iterations: 4,
        });
        expect(result.retained).toEqual([]);
        const pieces = result.divisions[0]!.pieces;
        expect(pieces.length).toBe(data.groups.length);
        for (const [i, row] of data.joints.entries()) {
          const joint = scene.softClusterJoints.get('load' + i)!;
          expect(isSoftClusterJointLive(old[i]!)).toBe(false);
          expect(isSoftClusterJointLive(joint)).toBe(true);
          const cluster = data.reverse ? joint.target : joint.cluster;
          if (typeof cluster === 'number') throw new Error('wrong endpoint');
          const owner = pieces.findIndex((p) => p.body === cluster.body);
          expect(owner).toBe(row.owner);
          const changed = scene.softClusters.get('beam') !== cluster;
          expect(changed).toBe(row.change);
          if (changed) moved++;
          const anchor = Array.from(
            (data.reverse ? joint.options.anchorB : joint.options.anchorA)!
          );
          peak = Math.max(peak, Math.hypot(...anchor.map((v, k) => v - row.local[k]!)));
          total++;
        }
      }
      expect(total).toBe(432);
      expect(moved).toBe(184);
      expect(peak).toBeLessThan(8e-7);
    }
  );
it('restarts an attached piece after the original joint has been retired', () => {
  const scene = createScenario(specimen(inputs[0]!));
  stepScenarioSoftBodies(scene, 1 / 120, { splitClusters: true });
  const copy = restoreScenario(snapshotScenario(scene));
  expect(copy.softClusterJoints.get('load0')!.cluster).toBe(copy.softClusters.get('beam#1')!);
  stepScenarioSoftBodies(scene, 1 / 120);
  stepScenarioSoftBodies(copy, 1 / 120, { advance: wasm });
  expect(snapshotScenario(copy)).toEqual(snapshotScenario(scene));
});

it('preserves a rotated world offset, then restores the recorded local offset after the piece moves', () => {
  const scene = createScenario(specimen(inputs[0]!));
  const line = scene.softBodies.get('line')!;
  for (const [i, h] of line.particles.entries()) setPosition(scene.world, h, [3, 5 + i]);
  stepScenarioSoftBodies(scene, 1 / 120, { splitClusters: true });
  const joint = scene.softClusterJoints.get('load1')!;
  const { position, rotation } = softClusterFrame(joint.cluster);
  const angle = rotation![0]!,
    x = joint.options.anchorA![0]!,
    y = joint.options.anchorA![1]!;
  expect(position[0]! + Math.cos(angle) * x - Math.sin(angle) * y).toBeCloseTo(3 - 0.375, 10);
  expect(position[1]! + Math.sin(angle) * x + Math.cos(angle) * y).toBeCloseTo(5, 10);
  for (const [i, h] of joint.cluster.body.particles.entries())
    setPosition(scene.world, h, [i - 20, 20]);
  const clone = restoreScenario(snapshotScenario(scene));
  expect(clone.softClusterJoints.get('load1')!.options.anchorA).toEqual(joint.options.anchorA);
  expect(snapshotScenario(clone)).toEqual(snapshotScenario(scene));
});

it('selects the containing tetrahedron and keeps its original 3D world anchor', () => {
  const positions = [
    [0, 0, 0],
    [1, 0, 0],
    [0, 1, 0],
    [0, 0, 1],
    [0, 0, -1],
  ];
  const scene = createScenario({
    version: 1,
    world: { dims: 3, gravity: [0, 0, 0] },
    assets: [{ id: 'base', body: { type: 'static' }, colliders: [] }],
    instances: [{ id: 'pin', asset: 'base', position: [0, 0, 4] }],
    softBodies: [
      {
        id: 'part',
        material: { edgeHertz: 0, volumeHertz: 0, bendHertz: 0 },
        particleRadius: 0,
        masses: positions.map(() => 1),
        mesh: {
          type: 'mesh',
          positions,
          cells: [
            [0, 1, 2, 3],
            [0, 2, 1, 4],
          ],
        },
        pendingTears: { cells: [0], minPiece: 1 },
      },
    ],
    softClusters: [{ id: 'both', body: 'part', particles: [0, 1, 2, 3, 4] }],
    softClusterJoints: [-1, 1].map((sign) => ({
      id: 'link' + sign,
      cluster: 'both',
      body: 'pin',
      type: 'rope',
      maxLength: 12,
      anchorA: [0, 0, sign * 0.05],
    })),
  });
  for (const [i, h] of scene.softBodies.get('part')!.particles.entries()) {
    const [x, y, z] = positions[i]!;
    setPosition(scene.world, h, [7 + 1.25 * z!, y!, 3 - x!]);
  }
  const report = stepScenarioSoftBodies(scene, 1 / 120, { advance: wasm, splitClusters: true });
  expect(report.divisions[0]!.pieces).toHaveLength(2);
  for (const sign of [-1, 1]) {
    const joint = scene.softClusterJoints.get('link' + sign)!;
    const frame = softClusterFrame(joint.cluster);
    const offset = quaternionRotate(frame.rotation!, Array.from(joint.options.anchorA!));
    expect(joint.cluster.origin[2]! * sign).toBeGreaterThan(0);
    expect(frame.position[0]! + offset[0]!).toBeCloseTo(7 + sign * 0.05, 9);
    expect(frame.position[1]! + offset[1]!).toBeCloseTo(0.2, 9);
    expect(frame.position[2]! + offset[2]!).toBeCloseTo(2.8, 9);
  }
  expect(snapshotScenario(restoreScenario(snapshotScenario(scene)))).toEqual(
    snapshotScenario(scene)
  );
});

it('tracks a transferred target through another tear and rejects corrupted transfer history', () => {
  const scene = createScenario(specimen(inputs[1]!));
  stepScenarioSoftBodies(scene, 1 / 120, { splitClusters: true });
  setPendingSoftTears(scene.softBodies.get('line')!, { edges: [2], minPiece: 1 });
  stepScenarioSoftBodies(scene, 1 / 120, { splitClusters: true, advance: wasm });
  expect(scene.softBodies.size).toBe(4);
  const snapshot = snapshotScenario(scene);
  expect(snapshotScenario(restoreScenario(snapshot))).toEqual(snapshot);
  for (const op of ['id', 'anchor', 'source', 'missing', 'duplicate']) {
    const state = decodeEnvelope(snapshot) as {
      separations: { transfers: { id: string; b: { id: string; anchor: number[] } }[] }[];
    };
    const log = state.separations[0]!.transfers;
    if (op === 'id') log[0]!.b.id = 'beam';
    if (op === 'anchor') log[0]!.b.anchor = [0];
    if (op === 'source') log[0]!.id = 'load8';
    if (op === 'missing') log.pop();
    if (op === 'duplicate') log.push(log[0]!);
    expect(() => restoreScenario(encodeEnvelope(state))).toThrow();
  }
});

it('keeps shared ownership for a fixed joint and skips removed joints during stepping', () => {
  const original = specimen(inputs[0]!);
  const scene = createScenario({
    ...original,
    softClusterJoints: [
      { id: 'weld', cluster: 'beam', body: 'pin', type: 'fixed', anchorB: [3, -3] },
    ],
  });
  const result = stepScenarioSoftBodies(scene, 1 / 120, { splitClusters: true });
  expect(result.retained).toEqual(['line']);
  expect(result.divisions).toHaveLength(0);
  removeSoftClusterJoint(scene.softClusterJoints.get('weld')!);
  expect(() => stepScenarioSoftBodies(scene, 1 / 120)).not.toThrow();
});
const solids = JSON.parse(
  readFileSync(new URL('./fixtures/rapier-cluster-solid-joints.json', import.meta.url), 'utf8')
) as {
  seed: number;
  stretch: number;
  reverse: boolean;
  joints: {
    anchor: number[];
    owner: number;
    center: number[];
    rotation: number[];
    change: boolean;
    local: number[];
  }[];
}[];
for (const mode of ['fit', 'cell'] as const)
  for (const [name, advance] of [
    ['TS', stepSoftBodies],
    ['Wasm', wasm],
  ] as const)
    it(
      'checks Rapier spatial endpoint assignment and world anchors across strained solids on ' +
        name +
        ' using ' +
        mode,
      () => {
        let count = 0,
          moved = 0,
          worldError = 0,
          localError = 0;
        for (const { seed, stretch, reverse, joints } of solids) {
          const positions = [
            [0, 0, 0],
            [1, 0, 0],
            [0, 1, 0],
            [0, 0, 1],
            [0, 0, -1],
          ];
          const scene = createScenario({
            version: 1,
            world: { dims: 3, gravity: [0, 0, 0] },
            assets: [{ id: 'base', body: { type: 'static' }, colliders: [] }],
            instances: [{ id: 'pin', asset: 'base', position: [0, 0, 4] }],
            softBodies: [
              {
                id: 'part',
                particleRadius: 0,
                particleMass: 1,
                mesh: {
                  type: 'mesh',
                  positions,
                  cells: [
                    [0, 1, 2, 3],
                    [0, 2, 1, 4],
                  ],
                },
                elasticity: { youngModulus: 1200, poissonRatio: 0.25 },
                material: { edgeHertz: 0, volumeHertz: 0, bendHertz: 0 },
              },
              {
                id: 'pad',
                particleRadius: 0,
                pinned: [0, 1, 2, 3],
                mesh: {
                  type: 'mesh',
                  positions: [
                    [-1, -1, 4],
                    [1, 0, 4],
                    [0, 1, 3],
                    [0, 0, 5],
                  ],
                  cells: [[0, 1, 2, 3]],
                },
              },
            ],
            softClusters: [
              { id: 'part', body: 'part', particles: [0, 1, 2, 3, 4], frame: mode },
              { id: 'fixture', body: 'pad', particles: [0, 1, 2, 3] },
            ],
            softClusterJoints: joints.map(({ anchor }, i) => ({
              id: 'j' + i,
              type: 'rope',
              maxLength: 100,
              ...(reverse
                ? { cluster: 'fixture', targetCluster: 'part', anchorB: anchor }
                : { cluster: 'part', body: 'pin', anchorA: anchor }),
            })),
          });
          const body = scene.softBodies.get('part')!;
          for (const [i, h] of body.particles.entries()) {
            const [x, y, z] = positions[i]!;
            setPosition(scene.world, h, [x!, y!, z! * stretch]);
          }
          stepScenarioSoftBodies(scene, 0.0001, { advance, iterations: 1 });
          setPendingSoftTears(body, { cells: [seed], minPiece: 1 });
          const report = stepScenarioSoftBodies(scene, 0.0001, {
            advance,
            iterations: 1,
            splitClusters: true,
          });
          const pieces = report.divisions[0]!.pieces;
          expect(pieces).toHaveLength(2);
          for (const [i, expected] of joints.entries()) {
            const joint = scene.softClusterJoints.get('j' + i)!;
            const cluster = reverse ? joint.target : joint.cluster;
            if (typeof cluster === 'number') throw new Error('wrong endpoint');
            const owner = pieces.findIndex((p) => p.body === cluster.body);
            const changed = cluster !== scene.softClusters.get('part');
            expect(owner).toBe(expected.owner);
            expect(changed).toBe(expected.change);
            if (changed) moved++;
            const frame = softClusterFrame(cluster);
            const offset = Array.from((reverse ? joint.options.anchorB : joint.options.anchorA)!);
            const actual = quaternionRotate(frame.rotation!, offset);
            const native = quaternionRotate(expected.rotation, expected.local);
            localError = Math.max(
              localError,
              Math.hypot(...offset.map((v, k) => v - expected.local[k]!))
            );
            worldError = Math.max(
              worldError,
              Math.hypot(
                ...actual.map((v, k) => v + frame.position[k]! - native[k]! - expected.center[k]!)
              )
            );
            count++;
          }
        }
        // Rapier retains the original proxy rotation under this stretch. The
        // best-fitting frame of a single tetrahedron rotates relative to that proxy.
        expect(localError).toBeLessThan(mode === 'cell' ? 1.6e-6 : 0.135);
        expect(count).toBe(108);
        expect(moved).toBe(48);
        expect(worldError).toBeLessThan(4e-8);
      }
    );
