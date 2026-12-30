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

Use [vehicle-fiala.json](../../examples/vehicle-fiala.json), [vehicle-pacejka.json](../../examples/vehicle-pacejka.json) or [vehicle-tmeasy.json](../../examples/vehicle-tmeasy.json) in the example above to give each wheel an independent spin rate and angle. Add `tire` and a positive `wheelInertia` in kg m² to enable this mode. The selected tyre law replaces the default controller's `cornering` damping. Friction, steering geometry, suspension and input controls keep the same units.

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

### Fiala and Pacejka

For Fiala and Pacejka, the tyre frame uses forward speed `u`, rightward speed `v`, rolling radius `R`, and spin `ω` in rad/s. Speeds are measured relative to the road at the contact, including tangential conveyor motion. With `d = max(abs(u), slipSpeed)`, longitudinal slip is `(Rω − u) / d` and slip angle is `atan2(v, d)`. The two tangential forces share a single friction circle, so cornering reduces available braking and acceleration. The aligning moment follows the same reduction.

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

### TMeasy with load-dependent slip and tread memory

Use [vehicle-tmeasy.json](../../examples/vehicle-tmeasy.json) with `createVehicle` or as the `options` of a named wheeled controller in a JSON or YAML scenario. The example is an illustrative calibration. With the default ray, the suspension supplies the normal force. `radialStiffness` estimates tyre deflection from that load to determine rolling radius and contact length. It adds no second vertical force. The wheel solve uses the loaded radius for longitudinal slip and axle reaction torque.

| Parameter | Meaning |
| --- | --- |
| `nominalLoad`, `maxLoad` | Reference vertical load and upper load used to evaluate handling forces, N. Higher suspension forces still act vertically. |
| `referenceFriction` | Road coefficient used for calibration. Road friction scales both peak and sliding coordinates relative to this value. |
| `radialStiffness` | Linear radial rate in N/m. Estimated deflection is limited to the unloaded radius. |
| `radialQuadratic` | Optional nonnegative quadratic radial rate in N/m². Defaults to zero. |
| `bottoming` | Optional rim stop. Supply a positive `radius` below the unloaded radius in m and positive `stiffness` in N/m. |
| `width` | Optional tread width in m. Enables camber and the overturning couple. |
| `longitudinal`, `lateral` | Each contains `stiffness` in N per unit of slip, `peakSlip`, `peakForce` in N, `slidingSlip` and `slidingForce` in N. |
| `trail` | Optional aligning lever. Supply `fraction` of the contact length at zero slip, `zeroSlip` where it reverses and `endSlip` where it vanishes. |
| `slipSpeed`, `rollingResistance` | Numerical speed added to the denominator, default 0.01 m/s, and rolling moment coefficient, default zero. The rolling moment is −coefficient × vertical load × unloaded radius × tanh(ω). |
| `bristleStiffness`, `bristleDamping` | Elastic tread stiffness and damping, default 100000 N/m and 5000 N s/m. |

