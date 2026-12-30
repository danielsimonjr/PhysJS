import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  addBody,
  addClutch,
  getClutchState,
  setClutch,
  addJoint,
  applyTorque,
  checksum,
  createWorld,
  createWasmStepper,
  getAngularVelocity,
  getJointCoordinate,
  hydraulicMachineResponse,
  loadScenario,
  removeJoint,
  restoreScenario,
  serializeScenario,
  setBodyEnabled,
  setKinematicTarget,
  snapshotScenario,
  stepHydraulicNetwork,
  stepHydraulicWorld,
  stepScenarioHydraulics,
  type HydraulicMachine,
  type HydraulicRailDrive,
} from '../src/index';

const read = (f: string) => readFileSync(new URL(f, import.meta.url), 'utf8');
const yaml = read('../../examples/hydraulic-drive.yaml');
const rows = read('./fixtures/chrono-hydraulic-machine.csv')
  .trim()
  .split('\n')
  .slice(1)
  .map((s) => s.split(',').map(Number));
const wasm = createWasmStepper();
const dt = 0.001,
  C = 1.6e-12;
const rail: HydraulicRailDrive = {
  options: { supply: 12e6, tank: 1e5, volume: 0.0004, bulk: 2.5e8 },
  state: { spool: 0, pressure: 5.1e6 },
  command: 0,
};
const port = { displacement: 4e-6, leakage: 5e-12, damping: 0.02 };

it('conserves signed work across both directions of pressure and rotation, including neutral', () => {
  for (const setting of [-1, -0.1, 0, 0.5, 1])
    for (const speed of [-100, 0, 100])
      for (const pressure of [-3e6, 0, 5e6]) {
        const m = hydraulicMachineResponse({ ...port, setting }, speed, pressure);
        expect(m.flow).toBeCloseTo(
          port.displacement * setting * speed - port.leakage * pressure,
          15
        );
        expect(m.torque).toBeCloseTo(
          -port.displacement * setting * pressure - port.damping * speed,
          12
        );
        expect(m.dragPower).toBeGreaterThanOrEqual(0);
        expect(m.leakagePower).toBeGreaterThanOrEqual(0);
        expect(m.shaftPower).toBeCloseTo(m.hydraulicPower + m.dragPower + m.leakagePower, 10);
      }
});

it('solves the isolated rail leak and relief implicitly and includes its metered inlet', () => {
  const relief = { crackingPressure: 4e6, conductance: 3e-10 };
  const initial = { ...rail, options: { ...rail.options, relief } };
  const machine = { options: port, speed: 100 };
  const report = stepHydraulicNetwork([], [], dt, initial, [machine]).rail!;
  const p =
    (C * 5e6 + dt * (4e-4 + relief.conductance * 4e6)) /
    (C + dt * (relief.conductance + port.leakage));
  expect(report.next.pressure).toBeCloseTo(p + 1e5, 7);
  expect(report.reliefFlow).toBeGreaterThan(0);
  expect(report.demandFlows).toEqual([]);
  expect(report.machineFlow).toBe(report.machines![0]!.flow);
  for (const command of [-1, 1]) {
    const r = stepHydraulicNetwork([], [], dt, { ...initial, command }, [machine]).rail!;
    expect(command * r.flow).toBeGreaterThan(0);
    expect((C * (r.next.pressure - 5.1e6)) / dt).toBeCloseTo(
      r.flow + r.machineFlow! - r.reliefFlow,
      14
    );
  }
  expect(initial.state.pressure).toBe(5.1e6);
});

