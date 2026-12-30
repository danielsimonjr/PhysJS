import { quaternionConjugate, quaternionRotate } from '@danielsimonjr/mathts-functions';
import { expect, it } from 'bun:test';
import sample from '../../examples/shell-tire.json' with { type: 'json' };
import {
  createWorld,
  addBody,
  addCollider,
  createShellTire,
  applyShellTire,
  getShellTireState,
  setShellTireState,
  checksum,
  getPosition,
  getLinearVelocity,
  getAngularVelocity,
  getMass,
  loadScenario,
  restoreScenario,
  serializeScenario,
  snapshotScenario,
  step,
  setBodyEnabled,
  removeBody,
  setKinematicTarget,
  type LoadedScenario,
  type BodyHandle,
  type ShellTire,
  type World,
} from '../src/index';

const dt = 0.0005,
  zero = [0, 0, 0];
const options = { ...sample.shellTires[0]!.options, widthSegments: 2, pressure: 0 };
const contact = { ...options.contact, samples: 2, stiffness: 75000, damping: 55 };
const cross = (x: readonly number[], y: readonly number[]) =>
  [0, 1, 2].map((k) => x[(k + 1) % 3]! * y[(k + 2) % 3]! - x[(k + 2) % 3]! * y[(k + 1) % 3]!);

function momentum(world: World, tire: ShellTire, plate: BodyHandle) {
  const sum = new Float64Array(6);
  function part(
    m: number,
    j: number | number[],
    p: readonly number[],
    v: readonly number[],
    w: readonly number[]
  ) {
    const L = cross(p, v);
    for (let i = 0; i < 3; i++) {
      sum[i]! += m * v[i]!;
      sum[3 + i]! += m * L[i]! + (typeof j === 'number' ? j * w[i]! : j[i]!);
    }
  }
  for (const b of [plate, tire.rim])
    part(
      getMass(world, b),
      b === plate ? 60 : 1.2,
      getPosition(world, b),
      getLinearVelocity(world, b),
      getAngularVelocity(world, b)
    );
  const { state, reference } = tire;
  for (let i = 0; i < state.positions.length / 3; i++) {
    const q = state.rotations.slice(4 * i, 4 * i + 4);
    const u = quaternionRotate(
      quaternionConjugate(q),
      state.velocities.slice(6 * i + 3, 6 * i + 6)
    );
    const [A, B, C] = reference.mass.slice(6 * i + 3, 6 * i + 6);
    const [P, Q, R] = reference.rotaryProducts!.slice(3 * i, 3 * i + 3);
    const tensor = [
      [A, P, R],
      [P, B, Q],
      [R, Q, C],
    ];
    const spin = quaternionRotate(
      q,
      tensor.map((row) => u.reduce((sum, x, k) => sum + x * row[k]!, 0))
    );
    part(
      reference.mass[6 * i]!,
      spin,
      state.positions.slice(3 * i, 3 * i + 3),
      state.velocities.slice(6 * i, 6 * i + 3),
      state.velocities.slice(6 * i + 3, 6 * i + 6)
    );
  }
  return sum;
}

function rig(spin: number, mirrored = false) {
  const world = createWorld({ dims: 3, gravity: zero });
  const q = Math.PI / 16;
  const rotation = mirrored ? [0, 0, 1, 0] : [Math.cos(q), Math.sin(q), 0, 0];
  const rim = addBody(world, {
    type: 'dynamic',
    mass: 20,
    inertia: [1.2, 1.2, 1.2],
    angularVelocity: [spin, 0, 0],
    rotation,
    position: [0, 0.322, 0],
  });
  const road = addBody(world, {
    type: 'dynamic',
    mass: 100,
    inertia: [60, 60, 60],
    position: [0, -0.02, 0],
    linearVelocity: [0.15, 0, 0],
  });
  addCollider(world, road, {
    shape: { type: 'box', halfExtents: [1.5, 0.02, 1.5] },
    density: 1,
    contributesMass: false,
    friction: 0.6,
  });
  const tire = createShellTire(world, rim, { ...options, contact });
  return { world, rim, tire, road };
}

it('resolves the curved tread between nodes, including lateral slip and a conservative moving road reaction', () => {
  const { world, rim, tire, road } = rig(3);
  const before = momentum(world, tire, road);
  const read = applyShellTire(world, tire, dt);
  expect(read.contacts).toHaveLength(1);
  const hit = read.contacts[0]!;
  expect(hit.fraction).toBe(0.5);
  expect(hit.node).toBe(19);
  expect(hit.nextNode).toBe(22);
  expect(hit.depth).toBeCloseTo(0.004, 12);
  expect(hit.normalForce).toBeCloseTo(150, 9);
  expect(hit.slip[0]).toBeCloseTo(-0.15, 10);
  expect(hit.slip[2]).toBeCloseTo(-0.966, 10);
  expect(hit.force[2]).toBeGreaterThan(80);
  expect(Math.hypot(hit.force[0]!, hit.force[2]!)).toBeLessThan(0.6 * 150);
  expect(hit.slipPower).toBeCloseTo(-hit.force.reduce((s, x, i) => s + x * hit.slip[i]!, 0), 9);
  step(world, dt);
  expect(getLinearVelocity(world, road)[2]).toBeCloseTo((-dt * hit.force[2]!) / 100, 12);
  expect(getAngularVelocity(world, rim)[0]).toBeLessThan(3);
  for (const [i, x] of momentum(world, tire, road).entries()) expect(x).toBeCloseTo(before[i]!, 9);
}, 60000);

