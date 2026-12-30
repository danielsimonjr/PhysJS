import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import document from '../../examples/vehicle-column.json' with { type: 'json' };
import {
  applyVehicle,
  createWasmStepper,
  getAngularVelocity,
  getLinearVelocity,
  getPosition,
  getRotation,
  getVehicleSteeringState,
  loadScenario,
  step,
} from '../src/index';

const data = readFileSync(new URL('./fixtures/chrono-drive.csv', import.meta.url), 'utf8')
  .trim()
  .split('\n');
const fields = data.shift()!.split(',');
const rows = data.map((r) => r.split(',').map(Number));
const corner = [0.0001, 0.003, 0.3, 2.5, 8.5];
const limits = [
  0.00005,
  0.000003,
  0.000007, // chassis position
  0.0007,
  0.00003,
  0.00007, // world velocity
  0.000055,
  0.00033, // heading, yaw rate
  0.000012,
  0.00033,
  0.00023, // rack, pinion, handwheel
  0.008,
  0.01,
  0.013, // driver, torsion bar and assist torque
  ...corner,
  ...corner,
  ...corner,
  ...corner,
];

for (const [assisted, hz] of [
  [false, 1000],
  [true, 1000],
  [true, 2000],
] as const) {
  it(
    'drives, steers and brakes the ' +
      (assisted ? 'assisted' : 'manual') +
      ' car against Chrono at ' +
      hz +
      ' Hz',
    () => {
      const doc = structuredClone(document);
      if (!assisted)
        Reflect.deleteProperty(doc.controllers[0]!.options.suspension.steering.column, 'assist');
      const { world, controllers } = loadScenario(JSON.stringify(doc), 'json');
      const controller = controllers.get('controller');
      if (controller?.type !== 'wheeled') throw Error('missing controller');
      const v = controller.vehicle;
      const advance = hz === 2000 ? createWasmStepper() : step;
      const scale = 0.02 / Math.abs(v.rack!.travel);
      const expected = rows.filter((r) => r[0] === +assisted && r[1] === hz);
      expect(expected).toHaveLength(26);
      let peakSpeed = 0;
      for (let j = 1; j <= hz / 2; j++) {
        const angle = j <= 0.15 * hz ? 0.65 : j <= 0.35 * hz ? -0.4 : 0;
        const result = applyVehicle(
          world,
          v,
          {
            gear: 1,
            throttle: j <= 0.2 * hz ? 0.75 : 0,
            brake: j > 0.35 * hz ? 0.6 : 0,
            steering: angle * scale,
          },
          1 / hz
        );
        advance(world, 1 / hz);
        const read = getVehicleSteeringState(world, v),
          c = read.column!;
        peakSpeed = Math.max(peakSpeed, Math.abs(read.pinionSpeed));
        const sample = expected[0];
        if (sample?.[2] !== j) continue;
        expected.shift();
        const q = getRotation(world, v.chassis);
        const yaw = Math.atan2(
          2 * (q[1]! * q[3]! + q[0]! * q[2]!),
          1 - 2 * (q[1]! ** 2 + q[2]! ** 2)
        );
        const actual = [
          ...getPosition(world, v.chassis),
          ...getLinearVelocity(world, v.chassis),
          yaw,
          getAngularVelocity(world, v.chassis)[1]!,
          read.position,
          read.pinionAngle,
          c.angle,
          c.driverTorque,
          c.barTorque,
          c.assistTorque,
          ...result.wheels.flatMap((wheel, i) => [
            i === 0 ? read.left.angle : i === 1 ? read.right.angle : wheel.steering,
            wheel.angularSpeed!,
            wheel.tire!.longitudinalForce,
            wheel.tire!.lateralForce,
            wheel.contact!.normalLoad,
          ]),
        ];
        expect(actual).toHaveLength(limits.length);
        for (const [index, value] of actual.entries()) {
          expect(
            Math.abs(value - sample[index + 3]!),
            fields[index + 3] + ' step ' + j
          ).toBeLessThan(limits[index]!);
        }
      }
      expect(expected).toHaveLength(0);
      // The native torque source and capped PhysJS speed motor share this range.
      expect(peakSpeed).toBeLessThan(25);
    },
    180000
  );
}