it('replays a Chrono planetary and spring hydraulic analogue with neutral, reversal, leakage and load changes', () => {
  const original = loadScenario(yaml, 'yaml');
  const s = loadScenario(serializeScenario(original.scenario));
  expect(s.scenario).toEqual(original.scenario);
  expect(rows).toHaveLength(153);
  const control = rows.filter((r) => r[0] === 2 && r[1] === 1000);
  let replay;
  for (let i = 0; i < 48; i++) {
    const left = i < 24 ? 32 : 4,
      right = i < 32 ? -12 : 18;
    const machineSettings = {
      pump: i < 16 ? 1 : i < 24 ? 0 : i < 36 ? -0.5 : 0.75,
      motor: i < 32 ? -1 : -0.5,
    };
    const old = getJointCoordinate(s.world, s.joints.get('inputPort')!).speed;
    const oldB = getJointCoordinate(s.world, s.joints.get('outputPort')!).speed;
    const p0 = s.hydraulicRail!.state.pressure - 1e5;
    if (i === 36) replay = restoreScenario(snapshotScenario(s));
    for (const target of replay ? [s, replay] : [s]) {
      applyTorque(target.world, target.bodies.get('input')!, [left]);
      applyTorque(target.world, target.bodies.get('output')!, [right]);
    }
    const opts = { railCommand: 0, machineSettings };
    const out = stepScenarioHydraulics(s, {}, dt, opts);
    if (replay)
      expect(stepScenarioHydraulics(replay, {}, dt, { ...opts, advance: wasm })).toEqual(out);
    expect(out.torqueResidual!).toBeLessThanOrEqual(1e-9);
    const a = out.machines!.get('pump')!,
      b = out.machines!.get('motor')!;
    const p = out.rail!.next.pressure - 1e5;
    const change =
      0.03 * a.speed * (a.speed - old) + 0.05 * b.speed * (b.speed - oldB) + C * p * (p - p0);
    const external = left * a.speed + right * b.speed;
    const lost = a.leakagePower + a.dragPower + b.leakagePower + b.dragPower;
    expect(Math.abs(dt * (external - lost) - change)).toBeLessThan(1e-9);
    const sample = control.find((r) => r[2] === i + 1);
    if (!sample) continue;
    const values = [
      getJointCoordinate(s.world, s.joints.get('inputPort')!).position,
      getJointCoordinate(s.world, s.joints.get('outputPort')!).position,
      a.speed,
      b.speed,
      p + 1e5,
      a.speed * a.displacement + b.speed * b.displacement,
      a.leakageFlow + b.leakageFlow,
      a.appliedTorque,
      b.appliedTorque,
      -a.displacement * p,
      -b.displacement * p,
    ];
    const bounds = [1e-8, 1e-8, 1e-6, 1e-6, 0.01, 1e-11, 1e-11, 1e-6, 1e-6, 1e-6, 1e-6];
    values.forEach((v, j) => expect(Math.abs(v - sample[j + 3]!)).toBeLessThan(bounds[j]!));
  }
  expect(snapshotScenario(s)).toEqual(snapshotScenario(replay!));
}, 30000);

it('transmits the full pressure reaction to a moving 3D housing and conserves angular momentum', () => {
  const w = createWorld({ dims: 3, gravity: [0, 0, 0] });
  const bodyA = addBody(w, {
    type: 'dynamic',
    mass: 1,
    inertia: [0.4, 0.4, 0.4],
    angularVelocity: [0, 10, 0],
  });
  const bodyB = addBody(w, {
    type: 'dynamic',
    mass: 1,
    inertia: [0.1, 0.1, 0.1],
    angularVelocity: [0, 100, 0],
  });
  const shaft = addJoint(w, {
    bodyA,
    bodyB,
    type: 'hinge',
    anchorA: [0, 0, 0],
    axis: [0, 1, 0],
    continuousAngle: true,
  });
  const machine: HydraulicMachine = { shaft, options: port };
  const m = stepHydraulicWorld(w, [], dt, { rail, machines: [machine], advance: wasm })
    .machines![0]!;
  const a = getAngularVelocity(w, bodyA)[1]!,
    b = getAngularVelocity(w, bodyB)[1]!;
  expect(0.4 * a + 0.1 * b).toBeCloseTo(14, 12);
  expect(0.4 * (a - 10)).toBeCloseTo(-dt * m.appliedTorque, 12);
  expect(0.1 * (b - 100)).toBeCloseTo(dt * m.appliedTorque, 12);
  expect(m.torqueOnB[1]).toBeLessThan(-20);
  expect(m.speed).toBeCloseTo(b - a, 12);
  expect(m.flow).toBeCloseTo(port.displacement * (b - a) - port.leakage * m.pressureDrop, 14);
});

it('uses a prescribed angular target for delivered volume and rejects ambiguous shaft travel atomically', () => {
  const w = createWorld({ dims: 2, gravity: [0, 0] });
  const bodyA = addBody(w, { type: 'static' });
  const bodyB = addBody(w, { type: 'kinematic-position' });
  const shaft = addJoint(w, {
    bodyA,
    bodyB,
    type: 'revolute',
    anchorA: [0, 0],
    continuousAngle: true,
  });
  const machines = [{ shaft, options: { displacement: 4e-6 } }];
  setKinematicTarget(w, bodyB, [0, 0], [Math.PI]);
  const mark = checksum(w);
  expect(() => stepHydraulicWorld(w, [], dt, { rail, machines })).toThrow(/travel/);
  expect(checksum(w)).toBe(mark);
  expect(w.targets!.has(bodyB)).toBe(true);
  setKinematicTarget(w, bodyB, [0, 0], [0.1]);
  const out = stepHydraulicWorld(w, [], dt, { rail, machines });
  expect(out.machines![0]!.speed).toBeCloseTo(100, 10);
  expect(out.machines![0]!.terminalSpeed).toBe(0);
  expect(out.rail!.next.pressure).toBeCloseTo(5.1e6 + (4e-6 * 0.1) / C, 7);
});