it('keeps the physical tread direction for a mirrored mount and reverses traction with spin', () => {
  for (const spin of [-3, 3]) {
    const { world, tire } = rig(spin, true);
    const r = applyShellTire(world, tire, dt);
    const patch = r.contacts[0]!;
    expect(patch.force[2]! * Math.sign(spin)).toBeGreaterThan(80);
    expect(r.torque[0]! * Math.sign(spin)).toBeLessThan(0);
    expect(r.force[1]).toBeGreaterThan(0);
  }
}, 60000);

it('supports unchanged rotation phase through a moving bead target past a half turn', () => {
  const world = createWorld({ dims: 3, gravity: zero });
  const rotation = (angle: number) => [Math.cos(angle / 2), Math.sin(angle / 2), 0, 0];
  const rim = addBody(world, { type: 'kinematic-position', rotation: rotation(Math.PI - 0.001) });
  const tire = createShellTire(world, rim, options);
  setKinematicTarget(world, rim, [0.001, 0, 0], rotation(Math.PI + 0.001));
  applyShellTire(world, tire, dt);
  step(world, dt);
  expect(tire.state.velocities[0]).toBeCloseTo(2, 10);
  expect(tire.state.velocities[3]).toBeCloseTo(4, 9);
  expect(tire.state.positions[0]).toBeCloseTo(-0.119, 10);
  expect(tire.state.rotations[0]).toBeCloseTo(rotation(Math.PI + 0.001)[0]!, 10);
  expect(tire.state.positions[2]).toBeCloseTo(-0.2 * Math.cos(0.001), 10);
}, 60000);

it('keeps road loads and tire states unchanged when the shell cannot advance', () => {
  const { world, tire, rim, road } = rig(3);
  const before = checksum(world),
    state = getShellTireState(tire);
  for (const invalid of [
    { solver: { maxIterations: 1, absoluteTolerance: 0, relativeTolerance: 0 }, pressure: 100000 },
    { pressure: -1 },
    { loads: [{ node: 24, force: zero }] },
    { loads: [{ node: 1, force: [NaN, 0, 0] }] },
  ])
    expect(() => applyShellTire(world, tire, dt, invalid)).toThrow();
  const bad = [...state.rotations];
  bad[0] = 3;
  expect(() => setShellTireState(tire, { ...state, rotations: bad })).toThrow(/unit/);
  expect(getShellTireState(tire)).toEqual(state);
  expect(checksum(world)).toBe(before);
  setBodyEnabled(world, rim, false);
  expect(() => applyShellTire(world, tire, dt)).toThrow(/enabled/);
  setBodyEnabled(world, rim, true);
  expect(applyShellTire(world, tire, dt, { terrain: [] }).contacts).toHaveLength(0);
  step(world, dt);
  expect(getLinearVelocity(world, road)).toEqual([0.15, 0, 0]);
  removeBody(world, rim);
  expect(() => applyShellTire(world, tire, dt)).toThrow();
}, 60000);

it('rejects bad topology, materials, pads and rim references', () => {
  const world = createWorld({ dims: 3 });
  const rim = addBody(world, { type: 'static' });
  for (const wrong of [
    { height: 0 },
    { rimRadius: 0 },
    { thickness: 0.24 },
    { poisson: 0.5 },
    { young: 0 },
    { density: -1 },
    { segments: 3 },
    { segments: 4.5 },
    { widthSegments: 1 },
    { contact: { ...contact, samples: 0 } },
    { contact: { ...contact, friction: -1 } },
    { contact: { ...contact, slipSpeed: 0 } },
    { pressureDistribution: 'invalid' as 'consistent' },
    { extra: true },
  ])
    expect(() => createShellTire(world, rim, { ...options, ...wrong })).toThrow();
  const entry = sample.shellTires[0]!;
  for (const invalid of [
    [entry, entry],
    [{ ...entry, rim: 'ghost' }],
    [{ ...entry, extra: true }],
  ]) {
    expect(() =>
      loadScenario(JSON.stringify({ ...sample, shellTires: invalid }), 'json')
    ).toThrow();
  }
  const { shellTires: _, ...plain } = sample;
  const old = loadScenario(JSON.stringify(plain), 'json');
  const restored = restoreScenario(snapshotScenario(old));
  expect(restored.shellTires.size).toBe(0);
  expect<object>(restored.scenario).toEqual(plain);
});

it('restarts a driven tire, inflation and dynamic platform exactly from JSON and YAML', () => {
  const a = loadScenario(JSON.stringify(sample), 'json');
  const b = loadScenario(serializeScenario(a.scenario, 'yaml'), 'yaml');
  function run(scene: LoadedScenario) {
    const tire = scene.shellTires.get('tread')!;
    const result = applyShellTire(scene.world, tire, dt);
    step(scene.world, dt);
    return [result, getShellTireState(tire), checksum(scene.world)] as const;
  }
  const initial = run(a);
  expect(initial).toEqual(run(b));
  expect(initial[0].contacts).toHaveLength(3);
  expect(initial[0].force[1]).toBeCloseTo(188.47622, 4);
  expect(initial[0].torque[0]).toBeCloseTo(-31.68033, 4);
  const restored = restoreScenario(snapshotScenario(a));
  expect(run(restored)).toEqual(run(a));
  expect(a.shellTires.get('tread')!.state.positions).not.toBe(
    restored.shellTires.get('tread')!.state.positions
  );
  removeBody(a.world, a.bodies.get('rim')!);
  expect(() => snapshotScenario(a)).toThrow();
}, 120000);
