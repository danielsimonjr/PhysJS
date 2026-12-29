# Four-wheel vehicle controller

Use [vehicle.json](../../examples/vehicle.json) to configure a four-wheel driveline with a rectangular wheel layout. The body frame has +Z forward and +Y up. The suspension anchors are at x = ±track/2, y = anchorY and z = ±wheelbase/2. Create a dynamic 3D chassis with finite principal moments to allow steering, pitch and roll. The controller applies forces to the existing rigid world.

```ts
import { readFileSync } from 'node:fs';
import { addBody, addCollider, applyVehicle, createVehicle, createWorld, step } from '@danielsimonjr/physjs';

const world = createWorld({ dims: 3 });
const road = addBody(world, { type: 'static', position: [0, -1, 0] });
addCollider(world, road, { density: 1, shape: { type: 'box', halfExtents: [100, 1, 100] } });
const car = addBody(world, {
  type: 'dynamic', mass: 1200, inertia: [800, 1500, 600], position: [0, 0.62, 0],
});
const vehicle = createVehicle(world, car, JSON.parse(readFileSync('examples/vehicle.json', 'utf8')));
const dt = 1 / 120;
for (let i = 0; i < 120; i++) {
  const report = applyVehicle(world, vehicle, { gear: 1, throttle: 0.6, brake: 0, steering: 0.2 }, dt);
  step(world, dt);
  if (i === 119) console.log(report.rpm, report.wheels[0]?.contact?.normalLoad);
}
```

Call `applyVehicle` once before each fixed step. Supply throttle and brake in [0,1], steering in [−1,1], and an integer gear. Select −1 for reverse, 0 for neutral or a one-based forward gear. Positive steering turns toward +X. Ackermann geometry gives the front inner wheel a sharper steering angle. Reports list front −X, front +X, rear −X and rear +X.

- Use metres for geometry, radians for `maxSteer`, N/m for `stiffness`, and N s/m for `damping` and `cornering`. Each wheel casts down the chassis −Y axis and applies a spring and damper, with linear lateral resistance and a combined Coulomb traction limit. An airborne wheel supplies no force. The road receives the opposite force when dynamic.
- Supply full-throttle shaft torque in N m at increasing rpm values in `torqueCurve`. The shaft speed estimate follows the weighted rolling speed at the wheel hubs, with the first rpm as the idle floor. Interpolation is linear with a fuel cutoff above the last sample. Gear and final-drive ratios multiply torque, followed by the efficiency and axle fractions. Set `frontDrive` to 0 for rear drive, 1 for front drive or an intermediate fraction for all-wheel drive.
- `maxBrakeTorque` is the total service brake torque in N m. `frontBrake` sets the front fraction. Braking opposes motion and tapers near zero speed. Small time steps improve suspension stability.

This controller uses a fixed torque split and an ideal transmission. It estimates rpm relative to the world and computes tyre forces relative to the hit body. It omits drivetrain inertia, independent wheel spin, clutch dynamics, static parking brakes and deformable tyre mechanics. The chassis still needs ordinary colliders for body impacts. A collider with `contributesMass: false` preserves the explicit chassis mass and inertia in this example.
