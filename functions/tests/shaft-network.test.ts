import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  addBody,
  addCollider,
  applyTorque,
  checksum,
  createMultibody,
  createMultibodyScene,
  createMultibodyShaftNetwork,
  createWasmStepper,
  createWorld,
  getJointCoordinate,
  getJointReaction,
  getPlanetaryState,
  loadScenario,
  multibodyClutchState,
  multibodyPlanetaryState,
  multibodyShaftNetworkState,
  multibodyTorqueConverterState,
  restoreScenario,
  serializeScenario,
  setBodyEnabled,
  setMultibodyShaftClutch,
  snapshotScenario,
  step,
  stepMultibody,
  stepMultibodyScenes,
  type MultibodyLink,
  type PlanetaryDescriptor,
  type MultibodyShaftDevices,
} from '../src/index';

const gravity = [0, 0, 0],
  fixed = { fixed: true } as const;
const ids = ['a', 'b', 'c', 'l', 'r'];
const J = [0.18, 0.12, 0.2, 0.14, 0.26];
const read = (file: string) => readFileSync(new URL(file, import.meta.url), 'utf8');
const example = () => loadScenario(read('../../examples/shaft-network.yaml'), 'yaml').scenario;
const reference = read('./fixtures/chrono-shaft-network.csv')
  .trim()
  .split('\n')
  .slice(1)
  .map((x) => x.split(',').map(Number));
function devices(mode: number): PlanetaryDescriptor[] {
  return example().planetaries!.map((p, i) => {
    if (mode === 0) {
      const { bearingDamping: _, ...gear } = p;
      return gear;
    }
    if (mode === 2 && i === 0)
      return { ...p, ordinaryRatio: -1, mesh: { stiffness: 560, backlash: 0.015 } };
    return p;
  });
}
const link = (id: string, j: number, speed = 0): MultibodyLink => ({
  id,
  mass: 1,
  inertia: [j, j, j],
  speed,
  type: 'revolute',
});
function train(spec: MultibodyShaftDevices, speeds: number[] = []) {
  const world = createWorld({ dims: 3, gravity });
  const scenes = ids.map((_, i) =>
    createMultibodyScene(
      world,
      createMultibody({ gravity, links: [link('rotor', J[i]!, speeds[i])] }),
      new Map()
    )
  );
  const ports = Object.fromEntries(
    ids.map((name, i) => [name, { scene: scenes[i]!, link: 'rotor' }])
  );
  return { world, scenes, ports, shaftNetwork: createMultibodyShaftNetwork(ports, spec) };
}
const h = 1 / 240;
const loads = (i: number) => [
  i < 24 ? 24 : i < 60 ? -42 : 12,
  0,
  0,
  i >= 36 && i < 72 ? 8 : 0,
  i < 48 ? -3 : 4,
];
function compare(values: number[], ref: number[]) {
  expect(values.length).toBe(ref.length);
  for (const [j, v] of values.entries()) expect(Math.abs(v - ref[j]!)).toBeLessThan(5e-8);
}
for (const mode of [0, 1, 2])
  it(
    'reverses two meshes across five mechanisms under unequal differential loads, Chrono mode ' +
      mode,
    () => {
      const { scenes, shaftNetwork } = train({ planetaries: devices(mode) });
      const rows = reference.filter((r) => r[0] === mode && r[1] === 240);
      expect(rows.length).toBe(19);
      let lastEnergy = 0,
        x0 = 0,
        x1 = 0,
        low = 0,
        high = 0;
      for (let i = 0; i < 96; i++) {
        const efforts = loads(i),
          before = scenes.map((s) => s.multibody.velocity[0]!);
        const input = scenes.map((s, k) => ({ ...s, efforts: [efforts[k]!] }));
        stepMultibodyScenes(i % 2 ? input.reverse() : input, h, { shaftNetwork });
        const state = multibodyShaftNetworkState(shaftNetwork);
        const first = state.planetaries.get('first')!,
          second = state.planetaries.get('second')!,
          diff = state.planetaries.get('diff')!;
        const a = first.mesh!,
          b = second.mesh!;
        low = Math.min(low, a.deflection);
        high = Math.max(high, a.deflection);
        const q = scenes.map((s) => s.multibody.position[0]!),
          w = scenes.map((s) => s.multibody.velocity[0]!);
        const net = ids.map((id) => state.torques.get(id)!);
        const ref = rows.find((r) => r[2] === i + 1);
        if (ref)
          compare(
            [
              ...q,
              ...w,
              ...net,
              ...diff.torques.map((v, j) => v - (diff.bearings?.torques[j] ?? 0)),
            ],
            ref.slice(3)
          );
        for (const p of state.planetaries.values())
          expect(p.torques.reduce((x, t) => x + t)).toBeCloseTo(0, 10);
        expect(diff.speed).toBeCloseTo(0, 10);
        const energy = w.reduce((s, v, k) => s + 0.5 * J[k]! * v ** 2, state.elasticEnergy);
        const work = w.reduce((s, v, k) => s + v * efforts[k]! * h, 0);
        let remainder = w.reduce((s, v, k) => s + 0.5 * J[k]! * (v - before[k]!) ** 2, 0);
        // Convex tooth energy, including crossing from the gap onto either flank.
        remainder += 560 * (a.deflection * a.speed * h - 0.5 * (a.deflection ** 2 - x0 ** 2));
        remainder += 850 * (b.deflection * b.speed * h - 0.5 * (b.deflection ** 2 - x1 ** 2));
        expect(remainder).toBeGreaterThanOrEqual(-1e-12);
        expect(
          energy - lastEnergy + h * (state.bearingPower + state.meshDampingPower) + remainder
        ).toBeCloseTo(work, 10);
        for (const [k, v] of w.entries())
          expect(J[k]! * (v - before[k]!)).toBeCloseTo(
            h * efforts[k]! + state.impulses.get(ids[k]!)!,
            11
          );
        lastEnergy = energy;
        x0 = a.deflection;
        x1 = b.deflection;
      }
      expect(low).toBeLessThan(-0.01);
      expect(high).toBeGreaterThan(0.01);
    },
    30000
  );

