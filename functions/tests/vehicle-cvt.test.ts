import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import example from '../../examples/vehicle-cvt.json' with { type: 'json' };
import {
  advancePowertrain,
  applyVehicle,
  createMappedPowertrain,
  createVehicle,
  createWasmStepper,
  getVehicleState,
  loadScenario,
  previewPowertrain,
  restoreScenario,
  serializeScenario,
  setPowertrainState,
  snapshotScenario,
  step,
  type CVTTransmissionOptions,
  type CVTPowertrainOptions,
  type VehicleOptions,
  type LoadedScenario,
  type MappedPowertrainOptions,
} from '../src/index';

const sample = readFileSync(new URL('./fixtures/chrono-cvt.csv', import.meta.url), 'utf8')
  .trim()
  .split('\n')
  .slice(1)
  .map((s) => s.split(',').map(Number));
const rpm = 30 / Math.PI,
  dt = 0.005;
const { automatic, gears, reverseRatio, efficiency, torqueCurve } = example.controllers[0]!.options;
const custom = { automatic, gears, reverseRatio, efficiency, torqueCurve, finalDrive: 1 };
const stock: CVTPowertrainOptions = {
  ...custom,
  torqueCurve: [
    [0, 330],
    [10000 * rpm, 330],
  ],
  gears: [1 / 0.1708],
  reverseRatio: 1 / 0.1708,
  efficiency: 0.8,
  automatic: {
    closedThrottle: [
      [0, 0],
      [10000 * rpm, 0],
    ],
    cvt: { startSpeed: 500 / 21, endSpeed: 5000 / 21, endReduction: 1 / 1.5361 },
    maxPower: 110000,
  },
};
const mapped: CVTPowertrainOptions = {
  ...custom,
  torqueCurve: [
    [0, 95],
    [80 * rpm, 145],
    [240 * rpm, 165],
    [380 * rpm, 130],
    [480 * rpm, -5],
  ],
  automatic: {
    cvt: automatic.cvt,
    closedThrottle: [
      [0, 0],
      [40 * rpm, -4],
      [200 * rpm, -24],
      [480 * rpm, -80],
    ],
  },
};
const speeds = [
  0, 1, 10, 14.999, 15, 15.001, 30, 45, 60, 65, 95, 100, 130, 149.999, 150, 150.001, 180, 200, 240,
  320, 320.01, 360, 400, 800, -1, -20, -75, -225, -475, 0,
];
for (const [model, options] of [stock, custom, mapped].entries()) {
  it(
    'matches Chrono CVT selection, load reversal and continuous output with ' +
      ['HMMWV', 'power-limited', 'mapped'][model] +
      ' engine',
    () => {
      for (const run of [0, 1]) {
        let p = createMappedPowertrain(options);
        const native = sample.filter((row) => row[0] === model && row[1] === run);
        let speed = 0,
          theta = 0,
          index = 0;
        for (let i = 0; i < (run ? 620 : 120); i++) {
          const gear = run
            ? i < 438
              ? 'auto'
              : i < 470
                ? 0
                : -1
            : (['auto', 0, -1, 'auto'] as const)[Math.floor(i / 30)]!;
          const throttle = run
            ? i < 260
              ? 1
              : i < 360
                ? 0.4
                : i < 470
                  ? 0
                  : i < 560
                    ? 0.8
                    : 0
            : [0.5, 0, 1, 1][i % 4]!;
          const load = i < 220 ? 0 : i < 350 ? -40 : i < 510 ? -220 : 0;
          const input = { speed: run ? speed : speeds[i % 30]!, throttle, gear };
          const report = advancePowertrain(p, input, dt);
          if (run) {
            speed += (dt * (report.outputTorque + load)) / 1.4;
            theta += dt * speed;
          }
          const row = native[index];
          if (row?.[2] === i + 1) {
            expect(report.gear).toBe(row[6]!);
            expect(report.state.shaftSpeed).toBeCloseTo(row[7]!, 8);
            expect(report.rpm / rpm).toBeCloseTo(row[8]!, 8);
            expect(report.engineTorque).toBeCloseTo(row[9]!, 8);
            expect(report.outputTorque).toBeCloseTo(row[10]!, 8);
            if (run) {
              expect(speed).toBeCloseTo(row[12]!, 8);
              expect(theta).toBeCloseTo(row[13]!, 8);
            }
            index++;
          }
          if ([41, 112, 448, 557].includes(i)) {
            const state = JSON.parse(JSON.stringify(p.state));
            p = createMappedPowertrain(options);
            setPowertrainState(p, state);
          }
        }
        expect(index).toBe(run ? 26 : 35);
      }
    }
  );
}

it('interpolates reciprocal reductions at the gearbox and samples neutral and reverse speeds', () => {
  const p = createMappedPowertrain({ ...custom, finalDrive: 3 });
  const varied = advancePowertrain(p, { speed: 27.5, throttle: 1, gear: 'auto' }, dt);
  expect(varied.cvt).toEqual({ speed: 82.5, progress: 0.5, reduction: 2 });
  expect(varied.ratio).toBe(6);
  expect(varied.shifted).toBe(false);
  expect(varied.state.shaftSpeed).toBe(165);
  const neutral = advancePowertrain(p, { speed: -27.5, throttle: 0.5, gear: 0 }, dt);
  expect(neutral.ratio).toBe(0);
  expect(neutral.outputTorque).toBe(0);
  expect(neutral.state.shaftSpeed).toBe(165);
  expect(neutral.engineTorque).toBeCloseTo((0.5 * 24000) / 165, 11);
  const reverse = previewPowertrain(p, { speed: -27.5, throttle: 1, gear: -1 }, dt);
  expect(reverse.outputTorque).toBeCloseTo(-6 * 0.84 * neutral.engineTorque, 10);
  expect(reverse.state.shaftSpeed).toBe(165);
  expect(p.state).toBe(neutral.state);
  setPowertrainState(p, { ...p.state, shaftSpeed: 400 });
  expect(previewPowertrain(p, { speed: 0, throttle: 1, gear: 'auto' }, dt).engineTorque).toBe(0);
});

