import { it, expect } from 'bun:test';
import cases from './fixtures/rapier-cluster-proxy.json';
import {
  createWorld,
  createScenario,
  setBodyEnabled,
  addBody,
  addCollider,
  addSoftBody,
  removeSoftBody,
  separateSoftPieces,
  addSoftCluster,
  addSoftClusterProxy,
  stepSoftBodies,
  createWasmSoftStepper,
  setLinearVelocity,
  getLinearVelocity,
  getPosition,
  getColliderPose,
  type ShapeDescriptor,
  getSoftClusterProxy,
  removeSoftClusterProxy,
  removeSoftCluster,
  softClusterMotion,
  applySoftClusterImpulse,
  hasBody,
  syncSoftClusterProxy,
  raycast,
  addJoint,
  serializeScenario,
  loadScenario,
  restoreScenario,
  snapshotScenario,
  stepScenarioSoftBodies,
  type Scenario,
} from '../src/index';
for (const [backend, advance] of [
  ['TS', stepSoftBodies],
  ['WASM', createWasmSoftStepper()],
] as const)
  it(
    'measures proxy collisions against Rapier on ' + backend,
    () => {
      const max = [0, 0, 0, 0];
      for (const {
        dim,
        offset,
        sign,
        mass,
        scale,
        immobile,
        velocity,
        center,
        point,
        particles,
      } of cases) {
        const dims = dim === 2 ? 2 : 3;
        const v = (x = 0, y = 0, z = 0) => [x, y, z].slice(0, dims);
        const points = Array.from({ length: dims * 2 }, (_, i) =>
          Array.from({ length: dims }, (_, j) => (j === Math.floor(i / 2) ? (i % 2 ? -1 : 1) : 0))
        );
        const world = createWorld({ dims, gravity: v() });
        const s = addSoftBody(world, { positions: [...points, v(7, 2, 3)], particleMass: scale });
        const c = addSoftCluster(
          s,
          points.map((_, i) => i)
        );
        const proxy = addSoftClusterProxy(c);
        const shape: ShapeDescriptor =
          dims === 2 ? { type: 'circle', radius: 0.5 } : { type: 'sphere', radius: 0.5 };
        const material = { density: 1, contributesMass: false, friction: 0, restitution: 0 };
        const col = addCollider(world, proxy, {
          shape,
          ...material,
          offset: v(0, offset, offset * 0.6),
        });
        const ext = addBody(world, {
          type: immobile ? 'static' : 'dynamic',
          mass,
          position: v(sign, offset, offset * 0.6),
        });
        addCollider(world, ext, { shape, ...material });
        if (!immobile) setLinearVelocity(world, ext, v(-sign));
        else for (const i of points.keys()) setLinearVelocity(world, s.particles[i]!, v(sign));
        advance(world, [s], 1 / 120, { iterations: 4 });
        const got = [
          getLinearVelocity(world, ext),
          getPosition(world, proxy),
          getColliderPose(world, col).position,
          s.particles.flatMap((h) => getLinearVelocity(world, h)),
        ];
        for (const [j, target] of [velocity, center, point, particles].entries()) {
          for (const [i, x] of target.entries())
            max[j] = Math.max(max[j]!, Math.abs(x - got[j]![i]!));
        }
      }
      expect(cases).toHaveLength(96);
      expect(max[0]).toBeLessThan(5e-8);
      expect(max[1]).toBeLessThan(0.000114);
      expect(max[2]).toBeLessThan(0.000116);
      expect(max[3]).toBeLessThan(0.000038);
    },
    30000
  );

it('sends ordinary joint impulses through the proxy once and retires its attachments', () => {
  const w = createWorld({ dims: 2, gravity: [0, 0] });
  const s = addSoftBody(w, {
    positions: [
      [-1, 0],
      [1, 0],
      [0, -1],
      [0, 1],
    ],
  });
  const c = addSoftCluster(s, [0, 1, 2, 3]);
  const h = addSoftClusterProxy(c);
  expect(getSoftClusterProxy(c)).toBe(h);
  expect(() => addSoftClusterProxy(c)).toThrow();
  addCollider(w, h, { shape: { type: 'circle', radius: 0.3 }, density: 1 });
  const b = addBody(w, { type: 'dynamic', mass: 2, position: [0, 0], linearVelocity: [3, 0] });
  addJoint(w, { type: 'revolute', bodyA: h, bodyB: b, anchorA: [0, 0] });
  for (let i = 0; i < 8; i++) {
    stepSoftBodies(w, [s], 0.01);
    expect(getLinearVelocity(w, b)[0]).toBeCloseTo(1, 8);
    expect(softClusterMotion(c)?.velocity[0]).toBeCloseTo(1, 8);
  }
  expect(raycast(w, [-2, 0], [1, 0])?.body).toBe(h);
  applySoftClusterImpulse(c, [4, 0]);
  syncSoftClusterProxy(c);
  expect(getLinearVelocity(w, h)[0]).toBeCloseTo(2, 8);
  expect(removeSoftCluster(c)).toBe(true);
  expect(hasBody(w, h)).toBe(false);
  expect(removeSoftClusterProxy(c)).toBe(false);
  expect(() => syncSoftClusterProxy(c)).toThrow();
});