for (const [format, advance] of [
  ['json', step],
  ['yaml', createWasmStepper()],
] as const)
  it(
    'sums shared reactions and restores ' + format + ' shaft settings, winding and drag',
    () => {
      const source = example();
      const loaded = loadScenario(serializeScenario(source, format), format);
      const { world, bodies, joints } = loaded;
      for (let i = 0; i < 96; i++) {
        const f = loads(i);
        source.joints!.forEach((j, k) => {
          if (f[k]) applyTorque(world, bodies.get(j.bodyB)!, [f[k]!]);
        });
        advance(world, h);
        const ref = reference.find((r) => r[0] === 1 && r[1] === 240 && r[2] === i + 1);
        if (!ref) continue;
        const coords = ids.map((id) => getJointCoordinate(world, joints.get(id)!));
        const net = ids.map(
          (id) => getJointReaction(world, joints.get(id)!, 'planetary').torque[0]!
        );
        compare(
          [...coords.map((c) => c.position), ...coords.map((c) => c.speed), ...net],
          ref.slice(3, 18)
        );
        const a = getPlanetaryState(world, 'first');
        expect(a.mesh!.tangentialForce).toBeCloseTo(
          -(a.torques[2]! - a.bearings!.torques[2]!) / 0.2,
          10
        );
      }
      const copy = restoreScenario(snapshotScenario(loaded));
      expect(getPlanetaryState(copy.world, 'first')).toEqual(getPlanetaryState(world, 'first'));
      advance(copy.world, h);
      advance(world, h);
      expect(checksum(copy.world)).toEqual(checksum(world));
      const c = getPlanetaryState(world, 'second');
      setBodyEnabled(world, bodies.get('input')!, false);
      expect(getPlanetaryState(world, 'first').bearings!.torques).toEqual(gravity);
      expect(getPlanetaryState(world, 'first').bearings!.power).toBe(0);
      expect(getJointReaction(world, joints.get('b')!, 'planetary').torque[0]).toBeCloseTo(
        c.torques[1]!,
        11
      );
    },
    30000
  );

