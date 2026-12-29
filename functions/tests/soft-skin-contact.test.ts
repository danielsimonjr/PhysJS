import { readFileSync } from 'node:fs';
import { expect, it } from 'bun:test';
import {
  createScenario,
  loadScenario,
  restoreScenario,
  serializeScenario,
  snapshotScenario,
  addBody,
  addCollider,
  addSoftBody,
  applyForce,
  setPosition,
  setLinearVelocity,
  bindSoftSkin,
  checksum,
  createWorld,
  createWasmSoftStepper,
  getLinearVelocity,
  getPosition,
  refineSoftSurface,
  setSoftTarget,
  stepSoftBodies,
  tearSoftEdges,
  updateSoftSkin,
} from '../src/index';

const dt = 1 / 240;
const scalar = createWasmSoftStepper({ simd: 'off' });
const vector = createWasmSoftStepper({ simd: 'required' });

for (const dims of [2, 3] as const) {
  const v = (x: number, y: number, z = 0) => [x, y, z].slice(0, dims);
  const positions =
    dims === 2
      ? [v(-2, -1), v(2, -1), v(0, 2)]
      : [v(-2, -1, -1), v(0, -1, 2), v(2, -1, -1), v(0, 2, 0)];
  const ids = positions.map((_, i) => i);
  const surface =
    dims === 2
      ? [v(-0.5, 0.25), v(0.5, 0.25)]
      : [v(-0.5, 0.25, -0.25), v(0, 0.25, 0.5), v(0.5, 0.25, -0.25)];
  const indices = dims === 2 ? [1, 0] : [0, 1, 2];
  function scene(y = 1, speed = -2, pin = true) {
    const w = createWorld({ dims, gravity: v(0, 0) });
    const s = addSoftBody(w, {
      positions,
      cells: [ids],
      masses: ids.map((i) => i + 1),
      pinned: pin ? ids : [],
      particleRadius: 0,
      material: { edgeHertz: 0, volumeHertz: 0, bendHertz: 0 },
    });
    const skin = bindSoftSkin(s, { vertices: surface.flat(), indices });
    const ball = addBody(w, {
      type: 'dynamic',
      mass: 1,
      position: v(0, y),
      linearVelocity: v(0, speed),
    });
    addCollider(w, ball, {
      shape: dims === 2 ? { type: 'circle', radius: 0.1 } : { type: 'sphere', radius: 0.1 },
      density: 1,
      friction: 0,
      contributesMass: false,
    });
    return { w, s, skin, ball, opts: { surfaceContacts: { skins: [skin], friction: 0 } } };
  }
  it(`tracks the pinned Rapier ${dims}D skin impact independently of the enclosing cell`, () => {
    const native =
      dims === 2
        ? [0.5000004768371582, 0.35000061988830566, 0.3403502106666565, 0.3740556836128235]
        : [0.5000004768371582, 0.35000061988830566, 0.3500000536441803, 0.3500000536441803];
    const run = (advance: typeof stepSoftBodies) => {
      const { w, s, skin, ball, opts } = scene();
      const graphics = updateSoftSkin(skin);
      graphics.positions.fill(123);
      graphics.elementIds.fill(42);
      const y: number[] = [];
      let impulse = 0;
      for (let i = 1; i <= 120; i++) {
        const report = advance(w, [s], dt, opts);
        for (const hit of report.surfaceContacts!) {
          expect([hit.body, hit.skin, hit.face]).toEqual([0, 0, 0]);
          impulse += hit.normalImpulse;
        }
        if ([60, 78, 80, 120].includes(i)) y.push(getPosition(w, ball)[1]!);
      }
      for (const [i, ref] of native.entries())
        expect(Math.abs(y[i]! - ref)).toBeLessThan(i < 2 || dims === 3 ? 1e-6 : 0.025);
      expect(y[3]).toBeCloseTo(0.35, 9);
      expect(impulse).toBeCloseTo(2, 9);
      expect(getLinearVelocity(w, ball)[1]).toBeCloseTo(0, 10);
      return checksum(w);
    };
    expect(run(vector)).toBe(run(stepSoftBodies));
    expect(run(scalar)).toBe(run(stepSoftBodies));
  });
  it(`combines shared ${dims}D host weights before computing the effective mass and transfers momentum`, () => {
    const { w, s, ball, opts } = scene(0.35, -3, false);
    const { surfaceContacts } = stepSoftBodies(w, [s], dt, opts);
    expect(surfaceContacts).toHaveLength(1);
    const hit = surfaceContacts![0]!;
    expect(hit.nodes).toHaveLength(dims + 1);
    for (const b of hit.barycentric!) expect(b).toBeCloseTo(1 / dims, 9);
    // The hit is 5/12 of the height above the centroid of the lower edge or triangle.
    const weights = ids.map((i) => (i === dims ? 5 / 12 : 7 / (12 * dims)));
    const impulse = 3 / (1 + weights.reduce((sum, a, i) => sum + (a * a) / (i + 1), 0));
    expect(hit.normalImpulse).toBeCloseTo(impulse, 9);
    let momentum = getLinearVelocity(w, ball)[1]!;
    for (const [i, h] of s.particles.entries()) {
      const share = getLinearVelocity(w, h)[1]! * (i + 1);
      expect(hit.weights[hit.nodes.indexOf(i)]).toBeCloseTo(weights[i]!, 10);
      expect(share).toBeCloseTo(-impulse * weights[i]!, 9);
      momentum += share;
    }
    expect(momentum).toBeCloseTo(-3, 10);
  });
  it(`detects a moving ${dims}D embedded skin between samples and drops it when the host is cut`, () => {
    const { w, s, ball, opts } = scene(0.75, 0);
    for (const [i, p] of positions.entries()) setSoftTarget(s, i, v(p[0]!, p[1]! + 1, p[2]));
    const hits = stepSoftBodies(w, [s], dt, opts).surfaceContacts!;
    expect(hits).toHaveLength(1);
    expect(hits[0]!.fraction).toBeCloseTo(0.4, 9);
    expect(getPosition(w, ball)[1]).toBeCloseTo(1.35, 9);
    tearSoftEdges(s, [0]);
    expect(stepSoftBodies(w, [s], dt, opts).surfaceContacts).toEqual([]);
  });
  it(`rejects duplicate or unrelated ${dims}D skin ownership before applying loads`, () => {
    const { w, s, skin } = scene();
    const before = checksum(w);
    for (const skins of [[skin, skin], [scene().skin], 42, null])
      expect(() =>
        stepSoftBodies(w, [s], dt, { surfaceContacts: { skins: skins as never } })
      ).toThrow();
    expect(checksum(w)).toBe(before);
  });
}