Every field under `longitudinal`, `lateral` and `trail` is a pair at nominal and twice nominal load. The model interpolates slip coordinates and dimensionless trail linearly with load. It interpolates force gradients and force levels quadratically through zero load. Keep peak slip below sliding slip and peak force at or above sliding force over the whole load range. Positive terrain coefficients use the single-precision [Chrono 10 TMeasy](https://github.com/projectchrono/chrono/blob/10.0.0/src/chrono_vehicle/wheeled_vehicle/tire/ChTMeasyTire.cpp) range [0.1, 1]. PhysJS preserves zero as a special frictionless case.

With unloaded radius R and deflection h, the effective radius is R − h/3 and estimated contact length is 2√(Rh). The denominator for both normalized slips is |effective radius × ω| + `slipSpeed`. Slip velocity is the difference between hub and tread speeds relative to the road. At forward speeds above 3 m/s, the resultant opposes slip velocity. Its magnitude follows a rational adhesion curve up to the peak, then joined parabolas or a cubic transition to constant sliding force. Combined slip weights both directional calibrations. This empirical peak can exceed friction times normal load. `utilization` divides the magnitude by the largest of the two directional peaks and the low-speed force capacity. `wheel.tire.effectiveRadius` reports the loaded radius.

At speeds below 1 m/s, including reverse, the tyre uses a Dahl friction model. Deformed tread can exert force even after relative motion stops. A smooth sinusoidal transition blends both models between 1 and 3 m/s. Force evaluations use the entering deformation throughout the wheel speed search. The accepted patch velocity advances two tread displacements once by the trapezoidal rule. Loss of contact or grip resets them. The tread state follows wheel coordinates. The model omits transport of existing tread strain under large steering changes.

For a prescribed wheel, `evaluateTire` starts with relaxed tread. Use `stepTMeasyTire` for a sequence. Its `next` pair is longitudinal and lateral displacement in metres. The input state remains unchanged.

```ts
import { readFileSync } from 'node:fs';
import { stepTMeasyTire } from '@danielsimonjr/physjs';

const { tire } = JSON.parse(readFileSync('examples/vehicle-tmeasy.json', 'utf8'));
const input = {
  radius: 0.32, normalLoad: 4000, friction: 0.8,
  longitudinalSpeed: 0.06, lateralSpeed: 0, angularSpeed: 0,
};
const slide = stepTMeasyTire(tire, input, [0, 0], 0.001);
const stop = stepTMeasyTire(tire, { ...input, longitudinalSpeed: 0 }, slide.next, 0.001);
console.log(slide.longitudinalForce, stop.longitudinalForce); // −300 N, about −6 N
```

### Camber and envelope contact

[vehicle-envelope.json](../../examples/vehicle-envelope.json) is a complete 3D scenario. It sets `tireContact` to `"envelope"`, gives the TMeasy tyre a 0.2 m `width` and tilts all four axles by +0.1 rad for the straight-line comparison below. Use equal and opposite angles across each axle for mirrored geometry. In both JSON and YAML, `camber` holds four signed angles in the wheel order above. Each must lie strictly between −π/2 and π/2. Positive tilts the positive spin axis from chassis +X towards +Y after steering. The default is zero. Leave `tireContact` unset or use `"ray"` for the usual chassis-down ray.

```ts
import { readFileSync } from 'node:fs';
import { applyVehicle, loadScenario, step } from '@danielsimonjr/physjs';

const text = readFileSync('examples/vehicle-envelope.json', 'utf8');
const { world, controllers } = loadScenario(text, 'json');
const controller = controllers.get('controller');
if (controller?.type !== 'wheeled') throw Error('expected a wheeled controller');
for (let i = 0; i < 60; i++) {
  const drive = i < 20 ? 1 : 0;
  const input = { throttle: drive, gear: drive, brake: i >= 40 ? 1 : 0, steering: 0 };
  const { wheels } = applyVehicle(world, controller.vehicle, input, 0.001);
  const wheel = wheels[0]!;
  if (i === 0) console.log(wheel.envelope?.depth, wheel.tire?.overturningMoment);
  step(world, 0.001);
}
```

Both configured camber and envelope contact require TMeasy `width`. Providing that width activates a tilted-axle contact frame even with a ray. The forward direction is the normalized cross product of the spin axis and the contact normal. The normal crossed with forward gives lateral. Measured `wheel.tire.camber` is the signed angle γ of the spin axis above the contact plane, including chassis roll and road bank. For tread width w, radial stiffness d₁, quadratic coefficient d₂ and deflection h, the overturning moment about forward is −γ w² (d₁ + 2 d₂ h) / 12 in N m. This is the TMeasy overturning law. Camber also changes how velocity projects into the contact frame. There is no additional camber thrust term.

For a prescribed tyre, supply `camber` and optionally `deflection` in `evaluateTire` or `stepTMeasyTire`. Use `tmeasyNormalForce(tire, radius, deflection)` for the static force in N. At compression h in [0, R], this force is d₁ h + d₂ h², plus `bottoming.stiffness` × max(0, h − R + `bottoming.radius`) when enabled. The stop increases vertical force without increasing tread roll stiffness. Supplying a separate `normalLoad` permits damping or other externally calculated loads. When deflection is omitted, PhysJS inverts this static law up to h = R.

#### Sampling the road

```ts
import { sampleTireEnvelope } from '@danielsimonjr/physjs';

const angle = 0.1;
const contact = sampleTireEnvelope(world, {
  center: [0, 0.305, 0], axle: [Math.cos(angle), Math.sin(angle), 0], radius: 0.32,
}, { excludeBody: controller.vehicle.chassis });
console.log(contact?.depth, contact?.area, contact?.supports);
```

`sampleTireEnvelope` accepts a world-space hub centre, positive spin axis and radius. It uses a +Y-up world, ignores disabled geometry and sensors, accepts a query filter and leaves body state unchanged. Unsupported discs return `undefined`. A vertical axle has no rolling heading and is invalid. The result contains the centre, contact frame, measured camber, overlap area in m², equivalent radial compression in metres, primary `hit` and per-body `supports`. A vehicle reports these fields under `wheel.envelope` while loaded.

The [Chrono 10 disc envelope](https://github.com/projectchrono/chrono/blob/10.0.0/src/chrono_vehicle/wheeled_vehicle/ChTire.cpp) uses a longitudinal profile. PhysJS samples 101 vertical terrain heights at equal spacing from −R to R along the horizontal rolling direction. It sums positive overlap with the lower semicircle times the spacing, then interpolates depth from a 90-point circular segment area table. Camber changes the frame and projected patch position. It leaves the vertical profile radius at R. For a single continuous surface the sampler finds the normal n under the tilted disc bottom, projects n into the disc plane without renormalizing and samples at the horizontal coordinates of centre + (R − h) × projected normal.

For vehicle contact, the hub starts at full droop along chassis −Y. The solver lifts it along world +Y until the suspension spring force equals the radial tyre force. It reuses the profile for a monotone bisection over the available `restLength`. At the upper travel stop, additional tyre compression increases normal force. The controller then subtracts `damping` times relative hub speed along the road normal and releases the wheel if the result is nonpositive. `contact.compression` reports suspension travel. `envelope.depth` reports tyre deflection. `hit.distance` measures from the vertical query origin, one radius above the prescribed centre or one radius plus the full stroke above the drooped centre.

At a gap or joint between separate road bodies, each body's share of the total overlap weights its velocity, conveyor motion, friction coefficient and opposite contact wrench. The dynamic road term in the wheel response uses the sum of squared shares divided by the respective masses. The largest contributor supplies the common frame. Each body uses the projected point if it lies on that body and its deepest sampled point otherwise. Separate colliders on the same body share one support and use the material at the selected point.

Use this approximation for upward-facing terrain. A longitudinal profile can miss features thinner than the sampling interval, and the model does not resolve tread-width variation, overhangs or tyre sidewall impacts. Centres below the bottom-point surface and overlaps larger than half the disc are outside the supported range. A rolled chassis still uses world-vertical suspension travel in this mode. Steer and spindle tilt are prescribed. Wheel spin uses the scalar longitudinal traction and rolling torque balance, with no gyroscopic precession. The controller transfers the spin change about the tilted axle and applies the contact couples in the local road frame.

### Independent TMeasy measurements

The [contact samples](../../functions/tests/fixtures/chrono-tmeasy-points.csv) use a Chrono 10.0.0 `ChTMeasyTire` with the example calibration on a `ChWheel` and spindle above `FlatTerrain`. The spindle points along the native lateral Y axis. Prescribe forward X and lateral Y speeds and spin about Y. Place its centre at height 0.32 m minus requested load divided by 200000 N/m. Set the internal step to 1 ms and call `Synchronize` and `Advance`. Use the measured vertical force as the input to PhysJS. The first 250 points reset the tread for each observation. They cover five loads from 2 to 12 kN, five terrain coefficients from 0.05 to 1.25, and ten combinations of braking, driving and lateral slip. The remaining 24 points start relaxed and retain deformation through stopping, reverse and the low-speed transition. The [tests](../../functions/tests/tmeasy.test.ts) compare slip, loaded radius, forces, moments and bristle displacements without loading Chrono. Across all 274 measurements the largest force difference was below 3e−11 N, aligning moment difference below 1.1e−13 N m and tread displacement difference below 7e−18 m. These numbers describe agreement for identical inputs and calibration.

A separate [straight-line check](../../functions/tests/fixtures/chrono-tmeasy-traction.csv) advances a quarter-car model using the same native tyre forces, a 300 kg supported mass, 3000 N vertical load, 0.75 friction, 1.2 kg m² wheel and 0.315 m effective radius. Begin at 9.6 m/s and 30 rad/s. Apply 220 N m for 20 ms, coast for 20 ms and brake at 400 N m for 20 ms. The reference advances speed, spin, distance and angle by explicit Euler at 32, 64 and 128 kHz. PhysJS uses four wheels, a 1200 kg chassis restricted to forward translation and the implicit vehicle solver. Maximum errors below use six samples 10 ms apart against the 128 kHz reference.

| PhysJS rate | Distance | Speed | Wheel rate | Longitudinal force |
| ---: | ---: | ---: | ---: | ---: |
| 1 kHz | 23.01 µm | 0.104 mm/s | 0.00818 rad/s | 14.84 N |
| 2 kHz | 11.61 µm | 0.049 mm/s | 0.00383 rad/s | 6.70 N |
| 4 kHz | 5.90 µm | 0.024 mm/s | 0.00186 rad/s | 3.18 N |
| 8 kHz | 3.04 µm | 0.012 mm/s | 0.00094 rad/s | 1.57 N |

This check isolates wheel torque and traction. The [camber and envelope tests](../../functions/tests/tire-envelope.test.ts) use three additional independent Chrono 10.0.0 captures with `ChTMeasyTire`, `ChWheel`, `ChSpindle` and `CollisionType::ENVELOPE`. Native X, Y, Z correspond to PhysJS Z, X, Y. All three runs use the example handling curves, 0.32 m radius, 0.2 m width and road friction 0.75.

- [104 prescribed poses](../../functions/tests/fixtures/chrono-tmeasy-camber.csv) span a flat surface, 12.5% grade, 18% cross-slope, 45 mm upward step and 60 mm tall, 70 mm long cleat. Tilt the spindle about native X by the fixture angle. Prescribe 10 m/s forward, 0.3 m/s lateral and 35 rad/s spin. Reset the tread at each sample, call `Synchronize` at 0.5 s and `Advance` by 1 ms. Set zero damping, a 0.21 m stop radius, 1 MN/m stop stiffness and the listed quadratic coefficient of 0 or 800000 N/m². PhysJS matched all 100 contacts and four misses. Maximum absolute differences were under 3 × 10⁻¹⁶ for frame components and depth, 8 × 10⁻¹¹ N for force and 4 × 10⁻¹³ N m for moment. With the centre 0.12 m before the step and 0.33 m above the flat, a centre ray misses and the disc measures 2.711 mm of compression.
- [Cambered traction](../../functions/tests/fixtures/chrono-tmeasy-envelope-traction.csv) repeats the torque schedule above at a 0.305 m hub height and +0.1 rad tilt. The series suspension balances at 2993.687 N with 14.9684 mm tyre deflection and −66.667 N m overturning moment. From 1 to 8 kHz, maximum errors against 128 kHz fell from 23.00 to 3.04 µm in distance, 0.105 to 0.01192 mm/s in speed, 0.00824 to 0.000939 rad/s in wheel rate and 14.87 to 1.57 N in traction.
- [Cleat traverse](../../functions/tests/fixtures/chrono-tmeasy-cleat.csv) measures vertical dynamics for 400 ms in 1 ms steps. The native tyre supports a 300 kg point mass moving at 4 m/s over the same cleat. Start 0.3103 m before its centre, at 0.306 m height with zero vertical speed and +0.1 rad tilt. Use 9.81 m/s² gravity, 1500 N s/m damping, 800000 N/m² quadratic stiffness and semi-implicit Euler. The fixture reports contact loads on entry to each sampled step and motion after it. PhysJS uses four equal loads, paired cleats one wheelbase apart, locked chassis rotation and zero traction and rolling resistance to hold forward speed. As mount stiffness increased from 10¹⁰ to 10¹² N/m towards the direct spindle mount, peak height error decreased from 1.68 µm to 17 nm and load error from 0.370 to 0.00370 N over the 43 samples. Both runs matched release at step 121, landing at 242 and release at 392.

These comparisons use prescribed tests and quarter-car equations driven by actual native tyre forces. They do not validate a complete Chrono vehicle, a suspension linkage or a calibrated production tyre.

### Telemetry and restart

Each wheel reports `angularSpeed` in rad/s, accumulated `angle` in radians, and signed `brakeTorque` and `rollingTorque` in N m. While in contact, `wheel.tire` reports slip ratio, slip angle, longitudinal and lateral forces in N, aligning moment in N m, and grip utilization in [0, 1]. `wheel.contact.force` includes suspension and both tyre forces in world coordinates.

Wheel speeds initialize from the forward hub velocities. To reproduce an inertial controller's trajectory, save and restore its state alongside the world. Wheel speeds and angles use the same order as the telemetry.

```ts
import { getVehicleState, setVehicleState, snapshot, restore } from '@danielsimonjr/physjs';

const checkpoint = { world: snapshot(world), wheels: getVehicleState(vehicle) };
// Advance the simulation, then rewind both states.
restore(world, checkpoint.world);
setVehicleState(vehicle, checkpoint.wheels);
```

For TMeasy, `getVehicleState` includes `bristles`, an eight-element array containing each wheel’s longitudinal and lateral displacements in the same order. Include that array when calling `setVehicleState`. Named controllers retain it in `snapshotScenario` and `restoreScenario`. A new JSON or YAML scenario starts with relaxed tread. The envelope is recomputed from body poses on every call. No extra history is required for camber, suspension deflection or support shares.

Gear changes synchronize instantly. The controller omits clutch transients, differential locking, independent unsprung suspension masses, tyre start-up ramping, deformable carcasses and manufacturer-specific tyre parameter files. The example coefficients illustrate the models and require calibration for a real vehicle.
