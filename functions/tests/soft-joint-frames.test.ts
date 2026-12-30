import { encodeEnvelope, decodeEnvelope } from '../src/world/snapshot';
import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { quaternionMultiply, quaternionRotate } from '@danielsimonjr/mathts-functions';
import {
  createScenario,
  createWasmSoftStepper,
  stepSoftBodies,
  stepScenarioSoftBodies,
  snapshotScenario,
  restoreScenario,
  softClusterFrame,
  setPosition,
  setRotation,
  setPendingSoftTears,
  restoreSoftClusterJointState,
  getSoftClusterJointControl,
  setSoftClusterJointMotor,
  setSoftClusterJointLimits,
  getSoftClusterJointState,
  type ScenarioSoftClusterJoint,
} from '../src/index';

interface Input {
  kind: 'fixed' | 'hinge' | 'prismatic';
  seed: number;
  stretch: number;
  drift: number;
  reverse: boolean;
  joints: {
    anchor: number[];
    before: number[];
    after: number[];
    owner: number;
    change: boolean;
    rotation: number[];
    local: number[];
    limits?: number[];
  }[];
}
const samples = JSON.parse(
  readFileSync(new URL('./fixtures/rapier-joint-frames.json', import.meta.url), 'utf8')
) as Input[];
const wasm = createWasmSoftStepper();
const motor = { speed: 0, damping: 2, maxEffort: 3 };
const distance = (a: number[], b: number[]) => Math.hypot(...a.map((v, i) => v - b[i]!));
const unitX = [1, 0, 0];

function specimen(
  { kind, drift, stretch, joints, reverse, seed }: Input,
  advance: typeof stepSoftBodies
) {
  const positions = [
    [0, 0, 0],
    [1, 0, 0],
    [0, 1, 0],
    [0, 0, 1],
    [0, 0, -1],
  ];
  const spec = joints.map(({ anchor, before }, i): ScenarioSoftClusterJoint => {
    const base = {
      id: 'j' + i,
      correction: 0,
      warmStart: true,
      anchorA: anchor,
      anchorB: anchor,
      ...(reverse ? { cluster: 'pad', targetCluster: 'part' } : { cluster: 'part', body: 'pin' }),
    };
    if (kind === 'fixed') return { ...base, type: kind, frameA: before, frameB: before };
    const axis = [0.6, 0, 0.8];
    return kind === 'hinge'
      ? { ...base, type: kind, axis, continuousAngle: true }
      : { ...base, type: kind, axis };
  });
  const scene = createScenario({
    version: 1,
    world: { dims: 3, gravity: [0, 0, 0] },
    assets: [{ id: 'base', body: { type: 'static' }, colliders: [] }],
    instances: [{ id: 'pin', asset: 'base', position: [0.2, 0.2, 0] }],
    softBodies: [
      {
        id: 'part',
        particleMass: 1,
        particleRadius: 0,
        mesh: {
          type: 'mesh',
          positions,
          cells: [
            [0, 1, 2, 3],
            [0, 2, 1, 4],
          ],
        },
        elasticity: { youngModulus: 1200, poissonRatio: 0.25 },
        material: { edgeHertz: 0, bendHertz: 0, volumeHertz: 0 },
      },
      {
        id: 'pad',
        particleRadius: 0,
        pinned: [0, 1, 2, 3],
        mesh: {
          type: 'mesh',
          positions: [
            [-1, -1, -1],
            [1, 0, 0],
            [0, 1, 0],
            [0, 0, 1],
          ],
          cells: [[0, 1, 2, 3]],
        },
      },
    ],
    softClusters: [
      { id: 'part', body: 'part', particles: [0, 1, 2, 3, 4], frame: 'cell' },
      { id: 'pad', body: 'pad', particles: [0, 1, 2, 3] },
    ],
    softClusterJoints: spec,
  });
  const body = scene.softBodies.get('part')!;
  for (const [i, h] of body.particles.entries()) {
    const [x, y, z] = positions[i]!;
    setPosition(scene.world, h, [x! + drift * Math.abs(z!), y!, z! * stretch]);
  }
  advance(scene.world, [body], 0.0001, { iterations: 1 });
  setPendingSoftTears(body, { cells: [seed], minPiece: 1 });
  const { position, rotation } = softClusterFrame(scene.softClusters.get('part')!);
  const pin = scene.bodies.get('pin')!;
  setPosition(scene.world, pin, position);
  setRotation(scene.world, pin, rotation!);
  const pad = scene.softBodies.get('pad')!;
  for (const [i, h] of pad.particles.entries()) {
    setPosition(
      scene.world,
      h,
      quaternionRotate(rotation!, pad.rest[i]!).map((x, j) => x + position[j]!)
    );
  }
  for (const joint of scene.softClusterJoints.values()) {
    if (kind === 'fixed') continue;
    setSoftClusterJointMotor(joint, motor);
    setSoftClusterJointLimits(joint, [-0.3, 0.6]);
  }
  return scene;
}