it('couples rotor speed to a loaded pair of linked cylinders and rail relief in the same step', () => {
  const spec = JSON.parse(read('../../examples/hydraulic-rail.json'));
  spec.assets.push({
    id: 'rotor',
    body: { type: 'dynamic', mass: 1, inertia: [0.03, 0.03, 0.03] },
  });
  spec.instances.push({ id: 'rotor', asset: 'rotor', angularVelocity: [300, 0, 0] });
  spec.joints.push({
    id: 'bearing',
    type: 'hinge',
    anchorA: [0, 0, 0],
    bodyA: 'frame',
    bodyB: 'rotor',
    axis: [1, 0, 0],
  });
  spec.hydraulicMachines = [{ id: 'pump', shaft: 'bearing', options: port }];
  const scene = loadScenario(JSON.stringify(spec));
  const out = stepScenarioHydraulics(scene, { L: 0.8, R: -0.2 }, dt, { railCommand: 0 });
  const pump = out.machines!.get('pump')!,
    r = out.rail!;
  expect(r.demand).toBeGreaterThan(0);
  expect(r.reliefFlow).toBeGreaterThan(0);
  expect(out.links).toHaveLength(1);
  expect(out.residual).toBeLessThan(1e-7);
  expect((C * (r.next.pressure - 8e6)) / dt).toBeCloseTo(pump.flow - r.demand - r.reliefFlow, 13);
  expect(0.03 * (pump.speed - 300)).toBeCloseTo(dt * pump.torque, 10);
  expect(pump.pressureDrop).toBeCloseTo(r.next.pressure - 1e5, 8);
});

it('takes up a clutch brake load at stall and drives the released shaft from the same rail', () => {
  const s = loadScenario(yaml, 'yaml');
  const output = s.joints.get('outputPort')!;
  addClutch(s.world, { id: 'brake', ports: [output, { fixed: true }], torqueLimit: 100 });
  const run = () => stepScenarioHydraulics(s, {}, dt, { railCommand: 0 }).machines!.get('motor')!;
  const hold = run(),
    brake = getClutchState(s.world, 'brake');
  expect(brake.status).toBe('locked');
  expect(hold.speed).toBeCloseTo(0, 13);
  expect(hold.appliedTorque).toBeGreaterThan(30);
  expect(hold.appliedTorque).toBeCloseTo(-brake.torques[0]!, 10);
  expect(hold.flow).toBeCloseTo(-hold.leakageFlow, 14);
  setClutch(s.world, 'brake', { modulation: 0 });
  const motor = run();
  expect(motor.speed).toBeGreaterThan(0);
  expect(motor.speed * 0.05).toBeCloseTo(dt * motor.appliedTorque, 11);
  expect(motor.shaftPower).toBeLessThan(0);
});

it('rejects stale shafts, invalid overrides and loss coefficients before committing any load or pressure', () => {
  const scene = loadScenario(yaml, 'yaml');
  const spec = scene.scenario;
  const m = spec.hydraulicMachines![0]!;
  for (const options of [
    { ...port, setting: -2 },
    { ...port, damping: -1 },
    { ...port, leakage: -1 },
    { ...port, displacement: 0 },
    { ...port, drift: 1 },
  ])
    expect(() =>
      loadScenario(JSON.stringify({ ...spec, hydraulicMachines: [{ ...m, options }] }))
    ).toThrow();
  for (const bad of [
    { ...spec, hydraulicMachines: [m, m] },
    { ...spec, hydraulicMachines: [{ ...m, shaft: 'unknown' }] },
    { ...spec, hydraulicRail: undefined },
    { ...spec, hydraulicRail: { state: rail.state, options: { volume: 0.1 } } },
  ]) {
    expect(() => loadScenario(JSON.stringify(bad))).toThrow();
  }
  expect(() => stepHydraulicNetwork([], [], dt, undefined, [{ options: port, speed: 0 }])).toThrow(
    /rail/
  );
  const body = scene.bodies.get('input')!;
  applyTorque(scene.world, body, [8]);
  const mark = snapshotScenario(scene);
  const run = (opts = {}) => stepScenarioHydraulics(scene, {}, dt, { railCommand: 0, ...opts });
  for (const machineSettings of [{ error: 1 }, { pump: 1.1 }, { motor: NaN }])
    expect(() => run({ machineSettings })).toThrow();
  expect(() => run({ torqueTolerance: 1e-16, maxIterations: 1 })).toThrow();
  expect(snapshotScenario(scene)).toEqual(mark);
  setBodyEnabled(scene.world, body, false);
  expect(() => run()).toThrow(/disabled/);
  setBodyEnabled(scene.world, body, true);
  removeJoint(scene.world, scene.joints.get(m.shaft)!);
  expect(() => run()).toThrow(/shaft/);
  expect(() => snapshotScenario(scene)).toThrow();
});
