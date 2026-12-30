import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  addBody,
  addCollider,
  applyTorque,
  checksum,
  createMultibody,
  createMultibodyScene,
  createScenario,
  createWasmStepper,
  createWorld,
  getJointReaction,
  getPlanetaryState,
  inverseKinematics,
  loadScenario,
  multibodyEnergy,
  multibodyPlanetaryState,
  removePlanetary,
  restoreScenario,
  serializeScenario,
  setAngularVelocity,
  setBodyEnabled,
  snapshotScenario,
  step,
  stepMultibody,
  stepMultibodyScene,
  type PlanetaryMesh,
  type PlanetaryState,
} from '../src/index';

const h = 1 / 240;
const zero = [0, 0, 0];
const ports = [{ fixed: true }, 'a', 'b'] as const;
const example = () =>
  loadScenario(
    readFileSync(new URL('../../examples/planetary-mesh.yaml', import.meta.url), 'utf8'),
    'yaml'
  ).scenario;
function captures(name: string) {
  return readFileSync(new URL('./fixtures/chrono-tooth-' + name + '.csv', import.meta.url), 'utf8')
    .trim()
    .split('\n')
    .slice(1)
    .map((row) => row.split(',').map(Number));
}

function setup(mesh: PlanetaryMesh, ordinaryRatio = -0.5, v1 = 0, v2 = 0, q1 = 0, q2 = 0) {
  const gear = { id: 'reduction', ports, ordinaryRatio, mesh };
  const initial = example();
  const loaded = createScenario({
    ...initial,
    instances: initial.instances.map((s) =>
      s.id === 'frame' ? s : { ...s, angularVelocity: [s.id === 'input' ? v1 : v2] }
    ),
    joints: initial.joints!.map((j) => ({ ...j, initialAngle: j.id === 'a' ? q1 : q2 })),
    planetaries: [gear],
  });
  const model = createMultibody({
    gravity: zero,
    links: [
      { id: 'a', type: 'revolute', inertia: [1, 1, 1], mass: 1, speed: v1, coordinate: q1 },
      { id: 'b', type: 'revolute', inertia: [3, 3, 3], mass: 1, speed: v2, coordinate: q2 },
    ],
    planetaries: [gear],
  });
  return { ...loaded, model };
}
function compare(actual: number[], expected: number[]) {
  expect(actual).toHaveLength(expected.length);
  for (const [i, a] of actual.entries()) expect(a).toBeCloseTo(expected[i]!, 8);
}
const sample = (p: PlanetaryState) => [
  ...p.positions.slice(1),
  ...p.speeds.slice(1),
  ...p.torques.slice(1),
  p.mesh!.tangentialForce!,
  p.error,
];
const gap = (p: PlanetaryState) => [
  -0.5 * p.positions[1]!,
  p.positions[2]!,
  -0.5 * p.speeds[1]!,
  p.speeds[2]!,
  -2 * p.impulses[1]!,
  p.impulses[2]!,
];