it('preserves a passive physical clutch during continuous variation in both drive directions', () => {
  for (const gear of [1, -1]) {
    const physical: CVTTransmissionOptions = { ...automatic, initialSpeed: 270, clutchTorque: 100 };
    const p = createMappedPowertrain({
      ...custom,
      automatic: physical,
      drivetrainInertia: 0.2,
      outputInertia: 1.4,
    });
    let speed = gear * 27;
    const ratios = new Set<number>();
    for (let i = 0; i < 90; i++) {
      const old = p.state.rotorSpeed!;
      const t = advancePowertrain(p, { speed, throttle: i < 60 ? 1 : 0, gear, clutch: 0.75 }, dt);
      const free = old + (t.engineTorque * dt) / 0.2;
      const end = speed + (t.outputTorque * dt) / 1.4;
      const defect =
        0.1 * (free * free - t.state.rotorSpeed! ** 2) + 0.7 * (speed * speed - end * end);
      expect(defect).toBeCloseTo(t.slipWork + t.gearLoss!, 8);
      expect(t.slipWork).toBeGreaterThanOrEqual(0);
      expect(t.gearLoss!).toBeGreaterThanOrEqual(0);
      expect(t.state.shaftSpeed).toBeCloseTo(t.ratio * speed, 10);
      ratios.add(t.ratio);
      speed = end;
    }
    expect(ratios.size).toBeGreaterThan(50);
  }
});

function car(scene: LoadedScenario) {
  const c = scene.controllers.get('road');
  if (c?.type !== 'wheeled') throw new Error('missing car');
  return c.vehicle;
}

it('restarts a loaded JSON and YAML CVT through variation, neutral and reverse on either rigid stepper', () => {
  const a = loadScenario(JSON.stringify(example), 'json');
  let b = loadScenario(serializeScenario(a.scenario, 'yaml'), 'yaml');
  const wasm = createWasmStepper();
  const v = car(a);
  let variation = 0;
  for (let i = 0; i < 36; i++) {
    const command = {
      gear: i < 24 ? ('auto' as const) : i < 28 ? 0 : -1,
      throttle: 0.95,
      brake: 0,
      steering: 0,
    };
    const report = applyVehicle(a.world, v, command, dt);
    expect(applyVehicle(b.world, car(b), command, dt)).toEqual(report);
    expect(report.wheels.every((w) => w.contact)).toBe(true);
    variation = Math.max(variation, report.powertrain!.cvt!.progress);
    step(a.world, dt);
    wasm(b.world, dt);
    if (i === 20 || i === 26 || i === 32) b = restoreScenario(snapshotScenario(b));
  }
  expect(variation).toBeGreaterThan(0);
  expect(getVehicleState(v).powertrain!.gear).toBe(-1);
  expect(snapshotScenario(a)).toEqual(snapshotScenario(b));
}, 30000);

it('rejects conflicting schedules and invalid CVT commands or states before changing history', () => {
  for (const cvt of [
    { startSpeed: -1 },
    { endSpeed: 15 },
    { endReduction: 0 },
    { endReduction: 5 },
  ]) {
    expect(() =>
      createMappedPowertrain({
        ...custom,
        automatic: { ...automatic, cvt: { ...automatic.cvt, ...cvt } },
      })
    ).toThrow();
  }
  expect(() => createMappedPowertrain({ ...custom, gears: [5, 2] })).toThrow();
  expect(() =>
    createMappedPowertrain({ ...custom, automatic: { ...automatic, maxPower: 0 } })
  ).toThrow();
  const conflicting = structuredClone(example);
  Object.assign(conflicting.controllers[0]!.options.automatic, { shiftBands: [[0, 5000]] });
  expect(() => loadScenario(JSON.stringify(conflicting), 'json')).toThrow();
  const p = createMappedPowertrain(custom);
  const old = p.state;
  expect(() => advancePowertrain(p, { gear: 2, throttle: 1, speed: 3 }, dt)).toThrow();
  expect(() => setPowertrainState(p, { ...old, gear: 0, shaftSpeed: -1 })).toThrow();
  expect(() =>
    advancePowertrain(p, { gear: 1, throttle: 1, speed: Number.MAX_VALUE }, dt)
  ).toThrow();
  expect(p.state).toBe(old);
});

it('retains the published shift band array on regular options and normalized CVT controllers', () => {
  function bands(v: VehicleOptions, p: MappedPowertrainOptions) {
    return [v.automatic?.shiftBands.length, p.automatic.shiftBands.length];
  }
  const prior = (
    v: Parameters<typeof createVehicle>[2],
    p: Parameters<typeof createMappedPowertrain>[0]
  ) => bands(v, p);
  const drive = createMappedPowertrain(custom);
  const v = car(loadScenario(JSON.stringify(example), 'json'));
  expect(prior(v.options, drive.options)).toEqual([0, 0]);
  expect(Object.isFrozen(drive.options.automatic.shiftBands)).toBe(true);
  expect(createMappedPowertrain(drive.options).options).toEqual(drive.options);
  const stepped = {
    ...drive.options,
    automatic: { closedThrottle: automatic.closedThrottle, shiftBands: [[0, 4000]] },
  };
  expect(prior({ ...v.options, automatic: stepped.automatic }, stepped)).toEqual([1, 1]);
});