it('keeps a moving collider on a named cluster through JSON and YAML and cross-backend restart', () => {
  const doc: Scenario = {
    version: 1,
    world: { dims: 2, gravity: [0, -1] },
    assets: [
      {
        id: 'proxy',
        body: { type: 'kinematic-velocity' },
        colliders: [{ density: 1, shape: { type: 'circle', radius: 0.5 } }],
      },
      {
        id: 'ball',
        body: { type: 'dynamic', mass: 1 },
        colliders: [{ shape: { type: 'circle', radius: 0.5 }, density: 1, contributesMass: false }],
      },
    ],
    instances: [
      { id: 'handle', asset: 'proxy' },
      { id: 'ball', asset: 'ball', position: [1, 0], linearVelocity: [-1, 0] },
    ],
    softBodies: [
      {
        id: 's',
        mesh: {
          type: 'mesh',
          positions: [
            [-1, 0],
            [1, 0],
            [0, -1],
            [0, 1],
          ],
        },
        particleRadius: 0,
      },
    ],
    softClusters: [{ id: 'group', body: 's', particles: [0, 1, 2, 3], proxy: 'handle' }],
  };
  for (const proxy of ['missing', 'ball']) {
    expect(() =>
      createScenario({ ...doc, softClusters: [{ ...doc.softClusters![0]!, proxy }] })
    ).toThrow();
  }
  const group = doc.softClusters![0]!;
  expect(() =>
    createScenario({ ...doc, softClusters: [group, { ...group, id: 'other' }] })
  ).toThrow('duplicate soft cluster proxy');
  const wasm = createWasmSoftStepper();
  for (const format of ['json', 'yaml'] as const) {
    const a = loadScenario(serializeScenario(doc, format), format);
    expect(getSoftClusterProxy(a.softClusters.get('group')!)).toBe(a.bodies.get('handle'));
    stepScenarioSoftBodies(a, 0.01);
    const b = restoreScenario(snapshotScenario(a));
    for (let i = 0; i < 4; i++) {
      stepScenarioSoftBodies(a, 0.01);
      stepScenarioSoftBodies(b, 0.01, { advance: wasm });
      expect(snapshotScenario(b)).toEqual(snapshotScenario(a));
    }
    const group = a.softClusters.get('group')!;
    const v = softClusterMotion(group)!.velocity;
    expect(v[0]).toBeCloseTo(-0.2, 7);
    expect(v[1]).toBeCloseTo(-0.05, 7);
    expect(removeSoftClusterProxy(group)).toBe(true);
    expect(hasBody(a.world, a.bodies.get('handle')!)).toBe(true);
    expect(() => snapshotScenario(a)).toThrow();
  }
});
it('guards manual renumbering and removes owned proxy bodies when a lattice is deleted', () => {
  const world = createWorld({ dims: 2, gravity: [0, 0] });
  const s = addSoftBody(world, {
    positions: [
      [-1, 0],
      [1, 0],
      [0, 2],
    ],
  });
  const first = addSoftCluster(s, [0, 1]);
  const second = addSoftCluster(s, [1, 2]);
  const a = addSoftClusterProxy(first),
    b = addSoftClusterProxy(second);
  setBodyEnabled(world, a, false);
  expect(() => stepSoftBodies(world, [s], 0.01)).toThrow('invalid soft cluster proxy');
  setBodyEnabled(world, a, true);
  expect(() => separateSoftPieces(s)).toThrow('remove cluster proxies');
  removeSoftBody(s);
  expect(getSoftClusterProxy(first)).toBeUndefined();
  expect(hasBody(world, a) || hasBody(world, b)).toBe(false);
});
