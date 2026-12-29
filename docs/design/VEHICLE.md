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

Skip `applyVehicle` and `applyRayWheel` while the [chassis is paused](MOTION.md#pausing-a-body). Both throw a `RangeError` before updating wheel state or applying forces to either body. You can still configure the vehicle, edit its wheel state and preview contacts.

For a single wheel on an enabled chassis, `previewRayWheel(world, chassis, wheel)` returns the same contact as `applyRayWheel` without waking bodies or adding forces. Both return `undefined` when unsupported. For a complete vehicle, `applyVehicle` checks the four wheel loads and all dynamic road reactions against the forces and torques already queued on the bodies. A non-finite result leaves the world and wheel state unchanged.

## Default rolling model

- Use metres for geometry, radians for `maxSteer`, N/m for `stiffness`, and N s/m for `damping` and `cornering`. Each wheel casts down the chassis −Y axis and applies a spring and damper, with linear lateral resistance and a combined Coulomb traction limit. An airborne wheel supplies no force. The road receives the opposite force when dynamic.
- Supply full-throttle shaft torque in N m at increasing rpm values in `torqueCurve`. The shaft speed estimate follows the weighted rolling speed at the wheel hubs, with the first rpm as the idle floor. Interpolation is linear with a fuel cutoff above the last sample. Gear and final-drive ratios multiply torque, followed by the efficiency and axle fractions. Set `frontDrive` to 0 for rear drive, 1 for front drive or an intermediate fraction for all-wheel drive.
- `maxBrakeTorque` is the total service brake torque in N m. `frontBrake` sets the front fraction. Braking opposes motion and tapers near zero speed. Small time steps improve suspension stability.

The default controller is stateless. It assumes ideal rolling and a fixed torque split. The chassis still needs ordinary colliders for body impacts. A collider with `contributesMass: false` preserves the explicit chassis mass and inertia in this example.

## Wheel spin and combined slip

Use [vehicle-fiala.json](../../examples/vehicle-fiala.json) or [vehicle-pacejka.json](../../examples/vehicle-pacejka.json) in the example above to give each wheel an independent spin rate and angle. Add `tire` and a positive `wheelInertia` in kg m² to enable this mode. The tyre's `lateralStiffness` replaces the default controller's `cornering` damping. Friction, steering geometry, suspension and input controls keep the same units.

| Quantity | Meaning |
| --- | --- |
| `wheelInertia` | Inertia of one wheel about its spin axis, in kg m² |
| `drivetrainInertia` | Optional inertia on the input side of the gearbox, in kg m². Defaults to zero. |
| `frictionRule` | Optional [material combination rule](COLLIDERS.md) for the tyre and road friction coefficients. A road collider can also select the rule with `combine.friction`. The higher-priority rule applies. With neither set, only the vehicle's `friction` is used. |
| `tire.longitudinalStiffness` | Positive driving force gradient at zero slip, N per unit slip ratio |
| `tire.lateralStiffness` | Positive magnitude of the force gradient at zero slip angle, N/rad |
| `tire.slipSpeed` | Minimum slip denominator in m/s. Defaults to 0.5 and keeps the force law finite at rest. |
| `tire.rollingResistance` | Optional coefficient of rolling resistance. Its torque opposes spin and is bounded by coefficient × normal load × radius. |

The shaft speed follows the torque-weighted mean wheel rate multiplied by the signed gear and final-drive ratio. Reported rpm uses its magnitude and the engine's idle floor. For a wheel receiving fraction `s` of the drive torque at ratio `g`, the effective inertia is `wheelInertia + s × g² × drivetrainInertia`. This distributes shaft inertia across the driven wheels. Neutral disconnects that inertia. Brakes can lock a wheel, and wheels retain spin when airborne. Dynamic roads receive the opposite patch force and contact couple. The chassis also reacts to changes in wheel spin.

The controller solves for the next wheel rate and tyre forces together using backward Euler and bounded scalar searches. Each patch estimates relative tangential acceleration using one quarter of chassis mass and the same fraction of dynamic road mass. The rigid solver then integrates the actual chassis and road forces. This approximation omits coupling between patches during the tyre solve. Start with 1/120 s steps, then refine the timestep to check suspension and slip convergence.

### Tyre models

The tyre frame uses forward speed `u`, rightward speed `v`, rolling radius `R`, and spin `ω` in rad/s. Speeds are measured relative to the road at the contact, including tangential conveyor motion. With `d = max(abs(u), slipSpeed)`, longitudinal slip is `(Rω − u) / d` and slip angle is `atan2(v, d)`. The two tangential forces share a single friction circle, so cornering reduces available braking and acceleration. The aligning moment follows the same reduction.

- `model: 'fiala'` uses a linear longitudinal branch up to half the grip limit, followed by a saturating branch. The lateral brush law uses the fraction of the contact patch still adhering to the road. Optional `width` in metres sets the aligning moment. `slidingFraction` in [0, 1] reduces grip as combined slip increases to one. The defaults are zero width and constant grip.
- `model: 'pacejka'` uses the simplified Magic Formula `D sin(C atan(Bs − E(Bs − atan(Bs))))` for each pure-slip curve. Its peak `D` equals friction times normal load and `B` is chosen to match the specified initial stiffness. `longitudinalShape` and `lateralShape` set C in (0, 2] and default to 1.65 and 1.3. `longitudinalCurvature` and `lateralCurvature` set E ≤ 1 and default to 0.97 and 0.9. Optional `trail` sets the small-slip pneumatic trail in metres. Trail tapers to zero near lateral saturation.

Use `evaluateTire` to evaluate a steady-state point independently. The following tyre has 1% longitudinal slip and produces 800 N of driving force.

```ts
import { evaluateTire } from '@danielsimonjr/physjs';

const force = evaluateTire(
  { model: 'fiala', longitudinalStiffness: 80000, lateralStiffness: 60000 },
  {
    normalLoad: 4000, friction: 1, radius: 0.5,
    longitudinalSpeed: 10, lateralSpeed: 0, angularSpeed: 20.2,
  }
);
console.log(force.longitudinalForce);
```

### Telemetry and restart

Each wheel reports `angularSpeed` in rad/s, accumulated `angle` in radians, and signed `brakeTorque` and `rollingTorque` in N m. While in contact, `wheel.tire` reports slip ratio, slip angle, longitudinal and lateral forces in N, aligning moment in N m, and grip utilization in [0, 1]. `wheel.contact.force` includes suspension and both tyre forces in world coordinates.

Wheel speeds initialize from the forward hub velocities. To reproduce an inertial controller's trajectory, save and restore its state alongside the world. The two four-element arrays use the same order as the telemetry.

```ts
import { getVehicleState, setVehicleState, snapshot, restore } from '@danielsimonjr/physjs';

const checkpoint = { world: snapshot(world), wheels: getVehicleState(vehicle) };
// Advance the simulation, then rewind both states.
restore(world, checkpoint.world);
setVehicleState(vehicle, checkpoint.wheels);
```

These are steady-state force laws with a single contact ray per wheel. Gear changes synchronize instantly. The model omits clutch transients, differential locking, independent unsprung suspension masses, camber effects, deformable carcasses and manufacturer-specific tyre parameter files. The example coefficients illustrate the models and require calibration for a real vehicle.
