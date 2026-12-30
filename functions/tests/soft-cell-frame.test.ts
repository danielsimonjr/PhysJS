import { expect, it } from 'bun:test';
import { quaternionRotate } from '@danielsimonjr/mathts-functions';
import {
  addSoftBody,
  addSoftCluster,
  createWorld,
  setPosition,
  setLinearVelocity,
  softClusterFrame,
  createScenario,
  serializeScenario,
  loadScenario,
  snapshotScenario,
  restoreScenario,
} from '../src/index';
import { clusterFrame } from '../src/continuum/soft-cluster-frame';
import { dot, cross, sub, add, scale } from '../src/collision/vector';

for (const dims of [2, 3] as const)
  it(
    'differentiates the polar rotation and preserves virtual power for an off-centre ' +
      dims +
      'D cell',
    () => {
      const zero = [0, 0, 0];
      const cut = (v: number[]) => v.slice(0, dims);
      const world = createWorld({ dims, gravity: cut(zero) });
      const rest = [
        [0, 0, 0],
        [1.8, 0.1, 0],
        [0.1, 1.2, 0],
        [0.2, 0, 0.85],
      ].slice(0, dims + 1);
      const ids = rest.map((_, i) => i);
      const body = addSoftBody(world, {
        positions: rest.map(cut),
        cells: [ids],
        masses: ids.map((i) => 1 + i * 0.8),
      });
      const current = rest.map(([x, y, z]) => [
        3 + 1.4 * x! + 0.45 * y!,
        -2 + y! + 0.27 * z!,
        0.8 * z!,
      ]);
      const velocities = ids.map((i) => [
        i - 0.11 * i * i,
        1.2 - i / 3,
        dims === 2 ? 0 : (i * i) / 7,
      ]);
      const frame = addSoftCluster(body, [...ids].reverse(), 'cell');
      function sample(dt: number) {
        for (const [i, h] of body.particles.entries()) {
          setPosition(world, h, cut(add(current[i]!, scale(velocities[i]!, dt))));
          setLinearVelocity(world, h, cut(velocities[i]!));
        }
        return clusterFrame(frame);
      }
      const axis = [0.9, -0.3, 0.45];
      const h = 1e-6;
      const p = quaternionRotate(sample(h).rotation!, axis),
        m = quaternionRotate(sample(-h).rotation!, axis);
      const fitted = sample(0);
      const state = softClusterFrame(frame);
      const spin = state.angularVelocity!;
      const omega = dims === 2 ? [0, 0, spin[0]!] : spin;
      const analytical = cross(omega, quaternionRotate(fitted.rotation!, axis));
      expect(Math.hypot(...sub(analytical, scale(sub(p, m), 0.5 / h)))).toBeLessThan(1e-7);
      const force = [3, -2, dims === 2 ? 0 : 0.8],
        torque = dims === 2 ? [0, 0, -0.7] : [0.3, 1.7, -0.7];
      const distributed = fitted.distribute(force, torque);
      const power = distributed.reduce(
        (sum, f, i) => sum + dot(f, velocities[frame.particles[i]!]!),
        0
      );
      expect(power).toBeCloseTo(dot(cut(force), state.velocity) + dot(omega, torque), 10);
      expect(Math.hypot(...sub(distributed.reduce(add), force))).toBeLessThan(1e-10);
      const moment = distributed
        .map((f, i) => cross(sub(fitted.members[i]!.x, fitted.position), f))
        .reduce(add);
      expect(Math.hypot(...sub(moment, torque))).toBeLessThan(1e-10);
      expect(() => addSoftCluster(body, ids, 'bad' as 'cell')).toThrow();
    }
  );
it('preserves the cell frame in JSON, YAML and binary restarts and falls back on a non-cell selection', () => {
  const scenario = createScenario({
    version: 1,
    assets: [],
    instances: [],
    world: { dims: 2, gravity: [0, 0] },
    softBodies: [
      {
        id: 'b',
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
      },
    ],
    softClusters: [
      { id: 'cell', body: 'b', particles: [0, 1, 2], frame: 'cell' },
      { id: 'other', body: 'b', particles: [0, 1, 3], frame: 'cell' },
      { id: 'fit', body: 'b', particles: [0, 1, 3] },
    ],
  }).scenario;
  for (const format of ['json', 'yaml'] as const) {
    const scene = loadScenario(serializeScenario(scenario, format), format);
    setPosition(scene.world, scene.softBodies.get('b')!.particles[1]!, [2, 0]);
    const saved = snapshotScenario(scene);
    const restored = restoreScenario(saved);
    expect(snapshotScenario(restored)).toEqual(saved);
    const c = restored.softClusters;
    expect(c.get('cell')!.frame).toBe('cell');
    expect(softClusterFrame(c.get('cell')!).rotation![0]).toBeCloseTo(0, 10);
    expect(softClusterFrame(c.get('other')!)).toEqual(softClusterFrame(c.get('fit')!));
  }
});
