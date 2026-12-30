import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import document from '../../examples/vehicle-steering.json' with { type: 'json' };
import {
  createWorld,
  addBody,
  setAxisLocks,
  createVehicle,
  createWasmStepper,
  setBodyEnabled,
  getVehicleSteeringState,
  setVehicleSteering,
  getPosition,
  getLinearVelocity,
  applyForce,
  applyTorque,
  step,
  type VehicleOptions,
  type VehicleSuspensionOptions,
  type VehicleStrut,
} from '../src/index';
const options = {
  ...(document.controllers[0]!.options as unknown as VehicleOptions),
  stiffness: 30000,
  damping: 1800,
};
const control = {
  span: 0.8,
  mount: [0, -0.15],
  arm: [-0.055, 0, -0.15],
  pinionRadius: 0.02,
  mass: 8,
  inertia: [0.1, 0.45, 0.45],
  stiffness: 36000,
  damping: 2300,
  maxForce: 5000,
};
const offset = { ...control, kingpin: [-0.03, 0.025], toe: 0.01 };
const strut = {
  unsprungMass: 40,
  inertia: [2, 1.5, 1.2],
  initialLength: 0.3,
  limits: [0.12, 0.48],
};
const arm = { span: 0.4, mass: 4, inertia: [0.02, 0.08, 0.08] };
const wishbone = { upper: arm, lower: arm, height: 0.32 };
const mass = { type: 'dynamic', mass: 1200, inertia: [800, 1500, 600] } as const;
const zero = [0, 0, 0];
const wasm = createWasmStepper();
function members(s: VehicleStrut) {
  return [s.body, ...(s.wishbone ? [s.wishbone.upper.body, s.wishbone.lower.body] : [])];
}
function bench(suspension: VehicleSuspensionOptions, iterations = 48) {
  const w = createWorld({ dims: 3, gravity: zero, solver: { iterations } });
  const c = addBody(w, { ...mass, position: [0, 0.3, -1.3] });
  setAxisLocks(w, c, { translation: [true, true, true], rotation: true });
  const v = createVehicle(w, c, { ...options, restLength: 0.3, suspension });
  return { w, v, c };
}
const rows = readFileSync(new URL('./fixtures/chrono-steering.csv', import.meta.url), 'utf8')
  .trim()
  .split('\n')
  .slice(1)
  .map((row) => row.split(',').map(Number));
for (const [mode, label] of ['rack reversal', 'external torque feedback', 'bump steer'].entries())
  for (const hz of [1000, 2000])
    it(
      'measures ' + label + ' against native Chrono at ' + hz + ' Hz',
      () => {
        const spec = {
          ...strut,
          steering: mode === 1 ? offset : control,
          ...(mode === 2 && { wishbone }),
        };
        const { w, v } = bench(spec);
        const rack = v.rack!;
        const targets = v.struts!.slice(0, 2);
        for (const s of v.struts!.slice(2)) for (const b of members(s)) setBodyEnabled(w, b, false);
        const advance = hz === 1000 ? step : wasm;
        const data = rows.filter((r) => r[0] === mode && r[1] === hz);
        expect(data).toHaveLength(16);
        const k = 1000 / hz;
        const corner = [
          1.4e-6,
          2.8e-6,
          1.4e-6,
          2e-5,
          0.0011,
          ...(mode === 2 ? [10, 1.2, 0.3] : [0.5, 0.00001, 0.25]),
        ];
        const limits = [2.4e-6 * k, 0.00014 * k, 0.33 * k, ...corner, ...corner];
        for (let i = 1; i <= hz * 0.3; i++) {
          const target = mode === 1 ? 0 : i <= hz * 0.1 ? -0.04 : i <= hz * 0.2 ? 0.018 : 0;
          setVehicleSteering(w, v, target / rack.travel);
          if (mode === 1 && i <= hz * 0.1) applyForce(w, targets[1]!.body, [1400, 0, -800]);
          else if (mode === 1 && i <= hz * 0.2) applyTorque(w, targets[0]!.body, [0, 25, 0]);
          if (mode === 2 && i <= hz * 0.1) applyForce(w, targets[1]!.body, [0, 1500, 0]);
          const before = getLinearVelocity(w, rack.body);
          advance(w, 1 / hz);
          const sample = data.find((r) => r[2] === i);
          if (!sample) continue;
          const s = getVehicleSteeringState(w, v);
          const actual = [
            s.position,
            s.speed,
            s.force,
            ...targets.flatMap((h, k) => {
              const rod = k ? s.right : s.left;
              expect(Math.abs(rod.error)).toBeLessThan(1.5e-6);
              return [...getPosition(w, h.body), rod.angle, rod.speed, ...rod.force];
            }),
          ];

          expect(s.force + s.tieForce + s.stopForce).toBeCloseTo(
            8 * hz * (s.speed - before[0]!),
            7
          );
          expect(s.pinionSpeed * s.pinionTorque).toBeCloseTo(s.force * s.speed, 9);
          expect(s.target).toBeCloseTo(target, 12);
          for (const [k, x] of actual.entries())
            expect(Math.abs(x - sample[k + 3]!)).toBeLessThan(limits[k]!);
        }
      },
      180000
    );

it('refines the first-step wishbone steering reactions independently of step size', () => {
  const [left48, left96, left160] = [48, 96, 160].map((iterations) => {
    const { w, v } = bench({ ...strut, steering: control, wishbone }, iterations);
    setVehicleSteering(w, v, -0.04 / v.rack!.travel);
    applyForce(w, v.struts![1]!.body, [0, 1500, 0]);
    step(w, 0.001);
    const ref = rows.find((a) => a[0] === 2 && a[1] === 1000 && a[2] === 1)!;
    return Math.abs(getVehicleSteeringState(w, v).left.force[0]! - ref[11]!);
  }) as [number, number, number];
  expect(left48).toBeLessThan(9.5);
  expect(left96).toBeLessThan(0.1 * left48);
  expect(left160).toBeLessThan(0.1 * left96);
  expect(left160).toBeLessThan(0.057);
});