it('uses a common torque converter, thermal brake and both gear flanks in each accepted CCD slice', () => {
  const spec = {
    planetaries: devices(2),
    clutches: [{ id: 'brake', ports: ['l', fixed], torqueLimit: 1, thermal: { heatCapacity: 2 } }],
    torqueConverters: [
      {
        id: 'fluid',
        ports: ['a', 'r', fixed],
        capacityFactor: [
          [0, 10],
          [1, 20],
        ],
        torqueRatio: [
          [0, 2],
          [1, 1],
        ],
      },
    ],
  };
  const initial = [15, 0, 0, 4, -4];
  const m = createMultibody({
    gravity,
    links: ids.map((id, i) => link(id, J[i]!, initial[i])),
    ...spec,
  });
  const { world, scenes, shaftNetwork } = train(spec, initial);
  const slider = createMultibody({
    gravity,
    links: [{ ...link('slide', 1, 100), type: 'prismatic', axis: [1, 0, 0], coordinate: -1 }],
  });
  const ball = {
    shape: { type: 'sphere', radius: 0.05 },
    density: 1,
    contributesMass: false,
    restitution: 1,
    friction: 0,
  } as const;
  scenes.push(createMultibodyScene(world, slider, new Map([['slide', [ball]]])));
  addCollider(world, addBody(world, { type: 'static' }), ball);
  const before = multibodyShaftNetworkState(shaftNetwork),
    saved = checksum(world);
  const dt = 0.015;
  expect(() =>
    stepMultibodyScenes(scenes, dt, { shaftNetwork, continuous: { substeps: 2, maxSubsteps: 2 } })
  ).toThrow(/budget/);
  expect(checksum(world)).toEqual(saved);
  expect(multibodyShaftNetworkState(shaftNetwork)).toEqual(before);
  const [contact] = stepMultibodyScenes(scenes, dt, { shaftNetwork, continuous: { substeps: 2 } });
  const time = contact!.substep!.offset;
  let total = 0;
  for (const duration of [dt / 2, time - dt / 2, dt - time]) {
    stepMultibody(m, duration);
    const state = multibodyPlanetaryState(m, 'first');
    total += state.bearings!.impulses[1]!;
  }
  const state = multibodyShaftNetworkState(shaftNetwork);
  const brake = state.clutches.get('brake')!;
  expect(brake.thermal!.generatedHeat).toBeGreaterThan(0);
  expect(brake.thermal!.generatedHeat).toBeCloseTo(
    multibodyClutchState(m, 'brake').thermal!.generatedHeat,
    10
  );
  expect(brake.impulses[0]).toBeCloseTo(-dt, 10);
  expect(state.planetaries.get('first')!.bearings!.impulses[1]).toBeCloseTo(total, 11);
  expect(state.torqueConverters.get('fluid')!.speeds[0]).toBeCloseTo(
    multibodyTorqueConverterState(m, 'fluid').speeds[0]!,
    10
  );
  for (const [i, id] of ids.entries()) {
    expect(state.impulses.get(id)).toBeCloseTo(J[i]! * (m.velocity[i]! - initial[i]!), 10);
    expect(state.torques.get(id)).toBeCloseTo(state.impulses.get(id)! / dt, 10);
  }
  setMultibodyShaftClutch(shaftNetwork, 'brake', { modulation: 0 });
  expect(multibodyShaftNetworkState(shaftNetwork).clutches.get('brake')!.status).toBe('released');
});

it('propagates a wheel strike through an ideal reducer to a second mechanism and both differential outputs', () => {
  const world = createWorld({ dims: 3, gravity });
  const ball = {
    shape: { type: 'sphere', radius: 0.5 },
    density: 1,
    contributesMass: false,
    restitution: 1,
    friction: 0,
  } as const;
  const input = createMultibodyScene(
    world,
    createMultibody({ gravity, links: [link('input', 0.25, 2)] }),
    new Map()
  );
  const axle = createMultibodyScene(
    world,
    createMultibody({
      gravity,
      links: [link('carrier', 1, -1), link('left', 1, -2), link('right', 3)],
    }),
    new Map([['left', [{ ...ball, offset: [1, 0, 0] }]]])
  );
  const shaftNetwork = createMultibodyShaftNetwork(
    {
      a: { scene: input, link: 'input' },
      b: { scene: axle, link: 'carrier' },
      c: { scene: axle, link: 'left' },
      d: { scene: axle, link: 'right' },
    },
    {
      planetaries: [
        { id: 'reduction', ports: [fixed, 'a', 'b'], ordinaryRatio: -0.5 },
        { id: 'diff', ports: ['b', 'c', 'd'] },
      ],
    }
  );
  addCollider(world, addBody(world, { type: 'static', position: [1, -1, 0] }), ball);
  const [impact] = stepMultibodyScenes([input, axle], h, { shaftNetwork, coupleRigidBodies: true });
  // Reflected carrier inertia = 1 + .25 / .5² = 2. The constrained
  // mobility at the left wheel is 1 - 1/(4/2 + 1 + 1/3) = .7.
  expect(impact!.normalImpulse).toBeCloseTo(4 / 0.7, 9);
  expect(axle.multibody.velocity[1]).toBeCloseTo(2, 9);
  const state = multibodyShaftNetworkState(shaftNetwork);
  expect(state.impulses.get('a')).toBeCloseTo(0.25 * (input.multibody.velocity[0]! - 2), 10);
  expect(state.impulses.get('b')).toBeCloseTo(axle.multibody.velocity[0]! + 1, 10);
  expect(state.impulses.get('c')).toBeCloseTo(4 - 4 / 0.7, 10);
});