for (const [name, advance] of [
  ['TS', step],
  ['Wasm', createWasmStepper()],
] as const)
  it(
    'matches Chrono implicit compliant gears with starting phase and load changes on reduced and rigid ' +
      name +
      ' shafts',
    () => {
      const records = captures('gear');
      expect(records).toHaveLength(55);
      // With compliant teeth, the multiplier and the total shaft reaction differ.
      expect(records[1]![7]).toBeCloseTo(-0.15 * records[1]![8]!, 10);
      expect(records[1]![11]).not.toBeCloseTo(records[1]![7]!, 1);
      for (let mode = 0; mode < 5; mode++) {
        const mesh = {
          stiffness: mode === 3 ? 10000 : 240,
          damping: mode === 1 ? 0 : 8,
          pitchRadius: 0.15,
        };
        const { world, bodies, joints, model } = setup(
          mesh,
          mode === 2 ? 0.25 : -0.5,
          ...(mode === 4 ? [2, -0.5, 0.5, -0.75] : [])
        );
        const rows = records.filter((r) => r[0] === mode);
        expect(rows).toHaveLength(11);
        for (let n = 1; n <= 180; n++) {
          const effort = [n <= 60 ? 12 : 0, n > 60 && n <= 120 ? -10 : 0];
          if (effort[0]) applyTorque(world, bodies.get('input')!, [effort[0]]);
          if (effort[1]) applyTorque(world, bodies.get('output')!, [effort[1]]);
          advance(world, h);
          stepMultibody(model, h, effort);
          const row = rows.find((s) => s[1] === n);
          if (!row) continue;
          const rigid = getPlanetaryState(world, 'reduction'),
            reduced = multibodyPlanetaryState(model, 'reduction');
          compare(sample(rigid), row.slice(2, 10));
          compare(sample(reduced), row.slice(2, 10));
          expect(getJointReaction(world, joints.get('b')!, 'planetary').torque[0]).toBeCloseTo(
            row[7]!,
            8
          );
          for (const p of [rigid, reduced]) {
            const { displacement, speed, elasticEnergy, dampingPower } = p.mesh!;
            expect(displacement).toBeCloseTo(-row[9]!, 11);
            expect(elasticEnergy).toBeCloseTo(0.5 * mesh.stiffness * displacement ** 2, 10);
            expect(dampingPower).toBeCloseTo(mesh.damping * speed ** 2, 10);
            expect(p.torques[2]).toBeCloseTo(
              -mesh.stiffness * displacement - mesh.damping * speed,
              8
            );
            expect(p.torques.reduce((a, b) => a + b, 0)).toBeCloseTo(0, 10);
          }
        }
      }
    }
  );

it('matches backlash reversal against Chrono prismatic stops with equivalent inertia on both flanks', () => {
  const records = captures('gap');
  expect(records).toHaveLength(40);
  for (const advance of [step, createWasmStepper()]) {
    const { world, bodies, model } = setup({ backlash: 0.025 }, -0.5, -2);
    for (const row of records) {
      if (row[0] === 21) {
        setAngularVelocity(world, bodies.get('input')!, [20 / 7]);
        model.velocity[0] = 20 / 7;
      }
      advance(world, h);
      stepMultibody(model, h);
      const rigid = getPlanetaryState(world, 'reduction'),
        reduced = multibodyPlanetaryState(model, 'reduction');
      compare(gap(rigid), row.slice(1));
      compare(gap(reduced), row.slice(1));
      expect(Math.abs(rigid.mesh!.deflection)).toBeLessThan(1e-12);
      expect(Math.abs(reduced.mesh!.deflection)).toBeLessThan(1e-12);
    }
  }
});

it('balances energy, angular momentum and dissipation for three free shafts at any common ratio scale', () => {
  const inertia = [2, 1, 3],
    mesh = { stiffness: 1200, damping: 6 };
  const refs: number[][] = [];
  for (const scale of [1, -9, 0.0001]) {
    const m = createMultibody({
      gravity: zero,
      links: inertia.map((I, i) => ({
        id: String(i),
        type: 'revolute',
        inertia: [I, I, I],
        mass: 1,
        speed: i === 0 ? 2 : 0,
      })),
      planetaries: [
        { id: 'axle', ports: ['0', '1', '2'], ratios: [-2 * scale, scale, scale], mesh },
      ],
    });
    for (let n = 0; n < 100; n++) {
      const before = multibodyEnergy(m);
      const old = m.velocity.slice();
      stepMultibody(m, h);
      const after = multibodyEnergy(m);
      const state = multibodyPlanetaryState(m, 'axle');
      const { elasticEnergy, dampingPower, speed } = state.mesh!;
      const momentum = m.velocity.reduce((s, v, i) => s + v * inertia[i]!, 0);
      expect(momentum).toBeCloseTo(4, 11);
      expect(after.elastic).toBeCloseTo(elasticEnergy, 12);
      const numerical =
        0.5 *
        (mesh.stiffness * (speed * h) ** 2 +
          old.reduce((s, v, i) => s + inertia[i]! * (m.velocity[i]! - v) ** 2, 0));
      expect(before.total - after.total).toBeCloseTo(h * dampingPower + numerical, 11);
      const result = [
        ...state.positions,
        ...state.speeds,
        ...state.torques,
        elasticEnergy,
        dampingPower,
      ];
      if (scale === 1) refs.push(result);
      else compare(result, refs[n]!);
    }
  }
});