it('welds refined vertices at a common edge, with the same point impulse as a coarse sheet', () => {
  const w = createWorld({ dims: 3, gravity: [0, 0, 0] });
  const s = addSoftBody(w, {
    positions: [
      [-1, 0, -1],
      [1, 0, -1],
      [1, 0, 1],
      [-1, 0, 1],
    ],
    surface: [
      [0, 1, 2],
      [0, 2, 3],
    ],
    pinned: [0, 1, 2, 3],
    particleRadius: 0,
  });
  const ball = addBody(w, {
    type: 'dynamic',
    mass: 1,
    position: [0, 0.1, 0],
    linearVelocity: [0, -1, 0],
  });
  addCollider(w, ball, {
    shape: { type: 'sphere', radius: 0.1 },
    density: 1,
    contributesMass: false,
  });
  const hits = stepSoftBodies(w, [s], dt, {
    surfaceContacts: { skins: [refineSoftSurface(s, 4)] },
  }).surfaceContacts!;
  expect(hits).toHaveLength(1);
  expect(hits[0]!.normalImpulse).toBeCloseTo(1, 9);
  expect(hits[0]!.weights).toEqual([0.5, 0.5]);
});

const source = readFileSync(new URL('../../examples/skin-impact.yaml', import.meta.url), 'utf8');
it('rebuilds named skins in JSON and YAML before restoring lattice damage', () => {
  const scene = loadScenario(source, 'yaml');
  const a = loadScenario(serializeScenario(scene.scenario));
  expect(a.softSkins.get('exterior')!.elements).toHaveLength(36);
  expect(a.softSkins.get('membrane')!.body).toBe(a.softBodies.get('cage')!);
  const first = restoreScenario(snapshotScenario(a));
  expect(first.softSkins.get('membrane')!.body).not.toBe(a.softSkins.get('membrane')!.body);
  tearSoftEdges(a.softBodies.get('cage')!, [0]);
  const second = restoreScenario(snapshotScenario(a));
  expect(updateSoftSkin(first.softSkins.get('membrane')!).elementIds).toHaveLength(1);
  expect(updateSoftSkin(second.softSkins.get('membrane')!).elementIds).toHaveLength(0);
  const run = (s: typeof scene) => {
    for (let i = 0; i < 120; i++)
      vector(s.world, [...s.softBodies.values()], dt, {
        surfaceContacts: { skins: [s.softSkins.get('membrane')!] },
      });
    return getPosition(s.world, s.bodies.get('ball')!)[1]!;
  };
  expect(run(first)).toBeCloseTo(0.35, 9);
  expect(run(second)).toBeCloseTo(0, 9);
});

it('validates the named owner, binding, IDs and checkpoint identity', () => {
  const scene = loadScenario(source, 'yaml');
  const base = scene.scenario.softSkins![0]!;
  for (const softSkins of [
    [base, base],
    [{ ...base, body: 'ball' }],
    [{ ...base, binding: { mode: 'refine' as const, subdivisions: 0 } }],
    [{ ...base, binding: { mode: 'refine' as const, vertices: [] } }],
  ])
    expect(() => createScenario({ ...scene.scenario, softSkins })).toThrow();
  const other = createScenario(scene.scenario);
  expect(() => snapshotScenario({ ...scene, softSkins: other.softSkins })).toThrow();
});

