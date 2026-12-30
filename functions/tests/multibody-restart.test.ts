import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  addBody,
  checksum,
  createScenario,
  loadScenario,
  serializeScenario,
  snapshotScenario,
  restoreScenario,
  multibodyShaftNetworkState,
  stepScenarioReduced,
  setMultibodyShaftClutch,
  setMultibodyDrive,
  setMultibodySphericalDrive,
  setColliderShape,
  setKinematicTarget,
  setMultibodySceneJointDrive,
  multibodySceneJointState,
  snapshotMultibodyScenes,
  restoreMultibodyScenes,
  type LoadedScenario,
  type Scenario,
  type ScenarioReduced,
  type MultibodyLink,
} from '../src/index';
import { decodeEnvelope, encodeEnvelope } from '../src/world/snapshot';

const read = (file: string) => readFileSync(new URL(file, import.meta.url), 'utf8');
const yaml = read('../../examples/reduced-network.yaml');
const reference = read('./fixtures/chrono-shaft-restart.csv')
  .trim()
  .split('\n')
  .slice(1)
  .map((l) => l.split(',').map(Number));
const doc = () => loadScenario(yaml, 'yaml').scenario;
const ids = ['input', 'intermediate', 'carrier', 'left', 'right'];
const dt = 1 / 240;
const fixed = { fixed: true } as const;
const trees = (s: LoadedScenario) => Array.from(s.reduced!.mechanisms.values());
const network = (s: LoadedScenario) => s.reduced!.shaftNetwork!;
const options = (s: LoadedScenario) => ({ shaftNetwork: network(s), joints: s.reduced!.joints });
const packet = (s: LoadedScenario) => snapshotMultibodyScenes(trees(s), options(s));
const bytes = (s: LoadedScenario) => new Uint8Array(snapshotScenario(s));

function description(mode: number): Scenario {
  const source = doc(),
    r = source.reduced!;
  if (mode) return source;
  return {
    ...source,
    reduced: {
      mechanisms: r.mechanisms.map((m) => ({
        ...m,
        model: { ...m.model, links: m.model.links.map((l) => ({ ...l, speed: 0 })) },
      })),
      shaftNetwork: {
        ports: r.shaftNetwork!.ports,
        planetaries: [
          r.shaftNetwork!.planetaries![0]!,
          {
            id: 'gap',
            ports: [fixed, 'a', 'b'],
            ordinaryRatio: -1,
            mesh: { stiffness: 560, backlash: 0.015 },
          },
          {
            id: 'second',
            ports: [fixed, 'b', 'c'],
            ordinaryRatio: 0.75,
            mesh: { stiffness: 850, damping: 3 },
          },
        ],
      },
    },
  };
}

function advance(s: LoadedScenario, mode: number, i: number) {
  if (mode && [20, 44, 62].includes(i))
    setMultibodyShaftClutch(network(s), 'pack', { modulation: i === 20 ? 1 : i === 44 ? 0 : 0.85 });
  stepScenarioReduced(s, dt, {
    efforts: {
      input: [i < 24 ? 24 : i < 60 ? -42 : 12],
      left: [i >= 36 && i < 72 ? 8 : 0],
      right: [i < 48 ? -3 : 4],
    },
  });
  const state = multibodyShaftNetworkState(network(s)),
    clutch = state.clutches.get('pack');
  const rotors = ids.map((id) => s.reduced!.mechanisms.get(id)!.multibody);
  return [
    s.world.time,
    ...rotors.map((m) => m.position[0]!),
    ...rotors.map((m) => m.velocity[0]!),
    state.planetaries.get('differential')!.torques[0]!,
    clutch?.torques[0] ?? 0,
    clutch?.thermal!.temperature ?? 20,
    clutch?.thermal!.generatedHeat ?? 0,
  ];
}