it('charges only the engaged portion on take-up and releases a separating flank without a tensile impulse', () => {
  const mesh = { backlash: 0.009, stiffness: 100, damping: 4 },
    dt = 0.01;
  for (const sign of [-1, 1]) {
    const { world, bodies, model } = setup(mesh, -0.5, 2 * sign);
    const gain = mesh.stiffness * dt + mesh.damping;
    const expected = (-sign * gain * (dt - mesh.backlash)) / (1 + gain * dt * (0.25 + 1 / 3));
    step(world, dt);
    stepMultibody(model, dt);
    for (const state of [
      getPlanetaryState(world, 'reduction'),
      multibodyPlanetaryState(model, 'reduction'),
    ]) {
      expect(state.impulses[2]).toBeCloseTo(expected, 10);
      expect(state.mesh!.deflection * sign).toBeGreaterThan(0);
      expect(state.mesh!.dampingPower).toBeGreaterThan(0);
    }
    setAngularVelocity(world, bodies.get('input')!, [-sign]);
    model.velocity[0] = -sign;
    step(world, dt);
    stepMultibody(model, dt);
    for (const state of [
      getPlanetaryState(world, 'reduction'),
      multibodyPlanetaryState(model, 'reduction'),
    ]) {
      expect(state.impulses[2]).toBeCloseTo(0, 12);
      expect(state.mesh!.deflection).toBe(0);
      expect(state.mesh!.dampingPower).toBe(0);
    }
  }
});

it('resolves a moving contact and the opposing tooth load in the same solve and rolls back a rejected step', () => {
  const mesh = { stiffness: 1200, damping: 6 };
  const { model } = setup(mesh, -0.5, 2, -1);
  const w = createWorld({ dims: 3, gravity: zero });
  const ball = {
    shape: { type: 'sphere', radius: 0.5 },
    density: 1,
    contributesMass: false,
    friction: 0,
    restitution: 0,
  } as const;
  const scene = createMultibodyScene(w, model, new Map([['a', [{ ...ball, offset: [1, 0, 0] }]]]));
  addCollider(w, addBody(w, { type: 'static', position: [1, 1, 0] }), ball);
  const [hit] = stepMultibodyScene(scene, h, { coupleRigidBodies: true });
  const expected = -3 / (3 + h * (mesh.stiffness * h + mesh.damping));
  const impulse = 3 * (expected + 1);
  expect(hit!.normalImpulse).toBeCloseTo(2 + 0.5 * impulse, 8);
  expect(model.velocity[0]).toBeCloseTo(0, 10);
  expect(model.velocity[1]).toBeCloseTo(expected, 10);
  const state = multibodyPlanetaryState(model, 'reduction');
  expect(state.impulses[2]).toBeCloseTo(impulse, 10);
  const saved = checksum(w);
  expect(() => stepMultibodyScene(scene, h, { efforts: [0, NaN] })).toThrow();
  expect(checksum(w)).toEqual(saved);
  expect(multibodyPlanetaryState(model, 'reduction')).toEqual(state);
});

it('splits a smooth scene step at a hard gear stop and transmits the inelastic impact', () => {
  const { model } = setup({ backlash: 0.025 }, -0.5, -2);
  const scene = createMultibodyScene(createWorld({ dims: 3, gravity: zero }), model, new Map());
  stepMultibodyScene(scene, 0.04, { continuous: { acceleration: true } });
  const state = multibodyPlanetaryState(model, 'reduction');
  expect(state.mesh!.displacement).toBeCloseTo(-0.025, 7);
  expect(state.impulses[2]).toBeCloseTo(12 / 7, 6);
  expect(state.speeds[1]).toBeCloseTo(-8 / 7, 6);
  expect(state.speeds[2]).toBeCloseTo(4 / 7, 6);
  expect(multibodyEnergy(model).kinetic).toBeCloseTo(2 - 6 / 7, 6);
});

it('uses mean tooth travel on a smooth accelerated slice', () => {
  const mesh = { stiffness: 1200, damping: 6 };
  const { model } = setup(mesh, -0.5, 2, -0.5);
  const scene = createMultibodyScene(createWorld({ dims: 3, gravity: zero }), model, new Map());
  const dt = 0.01;
  stepMultibodyScene(scene, dt, { continuous: { acceleration: true } });
  const state = multibodyPlanetaryState(model, 'reduction');
  const meanSpeed = 0.5 * (0.5 + state.mesh!.speed);
  expect(state.mesh!.displacement).toBeCloseTo(dt * meanSpeed, 10);
  expect(state.torques[2]).toBeCloseTo(-(mesh.stiffness * dt + mesh.damping) * meanSpeed, 9);
});