it('honors the configured material and sensor flags even without particle colliders', () => {
  const { scenario } = loadScenario(source, 'yaml');
  const mask = { membership: 1, filter: 0 };
  for (const collider of [
    { solverGroups: mask },
    { collisionGroups: mask },
    { sensor: true },
    { restitution: 1 },
  ]) {
    const s = createScenario({
      ...scenario,
      softBodies: [{ ...scenario.softBodies![0]!, collider }],
      instances: [{ ...scenario.instances[0]!, position: [0, 0.35, 0] }],
    });
    const report = stepSoftBodies(s.world, [...s.softBodies.values()], dt, {
      surfaceContacts: { skins: [s.softSkins.get('membrane')!] },
    });
    if ('restitution' in collider)
      expect(report.surfaceContacts![0]!.normalImpulse).toBeCloseTo(4, 9);
    else expect(report.surfaceContacts).toHaveLength(0);
  }
});

it('retains Float32 coordinate tolerance through JSON and YAML around a host vertex', () => {
  const s = {
    version: 1,
    world: { dims: 2 },
    assets: [],
    instances: [],
    softBodies: [
      {
        id: 'cage',
        mesh: {
          type: 'mesh',
          positions: [
            [0, 0],
            [0.1, 0],
            [0, 0.2],
          ],
          cells: [[0, 1, 2]],
        },
      },
    ],
    softSkins: [
      {
        id: 'line',
        body: 'cage',
        binding: { vertices: new Float32Array([0, 0, 0.1, 0]), indices: [0, 1] },
      },
    ],
  } as const;
  for (const format of ['json', 'yaml'] as const) {
    const scene = loadScenario(serializeScenario(s, format), format);
    const r = restoreScenario(snapshotScenario(scene));
    expect(r.softSkins.get('line')!.vertices[1]!.particles).toEqual([1]);
  }
  expect(createScenario(s).softSkins.size).toBe(1);
});

it('rejects a swapped collision mesh on the same owner at checkpoint time', () => {
  const scene = loadScenario(source, 'yaml');
  const softSkins = new Map(scene.softSkins);
  softSkins.set('membrane', softSkins.get('exterior')!);
  expect(() => snapshotScenario({ ...scene, softSkins })).toThrow(
    'checkpoint skin bindings changed'
  );
});

it('merges coincident display seams bound to the same particle', () => {
  const w = createWorld({ dims: 2, gravity: [0, 0] });
  const s = addSoftBody(w, {
    positions: [
      [-1, 0],
      [0, 0],
      [1, 0],
    ],
    surface: [
      [0, 1],
      [1, 2],
    ],
    pinned: [0, 1, 2],
    particleRadius: 0,
  });
  const skin = bindSoftSkin(s, { mode: 'direct', particles: [0, 1, 1, 2], indices: [0, 1, 2, 3] });
  const b = addBody(w, { type: 'dynamic', mass: 1, position: [0, 0.1], linearVelocity: [0, -1] });
  addCollider(w, b, { shape: { type: 'circle', radius: 0.1 }, density: 1, contributesMass: false });
  const hits = stepSoftBodies(w, [s], dt, { surfaceContacts: { skins: [skin] } }).surfaceContacts!;
  expect(hits).toHaveLength(1);
  expect(hits[0]!.nodes).toEqual([1]);
  expect(hits[0]!.normalImpulse).toBeCloseTo(1, 10);
});

it('rejects a fabricated vertex binding before consuming an applied force', () => {
  const a = loadScenario(source, 'yaml');
  const fake = { ...a.softSkins.get('membrane')!, vertices: [{ particles: [42], weights: [1] }] };
  applyForce(a.world, a.bodies.get('ball')!, [1, 0, 0]);
  const before = checksum(a.world);
  expect(() =>
    stepSoftBodies(a.world, [...a.softBodies.values()], dt, { surfaceContacts: { skins: [fake] } })
  ).toThrow('collision skin');
  expect(checksum(a.world)).toBe(before);
});

it('omits a collapsed face from half-space vertex sweeps', () => {
  const w = createWorld({ dims: 3, gravity: [0, 0, 0] });
  const s = addSoftBody(w, {
    positions: [
      [-1, 1, 0],
      [1, 1, 0],
      [0, 1, 1],
    ],
    surface: [[0, 1, 2]],
    particleRadius: 0,
    material: { edgeHertz: 0 },
  });
  const skin = bindSoftSkin(s, { mode: 'direct', particles: [0, 1, 2], indices: [0, 1, 2] });
  addCollider(w, addBody(w, { type: 'static' }), {
    shape: { type: 'halfSpace', normal: [0, 1, 0] },
    density: 1,
  });
  for (const [i, h] of s.particles.entries()) {
    setPosition(w, h, [i, 0, 0]);
    setLinearVelocity(w, h, [0, -1, 0]);
  }
  expect(
    stepSoftBodies(w, [s], dt, { surfaceContacts: { skins: [skin] } }).surfaceContacts
  ).toEqual([]);
});