for (const [mode, format] of [
  [0, 'json'],
  [1, 'yaml'],
] as const)
  it(
    'recovers continuous and split Chrono shaft runs through ' + format + ' and exact checkpoints',
    () => {
      const text = serializeScenario(description(mode), format);
      const baseline = loadScenario(text, format);
      let run = loadScenario(text, format);
      const samples = reference.filter((r) => r[0] === mode);
      expect(samples).toHaveLength(192);
      for (let i = 0; i < 96; i++) {
        const straight = advance(baseline, mode, i),
          split = advance(run, mode, i);
        expect(split).toEqual(straight);
        for (const offset of [0, 96]) {
          const row = samples[i + offset]!;
          expect(row[2]).toBe(i + 1);
          expect(Math.max(...split.map((x, k) => Math.abs(x - row[3 + k]!)))).toBeLessThan(1e-8);
        }
        if (![3, 29, 50, 68].includes(i + 1)) continue;
        const state = multibodyShaftNetworkState(network(run));
        if (!mode)
          expect(state.planetaries.get('gap')!.mesh!.deflection === 0).toBe(i === 2 || i === 67);
        else {
          expect(state.clutches.get('pack')!.thermal!.wear).toBeGreaterThan(0);
          expect(state.clutches.get('pack')!.status).toBe(i === 49 ? 'released' : 'slipping');
        }
        if (i === 2 || i === 49) run = restoreScenario(snapshotScenario(run));
        else {
          const snapshot = packet(run);
          const shifted = new Uint8Array(snapshot.byteLength + 5);
          shifted.set(new Uint8Array(snapshot), 3);
          run = loadScenario(text, format);
          restoreMultibodyScenes(trees(run), shifted.subarray(3, -2), options(run));
          shifted.fill(0);
        }
        expect(bytes(run)).toEqual(bytes(baseline));
      }
      expect(bytes(run)).toEqual(bytes(baseline));
    },
    30000
  );

const sphere = {
  shape: { type: 'sphere', radius: 0.1 },
  density: 1,
  contributesMass: false,
  restitution: 0,
  friction: 0,
} as const;
const drive = { target: 0.15, speed: 0.1, stiffness: 14, damping: 0.8, maxEffort: 7 };
function supported() {
  return createScenario({
    ...doc(),
    assets: [
      {
        id: 'ball',
        body: { type: 'dynamic', mass: 0.4, inertia: [0.1, 0.1, 0.1] },
        colliders: [sphere],
      },
      { id: 'wall', body: { type: 'static' }, colliders: [sphere] },
      { id: 'target', body: { type: 'kinematic-position' } },
    ],
    instances: [
      { id: 'ball', asset: 'ball', position: [0.6, 0.2, 0] },
      { id: 'wall', asset: 'wall', position: [0.6, 0.4, 0] },
      { id: 'target', asset: 'target' },
    ],
  });
}
it('rewinds pending targets, wheel loads, thermal state and warm contacts in place and into a fresh world', () => {
  const s = supported();
  const advance = (s: LoadedScenario) =>
    stepScenarioReduced(s, dt, {
      efforts: { left: [80] },
      coupleRigidBodies: true,
      iterations: 40,
    });
  const input = trees(s)[0]!.multibody,
    q = input.position;
  for (let i = 0; i < 3; i++) advance(s);
  setMultibodyDrive(input, 'rotor', drive);
  setMultibodyShaftClutch(network(s), 'pack', { torqueLimit: [-1, 3], modulation: 0.4 });
  setKinematicTarget(s.world, s.bodies.get('target')!, [2, 3, 4]);
  const saved = packet(s),
    checkpoint = bytes(s);
  const fresh = restoreScenario(checkpoint);
  const first = advance(s);
  expect(first.some((c) => c.persisted && c.normalImpulse > 0)).toBe(true);
  expect(advance(fresh)).toEqual(first);
  const result = bytes(s);
  expect(bytes(fresh)).toEqual(result);
  setMultibodyDrive(input, 'rotor');
  setMultibodyShaftClutch(network(s), 'pack', { modulation: 0 });
  advance(s);
  restoreMultibodyScenes(trees(s), saved, options(s));
  expect(input.position).toBe(q);
  expect(bytes(s)).toEqual(checkpoint);
  expect(advance(s)).toEqual(first);
  expect(bytes(s)).toEqual(result);
  expect(multibodyShaftNetworkState(network(s)).clutches.get('pack')!.limits).toEqual([-1, 3]);
});