for (const advance of [stepSoftBodies, wasm])
  it(
    'preserves Rapier joint frames and stops across 3D fractures on ' +
      (advance === wasm ? 'WASM' : 'TS'),
    () => {
      let count = 0,
        moved = 0,
        position = 0,
        basis = 0,
        angular = 0;
      for (const input of samples) {
        const { kind, joints, reverse } = input;
        const scene = specimen(input, advance);
        const report = stepScenarioSoftBodies(scene, 0.0001, {
          advance,
          iterations: 1,
          splitClusters: 'joint-frames',
        });
        const pieces = report.divisions[0]!.pieces;
        for (const [i, expected] of joints.entries()) {
          const joint = scene.softClusterJoints.get('j' + i)!;
          const target = reverse ? joint.target : joint.cluster;
          if (typeof target === 'number') throw Error('wrong endpoint');
          expect(pieces.findIndex((p) => p.body === target.body)).toBe(expected.owner);
          expect(target !== scene.softClusters.get('part')).toBe(expected.change);
          if (expected.change) moved++;
          const o = joint.options;
          if (o.type !== 'hinge' && o.type !== 'prismatic' && o.type !== 'fixed')
            throw Error('wrong joint');
          const q = Array.from((reverse ? o.frameB : o.frameA)!);
          const frame = softClusterFrame(target);
          const world = quaternionMultiply(frame.rotation!, q);
          const local = Array.from((reverse ? o.anchorB : o.anchorA)!);
          const observed = kind === 'fixed' ? q : quaternionMultiply(q, expected.before);
          const ref = quaternionMultiply(expected.rotation, expected.after);
          const measured = kind === 'fixed' ? world : quaternionMultiply(world, expected.before);
          position = Math.max(position, distance(local, expected.local));
          for (const dir of [unitX, [0, 1, 0], [0, 0, 1]]) {
            basis = Math.max(
              basis,
              distance(quaternionRotate(observed, dir), quaternionRotate(expected.after, dir))
            );
            angular = Math.max(
              angular,
              distance(quaternionRotate(measured, dir), quaternionRotate(ref, dir))
            );
          }
          if (o.type === 'prismatic' && !reverse)
            expect(distance(Array.from(o.axis), quaternionRotate(q, [0.6, 0, 0.8]))).toBeLessThan(
              1e-11
            );
          if (kind !== 'fixed') {
            const ctrl = getSoftClusterJointControl(joint);
            expect(ctrl.motor?.maxEffort).toBe(3);
            expect(ctrl.motor?.damping).toBe(2);
            expect(distance(Array.from(ctrl.limits!), expected.limits!)).toBeLessThan(1e-6);
          }
          expect(getSoftClusterJointState(joint).cache).toBeUndefined();
          count++;
        }
        const saved = snapshotScenario(scene);
        expect(snapshotScenario(restoreScenario(saved))).toEqual(saved);
      }
      expect(position).toBeLessThan(1.71e-5);
      expect(basis).toBeLessThan(0.00034);
      expect(angular).toBeLessThan(0.00034);
      expect(count).toBe(648);
      expect(moved).toBe(288);
    },
    30000
  );
it('preserves edited controls, angular winding and a nonzero planar frame through restart', () => {
  const scene = createScenario({
    version: 1,
    world: { dims: 2, gravity: [0, 0] },
    assets: [{ id: 'fixed', body: { type: 'static' }, colliders: [] }],
    instances: [{ id: 'pin', asset: 'fixed', position: [2, 0] }],
    softBodies: [
      {
        id: 'line',
        mesh: { type: 'rope', start: [0, 0], end: [10, 0], particles: 11 },
        particleRadius: 0,
        pendingTears: { edges: [4], minPiece: 1 },
        material: { edgeHertz: 0, bendHertz: 0 },
      },
    ],
    softClusters: [
      { id: 'beam', body: 'line', particles: Array.from({ length: 11 }, (_, i) => i) },
    ],
    softClusterJoints: [
      {
        id: 'motor',
        type: 'revolute',
        cluster: 'beam',
        body: 'pin',
        correction: 0,
        anchorA: [-3, 0],
        frameA: [0.12],
        frameB: [0.17],
        warmStart: true,
        continuousAngle: true,
        motor: { speed: 1, damping: 2, maxEffort: 1 },
      },
    ],
  });
  const original = scene.softClusterJoints.get('motor')!;
  const body = scene.softBodies.get('line')!;
  for (const [i, h] of body.particles.entries())
    setPosition(scene.world, h, [i, i <= 4 ? 0 : (i - 4) * 0.36]);
  setSoftClusterJointMotor(original);
  setSoftClusterJointLimits(original, [11, 14]);
  restoreSoftClusterJointState(original, { angle: 4 * Math.PI });
  const previous = softClusterFrame(original.cluster).rotation!;
  const start = 4 * Math.PI + 0.05 - previous[0]!;
  const result = stepScenarioSoftBodies(scene, 0.0001, { splitClusters: 'joint-frames' });
  expect(result.divisions).toHaveLength(1);
  const joint = scene.softClusterJoints.get('motor')!;
  expect(joint.cluster === scene.softClusters.get('beam#1')).toBe(true);
  expect(getSoftClusterJointControl(joint).motor).toBeUndefined();
  expect(getSoftClusterJointControl(joint).limits).toEqual([11, 14]);
  expect(getSoftClusterJointState(joint).angle).toBeCloseTo(start, 8);
  expect(getSoftClusterJointState(joint).cache).toBeUndefined();
  const saved = snapshotScenario(scene);
  const twin = restoreScenario(saved);
  for (const current of [scene, twin]) {
    const report = stepScenarioSoftBodies(current, 0.0001, {
      advance: current === scene ? stepSoftBodies : wasm,
    });
    expect(report.clusterJoints![0]!.axis!.position).toBeCloseTo(start, 8);
  }
  expect(snapshotScenario(scene)).toEqual(snapshotScenario(twin));
  for (const invalid of [[], [1, 0, 1, 0], [0, 1, 0, 0], null]) {
    const altered = decodeEnvelope(saved) as {
      separations: { transfers: { a: { basis: unknown } }[] }[];
    };
    altered.separations[0]!.transfers[0]!.a.basis = invalid;
    expect(() => restoreScenario(encodeEnvelope(altered))).toThrow();
  }
});