it('leaves free travel in inverse kinematics and constrains only hard flanks', () => {
  const target = (id: string, angle: number) => ({
    id,
    rotation: [Math.cos(angle / 2), 0, 0, Math.sin(angle / 2)],
  });
  const hard = setup({ backlash: 0.025 }).model;
  const fit = inverseKinematics(hard, [target('a', 0.2)], { tolerance: 1e-9 });
  expect(fit.converged).toBe(true);
  expect(fit.position[0]).toBeCloseTo(0.2, 8);
  expect(fit.position[1]).toBeCloseTo(-0.075, 7);
  const inside = inverseKinematics(hard, [target('a', 0.02), target('b', 0)]);
  expect(inside.converged).toBe(true);
  const soft = setup({ stiffness: 30, backlash: 0.025 }).model;
  const loose = inverseKinematics(soft, [target('a', 0.2), target('b', 0)]);
  expect(loose.converged).toBe(true);
});

it('preserves both flanks, phase and tooth strain across named scenarios, checkpoints and bearing release', () => {
  for (const format of ['json', 'yaml'] as const)
    for (const sign of [-1, 1]) {
      const source = example();
      const gear = source.planetaries![0]!;
      const params = {
        ...source,
        planetaries: [{ ...gear, mesh: { ...gear.mesh, backlash: 0.005 } }],
      };
      const loaded = loadScenario(serializeScenario(params, format), format);
      const { world, bodies, joints } = loaded;
      const input = bodies.get('input')!,
        output = joints.get('b')!;
      setAngularVelocity(world, input, [sign * 4]);
      step(world, h);
      const p = getPlanetaryState(world, 'reduction');
      expect(p.mesh!.elasticEnergy).toBeGreaterThan(0);
      expect(getJointReaction(world, output, 'planetary').torque[0]).toBeCloseTo(p.torques[2]!, 10);
      const copy = restoreScenario(snapshotScenario(loaded));
      expect(getPlanetaryState(copy.world, 'reduction')).toEqual(p);
      step(copy.world, h);
      step(world, h);
      expect(checksum(world)).toEqual(checksum(copy.world));
      setBodyEnabled(world, input, false);
      expect(getPlanetaryState(world, 'reduction').torques).toEqual(zero);
      expect(getJointReaction(world, output).torque[0]).toBeCloseTo(0, 10);
      setBodyEnabled(world, input, true);
      step(world, h);
      expect(Math.abs(getJointReaction(world, output).torque[0]!)).toBeGreaterThan(0.01);
      removePlanetary(world, 'reduction');
      expect(getJointReaction(world, output).torque[0]).toBeCloseTo(0, 10);
    }
});

it('validates optional tooth properties in both model paths and retains the ideal default', () => {
  const base = example();
  const gear = base.planetaries![0]!;
  for (const mesh of [
    {},
    { backlash: -1 },
    { backlash: 1, damping: 2 },
    { stiffness: 0 },
    { stiffness: 1, damping: -2 },
    { stiffness: 1, pitchRadius: 0 },
    { stiffness: NaN },
    { backlash: Infinity },
    { stiffness: 1, unknown: true },
  ]) {
    const p = { ...gear, mesh };
    expect(() => createScenario({ ...base, planetaries: [p] })).toThrow();
    expect(() =>
      createMultibody({
        gravity: zero,
        links: ['a', 'b'].map((id) => ({ id, type: 'revolute', inertia: [1, 1, 1], mass: 1 })),
        planetaries: [p],
      })
    ).toThrow();
  }
  expect(() =>
    createScenario({ ...base, planetaries: [{ ...gear, avoidPhaseDrift: false }] })
  ).toThrow(/phase/);
  const { world } = createScenario({ ...base, planetaries: [{ id: 'reduction', ports }] });
  expect(getPlanetaryState(world, 'reduction').mesh).toBeUndefined();
});