it('rejects an altered binding or a late invalid thermal value without changing earlier models or any world byte', () => {
  const source = loadScenario(yaml, 'yaml');
  advance(source, 1, 0);
  const snapshot = packet(source);
  const r = doc().reduced!;
  const shafts = r.shaftNetwork!;
  const cases: ScenarioReduced[] = [
    { ...r, mechanisms: r.mechanisms.slice().reverse() },
    {
      ...r,
      mechanisms: r.mechanisms.map((m, i) =>
        i ? m : { ...m, model: { ...m.model, links: [{ ...m.model.links[0]!, mass: 2 }] } }
      ),
    },
    {
      ...r,
      shaftNetwork: {
        ...shafts,
        ports: shafts.ports.map((p) => ({
          ...p,
          scene: p.scene === 'left' ? 'right' : p.scene === 'right' ? 'left' : p.scene,
        })),
      },
    },
    {
      ...r,
      shaftNetwork: {
        ...shafts,
        planetaries: shafts.planetaries!.map((p) => ({ ...p, ordinaryRatio: -0.3 })),
      },
    },
    {
      ...r,
      mechanisms: r.mechanisms.map((m) =>
        m.proxies ? { ...m, proxies: [{ link: 'rotor', colliders: [sphere] }] } : m
      ),
    },
  ];
  function reject(s: LoadedScenario, bytes: ArrayBuffer) {
    const before = new Uint8Array(packet(s));
    expect(() => restoreMultibodyScenes(trees(s), bytes, options(s))).toThrow();
    expect(new Uint8Array(packet(s))).toEqual(before);
  }
  for (const reduced of cases) reject(createScenario({ ...doc(), reduced }), snapshot);
  const changed = loadScenario(yaml, 'yaml');
  setColliderShape(changed.world, [...changed.world.colliders.byHandle.keys()][0]!, {
    type: 'sphere',
    radius: 0.2,
  });
  expect(() => snapshotScenario(changed)).toThrow(/topology/);
  const extra = loadScenario(yaml, 'yaml');
  addBody(extra.world, { type: 'static' });
  reject(extra, snapshot);
  const target = loadScenario(yaml, 'yaml');
  reject(target, snapshot.slice(0, -1));
  for (const kind of ['version', 'size', 'nan', 'generation', 'modulation']) {
    const malformed = decodeEnvelope(snapshot) as {
      reduced: { version: number; values: unknown[] };
    };
    const values = malformed.reduced.values;
    if (kind === 'version') malformed.reduced.version = 0;
    if (kind === 'size') values[2] = new Float64Array(5);
    if (kind === 'nan') (values.at(-1) as Float64Array)[2] = NaN;
    if (kind === 'generation') (values.at(-1) as Float64Array)[1] = -1;
    if (kind === 'modulation') (values.at(-2) as { modulation: number }).modulation = 1.5;
    reject(target, encodeEnvelope(malformed));
  }
  const saved = decodeEnvelope(snapshotScenario(source)) as {
    scenario: Scenario;
    reduced?: unknown;
  };
  saved.scenario = { ...saved.scenario, reduced: cases.at(-1)! };
  expect(() => restoreScenario(encodeEnvelope(saved))).toThrow(/topology/);
  delete saved.reduced;
  expect(() => restoreScenario(encodeEnvelope(saved))).toThrow(/mechanism/);
});