it('accounts for synchronous drag, mean-speed damping and both reindexing and unloading a grounded wheel', () => {
  for (const acceleration of [false, true]) {
    const world = createWorld({ dims: 2, gravity: [0, 0] });
    const m = createMultibody({ gravity, links: [link('carrier', 2, 1), link('moving', 1, 2)] });
    const scene = createMultibodyScene(world, m, new Map());
    const shaftNetwork = createMultibodyShaftNetwork(
      { a: { scene, link: 'carrier' }, b: { scene, link: 'moving' } },
      { planetaries: [{ id: 'd', ports: ['a', 'b', fixed], bearingDamping: [3, 5] }] }
    );
    stepMultibodyScenes([scene], 0.1, {
      shaftNetwork,
      continuous: acceleration ? { acceleration: true } : false,
    });
    // Energy-equivalent inertia 2 + 4, viscous resistance 3 + 5.
    const expected = acceleration ? (6 - 0.4) / (6 + 0.4) : 6 / (6 + 0.8);
    const v = acceleration ? (expected + 1) / 2 : expected;
    expect(m.velocity[0]).toBeCloseTo(expected, 11);
    const state = multibodyShaftNetworkState(shaftNetwork);
    const d = state.planetaries.get('d')!;
    expect(state.bearingPower).toBeCloseTo(8 * expected ** 2, 11);
    expect(d.bearings!.torques[1]).toBeCloseTo(-3 * v, 11);
    expect(d.bearings!.torques[2]).toBeCloseTo(5 * v, 11);
    expect(d.torques.reduce((s, x) => s + x)).toBeCloseTo(0, 11);
  }
});

it('rejects missing trees, repeated links, nonrotary ports, invalid bearings and cross-world bindings', () => {
  const gears = devices(1),
    spec = { planetaries: gears };
  const { world, scenes, ports, shaftNetwork } = train(spec);
  const first = gears[0]!;
  for (const bearingDamping of [[1], [-1, 0], [0, NaN], [1, 2, 3]])
    expect(() =>
      createMultibodyShaftNetwork(ports, { planetaries: [{ ...first, bearingDamping }] })
    ).toThrow(/bearingDamping/);
  expect(() => createMultibodyShaftNetwork({ ...ports, z: ports.a! }, spec)).toThrow(/duplicate/);
  const other = train(spec);
  expect(() => createMultibodyShaftNetwork({ ...ports, a: other.ports.a! }, spec)).toThrow(/world/);
  const scene = createMultibodyScene(
    world,
    createMultibody({
      gravity,
      links: [{ ...link('slide', 1), type: 'prismatic', axis: [1, 0, 0] }],
    }),
    new Map()
  );
  expect(() =>
    createMultibodyShaftNetwork({ ...ports, a: { scene, link: 'slide' } }, spec)
  ).toThrow(/rotary/);
  expect(() => createMultibodyShaftNetwork(ports, { planetaries: [first, first] })).toThrow(
    /duplicate/
  );
  expect(() =>
    createMultibodyShaftNetwork(ports, { planetaries: [{ id: 'x', ports: ['a', 'b', 'bad'] }] })
  ).toThrow(/unknown shaft/);
  const saved = multibodyShaftNetworkState(shaftNetwork);
  expect(() => stepMultibodyScenes(scenes.slice(1), h, { shaftNetwork })).toThrow(/missing shaft/);
  expect(multibodyShaftNetworkState(shaftNetwork)).toEqual(saved);
});

it('finds the hard tooth impact time across two independent trees and accumulates its signed impulse', () => {
  const world = createWorld({ dims: 3, gravity });
  const rotor = (inertia: number, speed: number) =>
    createMultibodyScene(
      world,
      createMultibody({ gravity, links: [link('axle', inertia, speed)] }),
      new Map()
    );
  const input = rotor(1, -2),
    output = rotor(3, 0);
  const shaftNetwork = createMultibodyShaftNetwork(
    { a: { scene: input, link: 'axle' }, b: { scene: output, link: 'axle' } },
    {
      planetaries: [
        { id: 'd', ports: [fixed, 'a', 'b'], ordinaryRatio: -0.5, mesh: { backlash: 0.025 } },
      ],
    }
  );
  stepMultibodyScenes([input, output], 0.04, { shaftNetwork, continuous: { acceleration: true } });
  const state = multibodyShaftNetworkState(shaftNetwork).planetaries.get('d')!;
  // Contact at 25 ms. Unit approach rate and inverse inertia .25 + 1/3.
  expect(state.impulses[2]).toBeCloseTo(12 / 7, 6);
  expect(state.mesh!.displacement).toBeCloseTo(-0.025, 7);
  expect(output.multibody.position[0]).toBeCloseTo((0.015 * 4) / 7, 7);
});