it('restores local spherical, floating and geared models alongside a hinge drive and a moving guide joint', () => {
  const base = { id: 'base', mass: 1, inertia: [1, 1, 1] };
  const pin = { ...base, id: 'pin' };
  const slider: MultibodyLink = { ...pin, type: 'prismatic', axis: [1, 0, 0] };
  const scene = createScenario({
    ...doc(),
    reduced: {
      mechanisms: [
        {
          id: 'free',
          model: {
            floatingBase: { ...base, angularVelocity: [0, 0.7, 0] },
            links: [{ ...pin, type: 'spherical', parent: 'base' }],
          },
        },
        {
          id: 'train',
          model: {
            links: [
              { ...pin, type: 'revolute', speed: 3 },
              { ...pin, id: 'out', type: 'revolute', speed: 1 },
            ],
            planetaries: [
              {
                id: 'local',
                ports: [fixed, 'pin', 'out'],
                ordinaryRatio: -0.5,
                mesh: { stiffness: 300, backlash: 0.01 },
                bearingDamping: [1, 2],
              },
            ],
            clutches: [
              { id: 'brake', ports: ['out', fixed], torqueLimit: 2, thermal: { heatCapacity: 5 } },
            ],
          },
        },
        { id: 'anchor', model: { links: [{ ...pin, type: 'fixed' }] } },
        { id: 'hoist', model: { links: [{ ...slider, origin: [1, 0, 0], speed: 2 }] } },
        { id: 'pulley', model: { links: [{ ...slider, axis: [0, 1, 0], origin: [0, -1, 0] }] } },
      ],
      joints: [
        {
          id: 'hinge',
          type: 'revolute',
          sceneA: 'anchor',
          linkA: 'pin',
          sceneB: 'train',
          linkB: 'pin',
        },
        {
          id: 'rope',
          type: 'rope',
          sceneA: 'anchor',
          linkA: 'pin',
          sceneB: 'hoist',
          linkB: 'pin',
          guides: [{ scene: 'pulley', link: 'pin' }],
          maxLength: 1 + Math.SQRT2,
        },
      ],
    },
  });
  const m = trees(scene)[0]!.multibody;
  setMultibodySphericalDrive(m, 'pin', {
    ...drive,
    target: [0.99, 0.01, 0.03, 0.04],
    speed: [1, 0, 0],
  });
  setMultibodySceneJointDrive(scene.reduced!.joints[0]!, drive);
  stepScenarioReduced(scene, dt);
  const rope = multibodySceneJointState(scene.reduced!.joints[1]!).cable!;
  expect(rope.tension).toBeGreaterThan(0);
  const saved = bytes(scene),
    copy = restoreScenario(saved);
  expect(multibodySceneJointState(copy.reduced!.joints[1]!).cable).toEqual(rope);
  expect(bytes(copy)).toEqual(saved);
  stepScenarioReduced(scene, dt);
  stepScenarioReduced(copy, dt);
  expect(bytes(copy)).toEqual(bytes(scene));
  const current = trees(copy),
    settings = { joints: copy.reduced!.joints };
  const snapshot = snapshotMultibodyScenes(current, settings);
  const broken = decodeEnvelope(snapshot) as { reduced: { values: unknown[] } };
  (broken.reduced.values[1] as Float64Array)[3] = 0;
  expect(() => restoreMultibodyScenes(current, encodeEnvelope(broken), settings)).toThrow(
    /orientation/
  );
  expect(bytes(copy)).toEqual(bytes(scene));
});

it('validates named mechanisms, link proxies, gear references and step inputs and keeps old documents unchanged', () => {
  const config = doc(),
    r = config.reduced!,
    s = r.shaftNetwork!,
    m = r.mechanisms[0]!,
    proxy = r.mechanisms[3]!.proxies![0]!;
  const cases = [
    { ...r, mechanisms: [] },
    { ...r, mechanisms: [m, m] },
    { ...r, mechanisms: [{ ...m, proxies: [proxy, proxy] }] },
    { ...r, mechanisms: [{ ...m, proxies: [{ ...proxy, link: 'missing' }] }] },
    { ...r, mechanisms: [{ ...m, selfCollision: 'bad' }] },
    {
      ...r,
      joints: [
        {
          id: 'bad',
          sceneA: 'input',
          sceneB: 'other',
          linkA: 'rotor',
          linkB: 'rotor',
          type: 'point',
        },
      ],
    },
    { ...r, shaftNetwork: { ...s, ports: [...s.ports, s.ports[0]!] } },
    { ...r, shaftNetwork: { ...s, ports: s.ports.slice(1) } },
    { ...r, unknown: true },
  ];
  for (const reduced of cases)
    expect(() => loadScenario(JSON.stringify({ ...config, reduced }))).toThrow();
  expect(() => loadScenario(yaml.replace('scene: left', 'scene: nowhere'), 'yaml')).toThrow(
    /unknown mechanism/
  );
  expect(() => loadScenario(yaml.replace('wearEnergy: 80', 'wearEnergy: -80'), 'yaml')).toThrow();
  const scene = loadScenario(yaml, 'yaml'),
    before = checksum(scene.world);
  expect(() => stepScenarioReduced(scene, dt, { efforts: { other: [1] } })).toThrow();
  expect(() => stepScenarioReduced(scene, dt, { efforts: { left: [1, 2] } })).toThrow();
  expect(checksum(scene.world)).toBe(before);
  const old = loadScenario(read('../../examples/shaft-network.yaml'), 'yaml');
  expect(old.reduced).toBeUndefined();
  expect(bytes(restoreScenario(bytes(old)))).toEqual(bytes(old));
  expect(() => stepScenarioReduced(old, dt)).toThrow(/missing reduced/);
});
