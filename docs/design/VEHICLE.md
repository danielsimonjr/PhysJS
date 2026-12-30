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

Call `applyVehicle` once before each fixed step. Supply throttle and brake in [0,1], steering in [−1,1], and an integer gear or `'auto'` with an automatic shift schedule. Select −1 for reverse, 0 for neutral or a one-based forward gear. Positive steering turns toward +X. By default, Ackermann geometry gives the front inner wheel a sharper steering angle. An optional [physical rack](#physical-steering-rack) lets the steering linkage determine these angles. Reports list front −X, front +X, rear −X and rear +X.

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

With the default drive, shaft speed follows the torque-weighted mean wheel rate multiplied by the signed gear and final-drive ratio. Reported rpm uses its magnitude and the engine's idle floor. For a wheel receiving fraction `s` of the drive torque at ratio `g`, the effective inertia is `wheelInertia + s × g² × drivetrainInertia`. This distributes shaft inertia across the driven wheels. Neutral disconnects that inertia. Brakes can lock a wheel, and wheels retain spin when airborne. Dynamic roads receive the opposite patch force and contact couple. The chassis also reacts to changes in wheel spin.

By default the controller solves for the next wheel rate and tyre forces together using backward Euler and bounded scalar searches. Each patch estimates relative tangential acceleration using one quarter of chassis mass and the same fraction of dynamic road mass. The rigid solver then integrates the actual chassis and road forces. This approximation omits coupling between patches during the tyre solve. Start with 1/120 s steps, then refine the timestep to check suspension and slip convergence.

### Physical shaft drive

[vehicle-shafts.json](../../examples/vehicle-shafts.json) puts a rear-drive car on two lanes with different friction. Use `shaftDrive` to let road load and wheel speed affect the crank, converter, shift timing and differential. The [mapped powertrain](POWERTRAIN.md) remains available with `automatic`. Choose one of these options or omit both for the original fixed split.

```ts
import { readFileSync } from 'node:fs';
import { applyVehicle, loadScenario, restoreScenario, snapshotScenario, step } from '@danielsimonjr/physjs';

let scene = loadScenario(readFileSync('examples/vehicle-shafts.json', 'utf8'), 'json');
const dt = 0.001;
for (let i = 0; i < 1150; i++) {
  if (i === 193) scene = restoreScenario(snapshotScenario(scene));
  const car = scene.controllers.get('road');
  if (car?.type !== 'wheeled') throw Error('missing wheeled controller');
  const t = applyVehicle(scene.world, car.vehicle, {
    gear: 'auto', steering: 0, throttle: i < 610 ? 1 : 0,
    clutch: i >= 580 ? 1 : 0, brake: i >= 940 ? 0.2 : 0,
  }, dt);
  step(scene.world, dt);
  if (i === 939) console.log(t.shaftDrive?.gearbox.phase, t.wheels[2]?.driveTorque);
}
```

Supply `tire.model: 'tmeasy'`, `'tmsimple'`, `'pac89'`, `'pac02'` or `'chronoFiala'`, `tireIntegration: 'explicit'`, positive `wheelInertia` and `drivetrainInertia`, and `efficiency: 1`. The crank carries `drivetrainInertia` directly. Angles are unwrapped radians. Speeds below use rad/s, except the vehicle's full-throttle `torqueCurve` and the reported `rpm`. The curve must begin at zero rpm with nonnegative torques, and holds the last value above its final speed. Use a final zero or a governor cutoff to stop combustion at high speed.

| Setting in `shaftDrive` | Meaning |
| --- | --- |
| `initialSpeed` | Nonnegative initial crank speed. Wheel speeds start from the four hub velocities. Carrier speeds start at the corresponding mean, and the selected gear sets the initial turbine speed. |
| `turbineInertia`, `outputInertia` | Positive inertias in kg m². Include permanently meshed idlers in the output value, referred to output speed. |
| `lossCurve`, `governor` | Optional [shaft engine](POWERTRAIN.md#combustion-engines-on-physical-shafts) drag map and idle, firing and starter settings. Drag starts at [0, 0] with nonpositive torques at positive speeds. Driver `ignition` defaults to true. `starter` defaults to false and requires a governor when on. |
| `converter`, `lockupTorque` | Required [fluid map](TRANSMISSIONS.md#hydrodynamic-torque-converters) between crank and turbine. An optional positive N m capacity adds a parallel lockup clutch. Command its pressure with `clutch` in [0, 1], default zero. |
| `gearbox` | [Shift bands, torque limits and ramp times](POWERTRAIN.md#stepped-shaft-gearboxes). Uses the vehicle's decreasing `gears` and `reverseRatio`, multiplied by `finalDrive`. Select `gear: 'auto'` with bands measured at the turbine, or request a gear directly. |
| `axleInertia` | Positive inertia of each driven axle carrier in the default transverse layout, required only for all-wheel drive, where 0 < `frontDrive` < 1. With only front or rear drive, the output shaft itself is the driven carrier. |
| `limitedSlipTorque` | Optional positive N m friction capacity between the two wheels of each driven axle. Both clutches use this value in all-wheel drive. |
| `driveline` | Optional [longitudinal shafts and conical reductions](#longitudinal-driveline-and-selectable-differential-locks) with separate axle and center lock commands. Replaces the two settings above. |
| `housingFeedback` | Optional [moving housing](#housing-acceleration-feedback) with `spinTransport` and chassis-mounted bearings. Defaults to false. |

Each driven axle imposes twice carrier speed equal to the sum of its side gear speeds. With rigid half-shafts these are the wheel speeds. In the default transverse layout, the open center differential imposes output speed equal to `frontDrive` times front carrier speed plus the remaining fraction times rear carrier speed. Its torque distribution follows the same fractions. Wheel torques also account for carrier acceleration and the signed limited-slip reactions. The four service brakes are separate clutches against the case with capacities set by `brake`, `frontBrake` and `maxBrakeTorque`. A stopped brake rotor can hold torque until friction capacity runs out.

The default layout advances seven shafts, or nine in all-wheel drive, in one reduced-coordinate solve per call. All four road moments enter this solve, including rolling resistance, width-resolved tread and any [soil contribution](SOIL.md). The solve couples engine losses, the converter, friction packs, differential constraints and wheel inertia. Without housing feedback, `wheelInertia × Δω / dt` equals `wheel.driveTorque + wheel.brakeTorque + shaftDrive.roadTorques[i]`. `shaftDrive.front`, `rear` and `center` report carrier and two side reactions. `engineTorque` includes drag and starter torque. `rpm` is the signed crank rate in rpm and `ratio` is the current signed reduction, even if the active pack slips.

The chassis or upright receives each road wrench less the change in its wheel's spin angular momentum per second. The chassis also receives `shaftDrive.housingTorque`, the negative sum of non-wheel rotor momentum changes per second along local +X. This convention conserves transverse angular momentum for aligned shafts. By default it treats the rotor axes as fixed during a step. [Spin transport](#spin-angular-momentum-in-a-turn) adds the bearing reactions from changing axes. Enable [housing acceleration feedback](#housing-acceleration-feedback) to include the response of the support in the shaft equations. Tyre forces use entering speeds and rigid motion advances separately. Use short timesteps and check convergence. The drivetrain uses ideal gear teeth and lumped shaft inertias. Individual clutch and fluid loads can be nonunique at lockup.

For named JSON or YAML vehicles, `snapshotScenario` saves all integration memory. For manual checkpoints, save `getVehicleState` with the rigid world. Its `shaftDrive` field contains rotor positions and rates, time, engine latch and opening, and the gearbox selector, phase, timer, torque capacity, shift count and cumulative slip work. Restore with the same configuration and reapply driver commands each tick.

Enable [per-gear heat, fade and wear](POWERTRAIN.md#gearbox-heat-fade-and-wear) with `shaftDrive.gearbox.thermal`. Read `telemetry.shaftDrive.gearbox.packs` for available torque, temperatures and wear. The saved gearbox vector then appends the last applied torque capacity and three energies per pack in telemetry order. Preserve the vector intact for a restart. Each forward gear and reverse has its own pack. The converter can have its own [oil reservoir](TRANSMISSIONS.md#converter-oil-temperature). Lockup, axle clutches and service brakes keep their existing load laws.

#### Independent rolling-car measurement

An independent Chrono 10.0.0 control combined four `ChTMeasyTire` instances, a 1,200 kg translating body, thermal engine and loss maps, a torque converter, clutch packs, four meshed idlers and a rear `ChShaftsPlanetary` differential. Both cars start at 6.4 m/s on lanes with friction 0.50 and 0.75. The reference spindle centres maintain 15 mm deflection for 3,000 N per tyre. The example fixes chassis height and attitude with 100 mm compression of its 30 kN/m suspension. The independent host selector uses the same bands and pressure schedule. The native output inertia of 0.30 kg m² plus four 0.004 kg m² idlers reflected through [8, 5, 3, −7] gives 0.888 kg m². The housing comparison uses that equivalent inertia and measured rotor rates.

At 1 ms per step, first gear started releasing at step 151, second began synchronizing at 185 and reached full engagement at 617. The first locked converter sample was 662. The engine then absorbed wheel power. Each rear shaft applied −54.1834 N m at step 940 immediately before the service brakes. At step 1,150 the car had travelled 8.42901537 m at 7.41945892 m/s. Across all 1,150 frames the largest absolute errors were 5.03 × 10⁻¹³ m/s chassis speed, 1.01 × 10⁻¹¹ rad/s shaft speed, 2.47 × 10⁻⁹ N longitudinal force and 5.20 × 10⁻¹⁰ N m rear differential reaction. The TypeScript run and the Wasm rigid stepper with five restores produced identical samples. [Tests](../../functions/tests/vehicle-shafts.test.ts) retain short native windows and check free-chassis momentum, differential slip, reverse and mixed terrain separately. The native trace covers prescribed vertical support and a straight path. It excludes steering, suspension travel and transient load transfer.

#### Longitudinal driveline and selectable differential locks

[vehicle-driveline.json](../../examples/vehicle-driveline.json) drives four Chrono Fiala tyres over split friction. Its longitudinal engine, turbine and transmission output feed a center differential, two propeller shafts, right-angle reductions and two transverse axle carriers. The rigid gearbox teeth, differential constraints, service brakes, fluid converter and lock clutches share one impulse solve. With rigid shafts, the two-wheel version uses eight rotor coordinates including the wheels and the all-wheel version uses eleven. [Flexible shafts](#torsion-in-longitudinal-shafts) add one per section.

Use `shaftDrive.driveline` in place of `axleInertia` and `limitedSlipTorque`. For example, the following stand has the same differential hardware as the scenario. All inertias are in kg m².

```ts
import { stepShaftDriveline } from '@danielsimonjr/physjs';

const axle = { ratio: 0.2, shaftInertia: 0.5, carrierInertia: 0.6, lockingTorque: 100 };
const stand = {
  frontDrive: 0.5,
  wheelInertia: 1.2,
  outputInertia: 0.5,
  driveline: { front: axle, rear: axle, centerLockingTorque: 100 },
};
const control = stepShaftDriveline(
  stand,
  {
    wheelSpeeds: [0, 0, 0, 0],
    inputTorque: 380,
    roadTorques: [-420, -90, -35, 130],
    differentialLocks: { front: 0.35, center: 1 },
  },
  0.001
);
console.log(control.frontClutch?.status, control.driveTorques);
```

- `frontDrive` specifies the front share of the open center differential. A value of 0 drives only the rear axle, 1 only the front. Supply exactly the driven axles. Each requires a positive `carrierInertia` and a conical `ratio` strictly between 0 and 1. The ratio is carrier speed divided by propeller speed. A value of 0.2 gives 5:1 reduction. The vehicle's `finalDrive` remains upstream, so set it to 1 when these reductions provide the entire final drive.
- For two driven axles, each requires a positive `shaftInertia` for its longitudinal branch. `outputInertia` includes any center box rigidly attached to the input. For one driven axle the transmission output itself is the propeller shaft. Omit branch inertias and the center lock. `wheelInertia` includes only the parts rigidly attached to the wheel.
- Each carrier turns at the mean speed of its two side gears. With two axles, the transmission output turns at the weighted mean of the two propeller rates. The center lock acts between these propellers. Equal propeller rates can still produce unequal axle rates when the reductions differ.
- `lockingTorque` acts between left and right side gears. `centerLockingTorque` acts between front and rear shafts. Each optional positive capacity is in N m. Use the same `differentialLocks` object in `applyVehicle` or the stand. Commands in [0, 1] scale those capacities for the current tick. Omit a command to release its pack. Commands for absent locks are rejected. A fully commanded lock can slip when the required torque exceeds capacity. Re-engagement has no angle target.
- `stepShaftDriveline` isolates the assembly on a fixed stand. Supply torques in N m and speeds in rad/s in front-left, front-right, rear-left, rear-right order. Feed the returned `wheelSpeeds` into the next call. With rigid shafts the gear equations determine all remaining speeds. The rigid stand starts its angle readings at zero on each call. The vehicle keeps unwrapped rotor angles and rates across steps.

The stand result and vehicle's `shaftDrive` report include fitted `frontConical` and `rearConical` reactions as well as the differentials and `frontClutch`, `rearClutch` and `centerClutch`. Each gear reports signed mean shaft and carrier torques. Power sums to zero across the two ports. Its `housingMoment` in chassis coordinates is [−carrierTorque, 0, −shaftTorque]. This is a diagnostic contribution already accounted for in the vehicle's angular momentum balance. Applying it again would double count it.

The chassis receives `housingTorque` about local +X from the transverse carriers and any inner half-shaft rotors, and `longitudinalHousingTorque` about +Z from longitudinal rotor acceleration. Each wheel reacts at its own bearing. With `spinTransport: true`, the additional `spinTransport.longitudinal` channel handles changes of the longitudinal axis. Checkpoints then contain six predicted axes. The non-wheel shaft state is ordered crank, turbine, output, any front and rear branch shafts, any flexible longitudinal rotors in input, front and rear order, driven carriers in front-to-rear order, then any inner half-shaft rotors in wheel order. Restore on the same topology.

#### Independent HMMWV driveline measurements

A fixed stand used Project Chrono Vehicle 10.0.0 `HMMWV_Driveline2WD` driving the rear axle, `HMMWV_Driveline4WD` and an unequal-ratio 4WD variant. Four `ChRigidSuspension` spindles each supplied 1.15 kg m² plus a 0.05 kg m² axle. Each assembly ran from rest for 36 steps at 1 ms using NSC and PSOR with tolerance 10⁻¹². Input torque changed from 380 to 120 to −430 to 0 N m. Independent spindle loads reached 420 N m. Front, center and rear locks engaged at steps 7, 10 and 13, then released at steps 19, 25 and 30 where fitted. The [native measurements](../../functions/tests/fixtures/chrono-driveline.csv) include the commands and reported gear housing moments. Transform native axial vectors to [Y, −Z, −X] for the PhysJS right, up, forward frame.

The stock carriers measured 0.6 kg m², input and each 4WD branch 0.5 kg m², both reductions 0.2 and each lock 100 N m. The variant used ratios 0.25 and 0.2, branches of 0.25 and 0.32 kg m², axle locks of 80 N m and a 60 N m center lock. Its front and rear carrier getters returned 0.73 and 0.54 kg m². The native system actually assembled two 0.54 kg m² carriers. PhysJS retains each specified inertia. Using the requested 0.73 in front gave peak differences of 0.0119 rad/s wheel speed and 8.54 N m spindle torque.

With the **assembled** inertias, peak errors across all 108 continuous samples were 4.30 × 10⁻¹³ rad/s input speed, 5.16 × 10⁻¹³ rad/s wheel speed, 1.07 × 10⁻⁹ N m spindle torque and 2.75 × 10⁻⁹ N m summed gear housing moment per component. The [tests](../../functions/tests/vehicle-driveline.test.ts) also check free-chassis angular momentum and loaded gearbox reactions, plus JSON, YAML and Wasm restart. The native stand isolates the driveline. It excludes engine, tyre and chassis dynamics. This setup uses lumped rotor inertias and rigid reductions without shaft flex, universal-joint phasing or housing angular acceleration feedback.

A separate PhysJS check ran the split-friction scenario for 140 steps at 1 ms, requesting second gear after 65 ms and applying the brakes after 110 ms. It reached synchronization with peak chassis yaw rate 0.21674 rad/s. Replaying the measured gearbox output and summed brake and tyre torques through the stand reproduced spindle torques within 1.14 × 10⁻¹¹ N m. The TypeScript and Wasm rigid steppers with the same JavaScript vehicle controller produced identical readings and final checkpoints across four restores. This checks internal coupling and replay independently of the native stand.

#### Torsion in longitudinal shafts

[vehicle-shaft-flex.json](../../examples/vehicle-shaft-flex.json) inserts three torsional spring-dampers in the 4WD driveline. The transmission can accelerate ahead of the center differential, and the front and rear propeller shafts can twist independently. Engaging the center lock constrains the two shafts at the differential. The pinions can still have different speeds as the shafts wind up or release.

Configure any subset of the following sections under `shaftDrive.driveline`. Omission preserves a rigid connection.

| Section | Driving rotor | Added rotor carrying `drivenInertia` |
| --- | --- | --- |
| `inputFlex` | Transmission output | Input of the center differential or single driven axle |
| `front.flex` | Front propeller | Front pinion before its conical reduction |
| `rear.flex` | Rear propeller | Rear pinion before its conical reduction |

Each additional rotor needs positive `drivenInertia` in kg m². Split any measured inertia between rotors to avoid counting it twice. The spring needs positive `stiffness` in N m/rad and optional nonnegative `damping` in N m s/rad. On a two-wheel drive with both sections, the coupling at the transmission feeds the axle spring in series. New vehicles start with zero torsional strain and speed difference.

The following rear-drive stand starts from rest. The same keys work with the engine, converter, shift packs and wheel brakes in a wheeled scenario.

```ts
import { stepShaftDriveline } from '@danielsimonjr/physjs';

const stand = {
  frontDrive: 0,
  outputInertia: 0.24,
  wheelInertia: 1.2,
  driveline: {
    inputFlex: { drivenInertia: 0.5, stiffness: 1600, damping: 5 },
    rear: { ratio: 0.2, carrierInertia: 0.6 },
  },
};
const load = { inputTorque: 280, roadTorques: [0, 0, 0, 0] };
let s = stepShaftDriveline(stand, { ...load, wheelSpeeds: [0, 0, 0, 0] }, 0.001);
for (let i = 1; i < 20; i++) {
  const { wheelSpeeds, flexState } = s;
  s = stepShaftDriveline(stand, { ...load, wheelSpeeds, flexState: flexState! }, 0.001);
}
console.log(s.flex?.input?.torque, s.flexState?.input?.twist);
```

Feed the stand both `wheelSpeeds` and `flexState` on every subsequent call. A supplied state must include each fitted section under `input`, `front`, `rear` or the corresponding [half-shaft keys](#transverse-half-shafts-and-inboard-brakes). Each stores `twist` in unwrapped radians and `rate` in rad/s, driving end minus driven end. This permits a preloaded stand. The wheeled vehicle keeps this information in its unwrapped angle and speed arrays. Its non-wheel order is crank, turbine, transmission output, any front and rear propellers, added rotors in input, front and rear order, driven carriers and any inner half-shaft rotors. Keep the same layout when restoring a checkpoint.

For twist x and relative speed v, the driven rotor receives kx + cv and the driving rotor receives its opposite. `driveline.flexIntegration` determines when to evaluate that law.

- `'implicit'` is the default. With step h, the torque is k x₀ + (c + h k) v₁. Each spring adds a compliant row to the same solve as the gears, brakes and clutches. The updated spring angle is x₁ = x₀ + h v₁.
- `'sampled'` holds k x₀ + c v₀ during that solve, corresponding to Chrono's linearized Euler force evaluation. It uses the same angle update. It can add energy or become unstable with stiff shafts, small inertias or large steps. Check timestep refinement before using it.

The stand and the vehicle's `shaftDrive` report `flex` at each fitted section. `torque` is the applied mean, and `endTorque` evaluates the spring law after the step. These agree for implicit integration. `energy` is ½ k x₁². `dampingLoss` is h c v² using the selected evaluation rate. `integrationLoss` makes the section balance `torque × (x₁ − x₀) = Δenergy + dampingLoss + integrationLoss` in joules. The implicit loss is ½ k (x₁ − x₀)². A negative sampled loss signals numerical energy input. This accounting excludes the separate kinetic discretization losses and other devices.

#### Independent torsion measurements

An external Project Chrono Vehicle 10.0.0 control added `ChShaftsTorsionSpring` and a 0.24 kg m² input rotor to the stock rear and 4WD HMMWV stands. The 4WD control inserted two more springs by reconnecting the native conical gears to new pinions. These are custom flexible assemblies built from native components. For input, front and rear, the respective driven inertias were [0.5, 0.18, 0.16] kg m², stiffnesses [1600, 1000, 1800] N m/rad and damping coefficients [5, 3, 4] N m s/rad. Apply +280 N m from 0 to 20 ms, coast to 40 ms, reverse at −350 N m through 60 ms and coast to 90 ms. Unequal wheel loads reached 300 N m.

| Native integration and PhysJS option | Peak wheel speed error (rad/s) | Peak twist error (rad) | Peak end torque error (N m) |
| --- | ---: | ---: | ---: |
| Implicit Euler, rear drive, `implicit` | 3.24 × 10⁻¹² | 5.30 × 10⁻¹³ | 9.10 × 10⁻¹⁰ |
| Implicit Euler, 4WD, `implicit` | 5.07 × 10⁻¹² | 6.64 × 10⁻¹³ | 1.13 × 10⁻⁹ |
| Linearized Euler, 4WD with locking, `sampled` | 1.04 × 10⁻¹² | 2.46 × 10⁻¹⁴ | 2.54 × 10⁻¹¹ |

The first two controls used SMC with sparse LU at 1 kHz and removed the inactive lock clutches. The last retained them, using NSC with PSOR at 1, 2 and 4 kHz. Comparing that linearized control to the default implicit scheme gave peak torque differences of 67.79, 35.04 and 17.82 N m respectively. Timing matters even with identical spring properties. The [regression windows](../../functions/tests/fixtures/chrono-shaft-flex.csv) sample the full traces. [Tests](../../functions/tests/vehicle-shaft-flex.test.ts) also check the two-inertia solution, discrete energy balance, series coupling, free-chassis momentum and scenario replay.

Agreement with a discrete reference does not establish continuous-time accuracy. For the first 10 ms of the rear-drive pulse, the driven inertia reflected through the reduction is 0.5 + 0.2² × (0.6 + 2 × 1.2) = 0.62 kg m². The exact two-inertia solution gives 0.0492073 rad twist and 121.9482 N m. At 1 ms steps, both implicit solvers reached 0.0511981 rad and 122.8409 N m, a 0.8926 N m excess.

A separate PhysJS check repeated the 140 ms split-friction shift, braking and lock sequence with all three springs. Peak twist reached 0.19157 rad and peak spring torque 310.87 N m. The springs dissipated 7.2108 J in viscous damping with an additional 1.2400 J of integration loss. Replaying gearbox and spindle loads on the isolated model reproduced spring torques within 1.55 × 10⁻¹¹ N m. The sampled run reached 324.10 N m with 8.0395 J of viscous damping and −1.4181 J of integration loss, indicating numerical energy input. For each scheme a YAML load, Wasm rigid stepping and restores at 37, 61, 78 and 112 ms gave the same controller reports and final checkpoint as the TypeScript run.

The native stands isolate longitudinal torsion with rigid half-shafts, prescribed external loads and a fixed chassis.

#### Transverse half-shafts and inboard brakes

[vehicle-half-shafts.json](../../examples/vehicle-half-shafts.json) combines the three longitudinal sections with four flexible half-shafts, front inboard brakes and rear wheel brakes. Each half-shaft couples the differential side gear to a wheel. A locked differential can hold both inner rotors at the same speed while the wheels turn at different speeds.

Set `halfShafts.left`, `halfShafts.right` or both on a driven axle. An omitted side stays rigid. A fitted side adds a positive `inboardInertia` (kg m²) at the side gear, positive `stiffness` (N m/rad) and optional nonnegative `damping` (N m s/rad). The spring and damper use the same `flexIntegration` as longitudinal shafts. The service brake acts at the wheel by default. Use `brake: 'inboard'` to apply it at the side gear instead.

```ts
import { stepShaftDriveline } from '@danielsimonjr/physjs';

const rear = {
  ratio: 0.2,
  carrierInertia: 0.6,
  halfShafts: {
    left: { inboardInertia: 0.19, stiffness: 3200, damping: 6, brake: 'inboard' },
    right: { inboardInertia: 0.15, stiffness: 1700, damping: 3 },
  },
} as const;
const result = stepShaftDriveline(
  { frontDrive: 0, outputInertia: 0.5, wheelInertia: 1.2, driveline: { rear } },
  {
    inputTorque: 0,
    wheelSpeeds: [10, 10, 10, 10],
    roadTorques: [0, 0, 0, 0],
    brakeLimits: [0, 0, 50, 50],
  },
  0.001
);
console.log(result.inboardBrakeTorques, result.brakeTorques, result.driveTorques);
```

The stand accepts four nonnegative `brakeLimits` in N m, in front-left, front-right, rear-left, rear-right order. The vehicle uses its normal pedal and bias controls. A brake opposes the motion of its own rotor, which can be opposite to wheel motion during a reversal. Compute brake power using the speed of the braked end.

- With any flexible half-shaft the stand and vehicle report `sideGearTorques` (differential plus lock) and `inboardBrakeTorques` (zero at wheel brakes). For each inner rotor, inertia times acceleration equals side gear torque plus inboard brake torque minus shaft torque.
- `driveTorques` on the stand and `wheel.driveTorque` in a vehicle measure torque arriving at the wheel. Add only the direct wheel brake reaction and external road torque for the wheel balance. The stand returns `brakeTorques` when given limits. Each entry and the corresponding vehicle `wheel.brakeTorque` are zero for an inboard brake.
- Each fitted side contributes `frontLeft`, `frontRight`, `rearLeft` or `rearRight` to `flexState` and `flex`. Twist and rate are inboard minus wheel. Inner rotors turn about chassis +X. Wheel bearings follow wheel orientation. Enable `spinTransport` for the change in angular momentum as these axes turn.

#### Independent half-shaft measurements

An external Chrono Vehicle 10.0.0 stand added individual `ChShaftsTorsionSpring` elements between HMMWV differential side shafts and rigid suspension spindles. The added inboard inertias were [0.13, 0.17, 0.19, 0.15] kg m². The springs used [2800, 1900, 3200, 1700] N m/rad and damping [5, 4, 6, 3] N m s/rad. Each wheel retained 1.2 kg m². Four 100 ms runs from rest at 1 kHz combined unequal spindle loads with input torque switching from +220 to +80, 0, −160 and 0 N m. The last two runs cycled three differential locks and applied native `HMMWV_BrakeShafts` at 50 then 350 N m capacity. The second brake layout reconnected the same native clutch to the outboard shaft.

| Native control and PhysJS option | Peak wheel speed error (rad/s) | Peak end torque error (N m) | Peak brake error (N m) |
| --- | ---: | ---: | ---: |
| Rear drive, implicit Euler, `implicit` | 2.72 × 10⁻¹² | 6.78 × 10⁻¹⁰ | No brakes |
| 4WD, implicit Euler, `implicit` | 1.16 × 10⁻¹¹ | 1.81 × 10⁻⁹ | No brakes |
| 4WD inboard brakes, linearized Euler, `sampled` | 7.28 × 10⁻¹⁰ | 3.46 × 10⁻⁸ | 1.18 × 10⁻⁵ |
| 4WD wheel brakes, linearized Euler, `sampled` | 1.99 × 10⁻¹² | 7.48 × 10⁻¹¹ | 2.24 × 10⁻⁹ |

At 65 ms the inboard brakes held all inner rotors within 4 × 10⁻¹⁰ rad/s of rest. The front left wheel still turned at 2.89792 rad/s. Moving the brakes to the wheels stopped all four hubs within 10⁻¹² rad/s while the rear right inner rotor turned at 2.92484 rad/s. The largest reaction discrepancy occurred at 61 ms during static braking. The net side gear plus brake torque differed by at most 1.91 × 10⁻⁷ N m. The [measurements](../../functions/tests/fixtures/chrono-half-shafts.csv) preserve paired samples from these traces for the [regression tests](../../functions/tests/vehicle-half-shafts.test.ts).

A separate PhysJS check ran the seven-section example through 140 ms of powered cornering, shifting and braking on split friction. The springs reached 330.87 N m and dissipated 11.573 J in damping plus 2.065 J of implicit integration loss. Brake work at end speeds was −312.79 J. Replaying measured gearbox and wheel loads on the stand reproduced section torques within 7.45 × 10⁻¹¹ N m. TypeScript and Wasm rigid stepping with the same controller produced identical reports and final checkpoints across JSON, YAML and restores at 37, 61, 78 and 112 ms.

The native controls use a fixed chassis and synthetic shaft parameters. They measure the assembled mechanisms independently of the tyres and steering. The model assumes ideal constant-velocity joints. It omits plunge, joint-angle effects, bending and distributed shaft waves.

#### Housing acceleration feedback

Set `shaftDrive.housingFeedback: true` with `spinTransport: true` for bearings mounted directly on the chassis. [vehicle-housing.json](../../examples/vehicle-housing.json) combines this option with a combustion engine, converter, stepped gearbox, three differential locks, seven flexible shafts and mixed brake locations. Omitting the option retains the original shaft solve and inertia convention.

**Use the locked assembly inertia.** Supply chassis principal moments for the whole assembly with the rotors locked. Include both axial and transverse contributions. The spin inertias still belong in the shaft and wheel options. They determine how much of the locked inertia can move independently. The model rejects a nonpositive remaining housing inertia on a free axis, including after an inertia edit or steering change. It holds the locked tensor constant in chassis axes, so choose values valid over the steering range.

All shaft and wheel rates are now relative to the housing. For a wheel with unit bearing axis a and chassis angular velocity Ω, the tyre law uses absolute spin `wheelSpeed + a · Ω`. The initial rolling speed is converted to a relative rate as well. The existing checkpoint stores relative rates, angles and predicted bearing axes. Restore it with the same inertia convention.

For a fixed orientation during the velocity update, let H be the locked inertia, J the diagonal rotor inertia and B the matrix with columns `Jᵢ aᵢ`. In the undamped case eliminating the housing acceleration from the coupled equations gives

```text
Rotor inertia   J − Bᵀ H⁻¹ B
Rotor load      τ − Bᵀ H⁻¹ T
```

Here τ contains the direct rotor loads and T is the external moment on the assembly. Internal gear, clutch and brake reactions use this same reduced inertia. The vehicle also includes the predicted axis changes from [spin transport](#spin-angular-momentum-in-a-turn), chassis angular damping and rotation locks. Apply any external chassis loads before `applyVehicle`, then call the world step with the same duration.

- `shaftDrive.housing.angularAcceleration` is the predicted angular velocity change divided by the step duration, in world axes. It includes road forces at their supports, tyre couples and already accumulated chassis torques.
- `housing.shaftInertiaTorques` and `housing.wheelInertiaTorques` are signed terms in N m to add to the relative shaft and wheel balances. Each wheel satisfies `J Δω / dt = driveTorque + brakeTorque + roadTorque + wheelInertiaTorque`. The order matches the shaft checkpoint and wheel arrays. These terms already enter the solve. Do not reapply them to the chassis.
- Separate unsprung suspension bodies have independent angular velocities and are excluded from this option. Later world contacts, joint impulses and the free rotation phase of the momentum integrator can change the final angular velocity beyond this prediction. The controller does not iterate those impulses with the drivetrain. Tyre forces still sample the entering motion. Use small steps for steering and load changes.

The stand accepts `housingInertia` in kg m² along X, Y and Z. A zero locks an axis and omission fixes the whole stand. Apply `housingTorque` directly to the case in N m. Shaft input and spindle loads are external, so include an opposing case torque when representing an internal motor. The stand reports `housing` in stand axes. It isolates acceleration at a given orientation without integrating the housing pose.

```ts
import { stepShaftDriveline } from '@danielsimonjr/physjs';

const stand = {
  frontDrive: 0,
  outputInertia: 0.5,
  wheelInertia: 1.2,
  housingInertia: [12 + 4 * 1.2 + 0.6, 0, 0],
  driveline: { rear: { ratio: 0.2, carrierInertia: 0.6 } },
};
const result = stepShaftDriveline(stand, {
  wheelSpeeds: [0, 0, 0, 0],
  inputTorque: 350,
  housingTorque: [0, 0, -350],
  roadTorques: [0, 0, 0, 0],
}, 0.001);
console.log(result.shaftSpeed, result.housing?.angularAcceleration);
```

#### Independent moving housing measurements

A Chrono 10.0.0 `ChBody` on a `ChLinkLockRevolute` supported a `ChShaftsGearboxAngled` feeding a `ChShaftsPlanetary` differential with a `ChShaftsClutch` between the two rear wheels. Four 60 ms controls used a transverse or longitudinal hinge, a 12 or 1100 kg m² bare case, 1 ms steps and NSC with PSOR. Commands included drive reversal, independent wheel loads, a case torque pulse and clutch capture and release. The native scalar shaft speeds are absolute. Subtract the case speed projected onto each shaft before comparing relative rates. Native gear directions were −Z and −X so the measured constraint is `carrier − Ωx = 0.2 × (input − Ωz)`.

| Hinge and bare inertia (kg m²) | Peak input speed error without feedback (rad/s) | With feedback (rad/s) | Peak case speed error (rad/s) | Peak gear moment component error (N m) |
| --- | ---: | ---: | ---: | ---: |
| X, 12 | 0.59195 | 3.06 × 10⁻¹³ | 6.04 × 10⁻¹⁴ | 1.26 × 10⁻⁹ |
| Z, 12 | 0.37467 | 3.79 × 10⁻¹³ | 1.75 × 10⁻¹⁴ | 1.61 × 10⁻⁹ |
| X, 1100 | 0.007743 | 4.46 × 10⁻¹³ | 8.94 × 10⁻¹⁶ | 1.74 × 10⁻⁹ |
| Z, 1100 | 0.004120 | 4.04 × 10⁻¹³ | 1.80 × 10⁻¹⁶ | 1.60 × 10⁻⁹ |

The first pitch step also has a direct check. The rear wheels and carrier total 3 kg m². The 12 kg m² case can recoil, giving effective input inertia `0.5 + 0.2² × 3 × 12 / (3 + 12) = 0.596` kg m². The 350 N m pulse reaches 0.587248 rad/s at the input and −0.0234899 rad/s at the case. The undriven wheels remain at rest in the inertial frame. The [tests](../../functions/tests/vehicle-housing.test.ts) check energy, momentum, [native trajectory windows](../../functions/tests/fixtures/chrono-shaft-housing.csv), damping, locks, steering, invalid inertia and rollback.

A separate 140 ms PhysJS control used the example vehicle on split friction with steering, a shift request, locks and braking. Peak predicted acceleration reached 5.7785 rad/s² per component. With no external joint or collision impulses, the measured angular velocity changes agreed within 1.47 × 10⁻¹⁴ rad/s². Enabling feedback changed wheel speeds by up to 0.01935 rad/s and road torque by 1.6152 N m. JSON with TypeScript rigid stepping and YAML with Wasm rigid stepping gave identical reports and final checkpoints after restores at 37, 61, 78 and 112 ms. Both runs use the JavaScript controller. The native stand isolates the gear and case dynamics and excludes tyre loads from a moving vehicle.

#### Oil circulation between converter and gear packs

Run [vehicle-oil.json](../../examples/vehicle-oil.json) in the same loop to put the gearbox and converter on one oil circuit. Supply `shaftDrive.converter.thermal`, `shaftDrive.gearbox.thermal` and the following option under `shaftDrive`.

```yaml
oilCirculation: { massFlow: 0.12, specificHeat: 2000, effectiveness: 0.55 }
```

The total flow rate `massFlow` in kg/s must be nonnegative. Oil `specificHeat` in J/(kg K) must be positive. `effectiveness` ranges from zero to one and defaults to one. The product gives the total conductance H in W/K, 132 here. Omit the option or set the flow to zero to keep the reservoirs independent. Circulation is available inside the wheeled shaft drive.

Every gear pack gets the same share of flow, including reverse and open packs. For N packs at temperatures Tᵢ, each receives (H/N) × (Tₒᵢₗ − Tᵢ) watts. The oil receives the opposite sum. Each body retains its own heat input from mechanical work and cooler loss to ambient. PhysJS advances the two coupled temperatures of oil and average pack using an analytical matrix exponential. Each pack's difference from the average follows a scalar decay with its own heat input. This simultaneous update is exact for uniform heat input and constant conductances during the accepted step. The new temperatures affect the next shaft solve.

Read `shaftDrive.converter.thermal` and `shaftDrive.gearbox.packs` from the vehicle report. Positive `gearboxHeat` means the oil supplied heat to the plates. The packs' `rejectedHeat` includes their net transfer back to the oil, so a cool open pack can accumulate negative rejected heat without wear. In `getVehicleState`, preserve the four-entry `shaftDrive.oil` vector alongside the gearbox history. JSON and YAML describe initial conditions. Scenario checkpoints retain the live state.

**Loaded car measurement.** The same Chrono 10.0.0 mechanics and tyres as the preceding control used a separate host to sample native fluid and clutch reactions. It advanced all five temperatures and both oil heat transfers together with eight fourth-order Runge–Kutta intervals per 1 ms step. Oil started at 50 °C with 240 J/K capacity. Each pack started at 26 °C with 55 J/K capacity and 2% wear. The respective cooler conductances were 18 and 4 W/K to 22 °C ambient.

Second gear began synchronizing at step 185. Its pack reached 99.44 °C and remained in slip at step 1,150. The oil absorbed 2307.29 J of converter work, transferred 1404.80 J net to the packs and lost 606.46 J to ambient. Its final temperature was 51.23 °C. The car travelled 8.06310087 m at a final 7.00035674 m/s. These illustrative capacities and fade curves demonstrate a failed shift under load. They do not calibrate a specific transmission.

[Short samples](../../functions/tests/fixtures/chrono-vehicle-oil.csv) cover launch and the handover in [tests](../../functions/tests/converter-oil.test.ts). In the full 1,150-frame replay, peak differences stayed below 3 × 10⁻¹³ m displacement, 2 × 10⁻⁹ N force, 2 × 10⁻¹² °C pack temperature and 2 × 10⁻¹¹ J net oil-to-pack transfer. The TypeScript run and Wasm rigid stepping with five checkpoint restores gave identical results. The thermal reference is a host model around Chrono components. The circuit assumes instantaneous parallel distribution with prescribed flow. It excludes line delay, oil pump work, hydraulic pressure control and heating by the separate bypass clutch.

### Spin angular momentum in a turn

Enable `spinTransport: true` on an inertial vehicle to load the chassis and wheel bearings as their axes turn. This works with wheel inertia alone, a [mapped physical flywheel](POWERTRAIN.md) or the [shaft drivetrain](#physical-shaft-drive). A nonzero `drivetrainInertia` requires a physical rotor because reflected inertia alone supplies no independent signed spin speed.

[vehicle-turn.json](../../examples/vehicle-turn.json) removes the straight-line guide from the shaft car. The body can pitch, roll, yaw, heave and move across the two lanes. Use a smooth steering command for the prescribed front wheels.

```ts
import { readFileSync } from 'node:fs';
import { applyVehicle, loadScenario, step } from '@danielsimonjr/physjs';

const scene = loadScenario(readFileSync('examples/vehicle-turn.json', 'utf8'), 'json');
const car = scene.controllers.get('road');
if (car?.type !== 'wheeled') throw Error('missing car');
const hz = 1000;
const steer = (i: number) => 0.23 * Math.sin(2 * Math.PI * (i / hz) / 0.9);
for (let i = 0; i < 900; i++) {
  const t = applyVehicle(scene.world, car.vehicle, {
    gear: 'auto', steering: steer(i), nextSteering: steer(i + 1),
    throttle: i < 610 ? 1 : 0, clutch: i >= 580 ? 1 : 0, brake: i >= 760 ? 0.2 : 0,
  }, 1 / hz);
  step(scene.world, 1 / hz);
  if (i === 899) console.log(t.spinTransport?.transportTorque);
}
```

`steering` sets the entering Ackermann angles for tyre forces. Optional `nextSteering` in [−1, 1] predicts the end angles for spin reactions. Omitting it holds the current command through the prediction. A later change still contributes its full angular impulse when sampled. An abrupt steering step can produce a large moment inversely proportional to the timestep. With a physical rack omit `nextSteering`. The controller measures the moving uprights directly.

For a rotor with scalar momentum H = Jω and world bearing direction a, the stored vector is H a. Wheel and drive acceleration already transfer the impulse (H₀ − H₁) a to the carrier. The additional bearing impulse is

```text
H₀ (previous predicted axis − measured axis) + H₁ (measured axis − new predicted axis)
```

The sum telescopes over successive calls, even if a collision changed the carrier motion. The new prediction rotates the commanded end axis at the measured angular velocity of its supporting frame for one step. Each wheel reacts at its own upright or the chassis. By default the crank and other shaft rotors share the transverse chassis axis. The conical drive adds a longitudinal axis. The `spinTransport` report supplies individual `wheels` and `drive` vectors plus total predicted `angularMomentum` in kg m²/s and additional `transportTorque` in N m, all in world coordinates. `shaftDrive.housingTorque` remains the separate axial acceleration reaction. Use `getVehicleState` or `snapshotScenario` to retain the five predicted unit vectors in `spinAxes`, or six with a longitudinal driveline.

The reaction conserves the discrete momentum of these predicted spins and their supports. The actual end axes can differ from the predictions until the next correction. Small steps reduce energy and orientation error. By default, supply the nonspinning transverse inertia of the wheels and rotors in the chassis or carriers. With [housing acceleration feedback](#housing-acceleration-feedback), supply the full locked assembly inertia instead. For a free body with different principal moments, the world's [angular momentum integrator](MOTION.md) also accounts for precession of the body itself.

#### Turning and precession measurements

Two external Chrono 10.0.0 controls check different parts of the model. See [vehicle-spin.test.ts](../../functions/tests/vehicle-spin.test.ts) for short windows, dynamic pavement momentum balance, both spin directions and checkpoint replay.

- **Free precession.** Four native rigid rotors on concentric revolute bearings spin at ±48 rad/s. Each has axial inertia 1.2 and transverse inertia 0.6 kg m². The supported body has moments [150, 147.6, 147.6] kg m² and starts at [0, 2, 0] rad/s. The effective casing is spherical with I = 150 kg m². The axle precesses about the fixed total angular momentum L at rate |L|/I. Over 0.25 s, refining from 200 to 1,600 Hz reduced peak PhysJS angular velocity error against that solution from 0.00283 to 0.000367 rad/s. Chrono implicit Euler errors were 0.1315 and 0.01704 rad/s at the recorded times. The finest direct difference was 0.01668 rad/s. With transport disabled the PhysJS error reached 0.75535 rad/s. At 1,600 Hz the peak residual using the actual end poses was 0.000277 kg m²/s, with less than 2 × 10⁻¹³ kg m²/s using the predicted axes. Energy drift reached 0.111 J on 300 J of initial casing energy.
- **Loaded turn.** A separate host couples native TMeasy tyres, the shaft assembly and a free rigid chassis. It uses the continuous transport moment −Ω × (H a) from carrier and steering rates, plus measured speed changes for axial reactions. The pressure schedule and 30 kN/m ray springs are host controls. At 1 kHz, native wheel loads ranged from 1,642 to 4,346 N and the additional moment peaked at 86.61 N m. Compared every 10 ms and on the first step, the peak vector differences were 4.80 µm in position, 0.0000419 rad/s in body rate and 0.570 N m in additional moment. At 2 kHz these fell to 2.83 µm, 0.0000218 rad/s and 0.289 N m. Gear and phase matched at every comparison within each run. The timing is resolution-sensitive when the converter clutch engages near synchronization. At 1 kHz the first fully engaged second-gear sample was at 0.80 s, compared with 0.63 s at 2 kHz. Recheck shift thresholds and timestep for each application.

### Fiala and Pacejka

For `'fiala'` and `'pacejka'`, the tyre frame uses forward speed `u`, rightward speed `v`, rolling radius `R`, and spin `ω` in rad/s. Speeds are measured relative to the road at the contact, including tangential conveyor motion. With `d = max(abs(u), slipSpeed)`, longitudinal slip is `(Rω − u) / d` and slip angle is `atan2(v, d)`. The two tangential forces share a single friction circle, so cornering reduces available braking and acceleration. The aligning moment follows the same reduction.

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

### Chrono Fiala force elements

Use `tire.model: 'chronoFiala'` to reproduce Chrono 10 `ChFialaTire` on an inertial wheel. This is a steady-state brush law with a loaded rolling radius, tabulated or linear vertical compliance and a speed-dependent rolling moment. It uses the entering hub and wheel speeds. Keep `tireIntegration: 'explicit'` for shaft drives and strips. Other Chrono Fiala wheels also default to explicit exchange. An implicit request fails at construction. The tyre carries no bristle history. Wheel inertia, shaft state and the physical suspension still participate in checkpoint replay.

The [tyre file](../../examples/tire-chrono-fiala.json) contains an illustrative Chrono Vehicle calibration. The [straight drive](../../examples/vehicle-chrono-fiala.json), [loaded turn](../../examples/vehicle-chrono-fiala-turn.json) and [suspension drop](../../examples/vehicle-chrono-fiala-drop.json) embed this calibration in their named controllers. Each scenario supports JSON, YAML and restart without a file reference.

```ts
import { readFileSync } from 'node:fs';
import { loadFialaTireJson, chronoFialaNormalForce, evaluateTire } from '@danielsimonjr/physjs';

const fit = loadFialaTireJson(readFileSync('examples/tire-chrono-fiala.json', 'utf8'));
const { radius, tire } = fit;
const deflection = 0.015;
const force = evaluateTire(tire, {
  radius, deflection, normalLoad: chronoFialaNormalForce(tire, radius, deflection),
  friction: 0.75, longitudinalSpeed: 12, lateralSpeed: 0.25, angularSpeed: 42,
});
console.log(force.longitudinalForce, force.aligningMoment, force.rollingTorque);
```

#### File inputs and units

`loadFialaTireJson(text)` accepts Chrono `Type: "Tire"`, `Template: "FialaTire"` JSON, including line and block comments. It reads no external paths. Visualization metadata is unused. `ignored` lists unused keys in `Fiala Parameters`, including X and Y relaxation lengths when present. Native Chrono 10 ignores these two values too. The importer returns tyre-only `mass` in kg and principal `inertia` in kg m². Include the rim and other moving parts when choosing `wheelInertia`, carrier mass and transverse inertia. Nothing is added automatically.

| Chrono field | PhysJS meaning |
| --- | --- |
| Unloaded Radius, Width | Vehicle `radius` and tyre `width`, m |
| Vertical Stiffness | `radialStiffness`, N/m, required as the linear fallback |
| Vertical Curve Data | Optional `verticalCurve` of [deflection in m, normal force in N] pairs |
| Vertical Damping | Returned `tireDamping`, N s/m, to assign to `suspension.tireDamping` |
| Rolling Resistance | `rollingLever`, m, multiplied directly by normal force |
| CSLIP, CALPHA | `longitudinalStiffness` in N per unit slip and `lateralStiffness` in N/rad |
| UMIN, UMAX | `minFriction` at full sliding and `maxFriction` at zero slip |
| Coefficient of Friction | Top-level `referenceFriction` for the fit, default 0.8 |

The vertical curve takes precedence over the constant rate. Start at [0, 0] and increase both axes strictly. The controller interpolates between knots, continues the last slope above the table and inverts the same relation to infer static compression from load. Deflection cannot exceed the unloaded radius. On a physical carrier the tyre force includes vertical damping and clips at zero on unloading. A massless ray uses the spring and damper reaction and infers deflection from that force. With `treadStrips` the full-width brush law is evaluated at the equivalent local load, then forces and moments receive a single strip weight.

#### Slip and road grip

The loaded radius r = R − d sets longitudinal slip (rω − u)/|u| and the default lever for the wheel reaction torque. Side slip is atan2(v, |u|). At u = 0 both slips are zero, even for a spinning wheel. There is no creep or standstill holding law. The rolling moment opposes wheel spin and rises from zero to `rollingLever` times the load with a sine step between |u| = 0.125 and 0.5 m/s. Camber changes the contact frame and geometry. This force element has no separate camber thrust or overturning fit.

**Check the calibration before changing road grip.** Combined slip reduces the fitted coefficient linearly from UMAX to UMIN as the norm of longitudinal slip and the tangent of side slip moves from zero to one. Chrono selects both branch thresholds using that coefficient on the reference surface. It then scales the force capacity by local friction divided by `referenceFriction`. Positive road friction is clamped to 0.1–1 at float32 precision. PhysJS treats exactly zero as a frictionless patch. The two force components have no final friction-circle projection. On a slippery road the signed lateral adhesion fraction can become negative before the reference threshold is reached. This can produce very large forces, a reversed aligning torque and a discontinuity at the threshold. For example, the direct native probe measured −63.45 kN lateral force and −97.37 kN m yaw moment at only 1.856 kN load, 5% drive slip, 0.09 lateral slope and requested friction 0.05. `utilization` saturates at one and does not limit these forces. The existing `'fiala'` model retains the regularized speed, dimensionless rolling coefficient and shared grip circle described above.

#### Independent Fiala measurements

The external controls load actual Chrono 10.0.0 `FialaTire` files. No coefficient or camber overrides are applied. The [regressions](../../functions/tests/chrono-fiala.test.ts) keep short windows. Continuous TypeScript and restarted Wasm rigid runs agreed on reported samples and final checksums. Both use JavaScript tyre and driveline controllers.

- [Single wheel](../../functions/tests/fixtures/chrono-fiala.csv) covers 512 direct samples for the example calibration and a second 512 for Chrono's stock HMMWV Fiala file. The committed subset uses the original example only. Tests use measured deflection and road velocities, including vertical damping, combined slip, reversal, standstill, tilt, interpolation and extrapolation. Peak differences across both files were 5.10 × 10⁻¹¹ N in force and 8.74 × 10⁻¹¹ N m in moment.
- [Suspension drop](../../functions/tests/fixtures/chrono-vehicle-fiala-drop.csv) compares a guided 300 kg sprung mass and 40 kg carrier joined by a native `ChLinkTSDA` against one corner of a symmetric 1,200 kg car. Both masses start at −1.8 m/s vertical speed. The tyre starts 40 mm above the road. A 30 kN/m spring, 1,800 N s/m shock and 950 N s/m tyre damping stop the fall. The 1 and 2 kHz native runs peaked at 11,025.90 and 11,040.60 N. Over all 1,500 half-second steps combined, differences stayed below 1.89 × 10⁻¹² m in sprung height, 2.95 × 10⁻¹³ m in hub height and 9.01 × 10⁻⁸ N in tyre reaction.
- [Straight drive](../../functions/tests/fixtures/chrono-vehicle-fiala.csv) covers 1,150 steps at 1 kHz on split friction. A 15 mm tyre deflection gives 3,000 N per wheel. The native shaft rig travels 8.410979 m and finishes at 7.396957 m/s. Peak differences were 8.50 × 10⁻⁹ N in traction, 1.07 × 10⁻⁹ N m in differential reaction and 2.74 × 10⁻¹³ m in travel.
- [Loaded turn](../../functions/tests/fixtures/chrono-vehicle-fiala-turn.csv) uses the same shaft rig on a free chassis for 0.9 s. A host computes Ackermann steering and suspension loads, inverts the native vertical curve and prescribes spindle speeds and tilt. It applies each native patch wrench to the car. With spin transport off at 1 kHz the largest position difference was 1.91 × 10⁻¹³ m. With transport enabled the host uses the instantaneous steering derivative and PhysJS predicts finite axis changes. All sampled gear and phase codes agreed. The table uses the first step and each 10 ms. The peak axle torque difference occurs at 0.66 s during a rapid load change and falls only slightly at the finer step. The integrated reaction converges more closely. These hosts test a controlled assembly with a shared command schedule, leaving arbitrary native vehicle assemblies and deformable roads unverified.

| Peak difference | 1 ms | 0.5 ms |
| --- | ---: | ---: |
| Position | 6.60 µm | 3.29 µm |
| Body angular speed | 4.53 × 10⁻⁵ rad/s | 2.27 × 10⁻⁵ rad/s |
| Spin transport torque | 0.839 N m | 0.420 N m |
| Differential torque | 0.316 N m | 0.308 N m |
| Integrated differential torque | 0.00342 N m s | 0.00171 N m s |
| Four wheel loads | 0.343 N | 0.172 N |

### PAC89 force and moment tables

For measured Pacejka 1989 coefficients use `tire.model: 'pac89'`. The existing `'pacejka'` option keeps its two shape factors and common grip circle. PAC89 has three independent load-dependent curves for longitudinal force, lateral force and self-aligning torque. Each curve includes shifts and curvature. This matches the pure-slip formulation in Chrono 10 `ChPac89Tire`. At speed, applying the three fits simultaneously can produce a resultant above friction times normal load. PAC89 has no additional combined-slip reduction at speed.

[vehicle-pac89.json](../../examples/vehicle-pac89.json) drives a level car on two different road surfaces. [vehicle-pac89-turn.json](../../examples/vehicle-pac89-turn.json) adds a free chassis and wheel spin transport. Both use a named `road` vehicle and explicit shaft drive. Their illustrative coefficients exercise every fit term. Use data from the tyre being modelled for predictions.

```ts
import { readFileSync } from 'node:fs';
import { pac89NormalForce, stepPac89Tire } from '@danielsimonjr/physjs';

const doc = JSON.parse(readFileSync('examples/vehicle-pac89.json', 'utf8'));
const { tire, radius } = doc.controllers[0].options;
const deflection = 0.02;
const input = {
  radius, deflection, normalLoad: pac89NormalForce(tire, radius, deflection),
  friction: 0.8, longitudinalSpeed: 10, lateralSpeed: 0.4,
  angularSpeed: 35, camber: 0.03,
};
const first = stepPac89Tire(tire, input, [0, 0], 0.001);
const second = stepPac89Tire(tire, input, first.next, 0.001);
console.log(second.lateralForce, second.aligningMoment, second.rollingTorque);
```

Pass the following arrays in index order, including any zero values. They follow the PAC89 convention of kN for vertical load, percent longitudinal slip and degrees of side slip and camber. The public inputs, state and results remain in SI.

| Field | Size | Terms in order |
| --- | --- | --- |
| `longitudinal` | 11 | B0 shape, B1–2 peak, B3–5 initial slope, B6–8 curvature, B9–10 horizontal shift |
| `lateral` | 14 | A0 shape, A1–2 peak, A3–5 initial slope and camber dependence, A6–7 curvature, A8–10 horizontal shift, A11–13 vertical shift |
| `aligning` | 18 | C0 shape, C1–2 peak, C3–6 initial slope, C7–10 curvature, C11–13 horizontal shift, C14–17 vertical shift |

Supply positive `width` in m, `radialStiffness` and `lateralStiffness` in N/m and `referenceFriction` for the fitted surface. A4 must be positive and the shape factors nonzero. Optional `radialQuadratic` and `bottoming` follow the vertical law below. The full deflection h reduces the rolling radius to r = R − h. At zero fitted peak the oscillatory contribution is zero and any vertical shift remains. Keep loads inside the calibration range. PAC89 extrapolates the fitted load polynomials without a maximum-load cutoff.

- Longitudinal slip is (rω − u)/|u|, limited to ±1 and set to zero at zero forward speed. Reported side slip is atan(v/|rω|), limited to ±(π/2 − 0.001) and set to zero at zero rolling speed. After horizontal shifts, lateral and aligning curves limit their arguments to ±89.5°. PAC89 reports the fitted camber after clipping to `camberLimit` in radians, default π/60. The contact geometry still uses the actual axle tilt.
- Each fitted amplitude scales by the road coefficient divided by `referenceFriction`. Vertical shifts are outside that multiplier. Positive coefficients use the native single-precision range [0.1, 1]. Zero grip suppresses all tangential force, aligning and overturning moments and clears the tread. `utilization` uses the larger of the low-speed capacity and the hypotenuse of the two directional force bounds including offsets.
- Let δ equal the reported lateral force divided by `lateralStiffness`. The forward overturning couple is normal load × δ. The aligning moment about the road normal includes longitudinal force × δ and the signed C-table torque. `rollingResistance` defaults to zero. The rolling couple opposes wheel spin with magnitude coefficient × normal load × r. A sine step in absolute hub speed ramps this from zero at 0.125 m/s to full at 0.5 m/s.
- The signed forward speed blends Dahl friction into the fitted forces between 1 and 3 m/s. Reverse uses Dahl friction. The C-table torque continues at low speeds. Each tread displacement advances by backward Euler. `bristleStiffness` and `bristleDamping` default to 100,000 N/m and 5,000 N s/m. `next` uses the same road-frame signs as PhysJS slip velocities, including for the lateral state. `evaluateTire` starts relaxed. For a time series, use `stepPac89Tire` or a wheeled controller with its own saved tread state.
- Use `tireIntegration: 'explicit'` to sample entering speeds like Chrono. With the default implicit wheel solve, the controller uses trial hub speed for the resistance ramp and permits rolling resistance to hold the wheel at rest. Physical carriers, camber, disc contact and mixed terrain use the same PAC89 parameters. Neither TMeasy's optional startup nor PAC2002 weighting functions apply here.

#### Independent PAC89 measurements

All three controls use Chrono 10.0.0 and the same 43 coefficients as the examples. The repository keeps short samples for regression.

- [Prescribed wheel](../../functions/tests/fixtures/chrono-pac89.csv) covers 250 samples at 2–12 kN and road coefficients 0.05–1.25, a 52-step low-speed sequence including standstill and reversal, and 38 cambered and high-slip points. At 1 ms, peak differences were 1.62 × 10⁻¹¹ N force, 4.66 × 10⁻¹³ N m moment and 3.47 × 10⁻¹⁸ m tread displacement. The force-law check uses the native single-point disc's measured depth and projected velocities. Chrono's internal side slip and lateral bristle use the opposite sign from the reported PhysJS values.
- [Straight drive](../../functions/tests/fixtures/chrono-vehicle-pac89.csv) uses the supported 1,200 kg split-friction rig above. It reaches 8.414234 m at 7.403439 m/s after 1,150 steps of 1 ms. Every gear and phase agreed. Peak differences were 3.47 × 10⁻⁹ N traction, 7.15 × 10⁻¹⁰ N m axle torque and 3.29 × 10⁻¹³ m travel.
- [Free chassis](../../functions/tests/fixtures/chrono-vehicle-pac89-turn.csv) follows the 0.9 s steering schedule from the loaded-turn control. A separate host computes Ackermann steering, spring and damper loads, then prescribes each native tyre's camber, depth and tangential speed through its spindle. It checks the recovered inputs and applies all six native wrench components to the free Chrono body. Native shafts, clutch packs, converter and differential set wheel speeds. With spin transport disabled, peak position difference at 1 kHz was 1.95 × 10⁻¹³ m. With transport enabled, the host uses the continuous steering derivative and PhysJS uses the predicted change of axis. Peak vector differences at the first frame and every 10 ms were as follows.

| Quantity | 1 ms | 0.5 ms |
| --- | ---: | ---: |
| Position | 6.70 µm | 3.35 µm |
| Angular velocity | 4.44 × 10⁻⁵ rad/s | 2.23 × 10⁻⁵ rad/s |
| Spin transport torque | 0.914 N m | 0.457 N m |
| Four wheel normal loads | 0.346 N | 0.173 N |
| Wheel speeds | 0.00171 rad/s | 0.000858 rad/s |

Continuous TypeScript and Wasm rigid steps with checkpoint restores reproduced the same samples. Both run the tyre and shaft controller in JavaScript. These controls use a massless ray suspension and a host shift schedule. They do not validate a complete native vehicle assembly, tyre data import, unsprung wheel dynamics or PAC2002.

### PAC02 and TIR import

Use `tire.model: 'pac02'` for the Pacejka 2002 tyre. Its default handling law is steady-state. The [turning car](../../examples/vehicle-pac02-turn.json) uses a [sample property file](../../examples/vehicle-pac02.tir) with combined slip, pressure corrections, asymmetric mounting and fitted moments. The [guided car](../../examples/vehicle-pac02.json) uses the same file with the Chrono 10 reader interpretation described below. The coefficients are illustrative. Both examples embed the resulting model in the named `road` controller so JSON, YAML and checkpoints need no external files.

```ts
import { readFileSync } from 'node:fs';
import { loadPac02Tir, pac02NormalForce, stepPac02Tire } from '@danielsimonjr/physjs';

const text = readFileSync('examples/vehicle-pac02.tir', 'utf8');
const { tire, radius, tireDamping, ignored } = loadPac02Tir(text);
const deflection = 0.02;
const wheel = stepPac02Tire(tire, {
  radius, deflection, normalLoad: pac02NormalForce(tire, radius, deflection),
  side: 'right', longitudinalSpeed: 12, lateralSpeed: 0.4,
  angularSpeed: 41, friction: 0.75, camber: 0.02,
}, [0, 0], 0.001);
console.log(wheel.longitudinalForce, wheel.lateralForce, wheel.aligningMoment,
            wheel.rollingTorque, wheel.next, tireDamping, ignored);
```

Pass `wheel.next` back at the next step. It holds two road-frame displacements in metres. `evaluateTire` evaluates with relaxed bristles. Vehicles use the entering hub and wheel speeds. Choose `tireIntegration: 'explicit'` for the shaft drive or tread strips. Standalone PAC02 wheels also default to explicit exchange and reject an implicit request. Start at 1 ms or less and check convergence. Supply the imported `radius` as the vehicle radius. Use `tireDamping` in N s/m for a physical carrier's vertical tyre damping. A massless ray already obtains its normal force from the suspension.

#### Force and moment conventions

- Give the unloaded radius R, width and deflection d in m, nominal and actual loads in N, tangential speeds in m/s and wheel rate ω in rad/s. With no supplied d the controller inverts the static vertical law up to R. The rolling lever is r = R − d/3. Longitudinal slip is (rω − u)/(|u| + 0.1) limited to ±1. Side slip is atan2(v, |u| + 0.1) limited to ±(π/2 − 0.01). Camber is the axle tilt in radians, clipped to `camberLimit` (default π/60) for the fit. The ray and disc geometry still see the actual tilt.
- Use uppercase `Pac02Coefficient` keys in `coefficients`. Scale factors default to one, optional fit terms to zero. Supply positive `nominalLoad`, `width`, `radialStiffness` and `referenceFriction`. `pressureRatio` is actual over rated pressure. The fit uses a reference load scaled by LFZO and a pressure reference scaled by LIP. Positive road friction is clamped to 0.1–1 and rounded to float32 as in the native terrain interface. A friction value of zero selects a frictionless patch. `measuredSide` defaults to left. Fitting a measured tyre on the other side reflects the 18 asymmetric coefficients used by Chrono. Use `'symmetric'` to disable the reflection. A direct query without `side` uses the measured orientation. Vehicle wheels 0 and 2 are left.
- `useMode` 0 returns only vertical support, 1 longitudinal force and rolling moment, 2 lateral force with overturning and aligning moments, 3 both independent curves, and 4 (default) combined slip. The longitudinal curve requires PCX1, PDX1 and PKX1. The lateral curve requires PCY1, PDY1, PKY1 and PKY2. The default `combination: 'ellipse'` reduces the fitted forces in shifted slip coordinates and keeps finite pure-axis limits. `'weighted'` uses normalized cosine weights, a lateral shift, equivalent trail and residual angles and a longitudinal force lever. Supply nonzero RBX1, RCX1, RBY1 and RCY1. `longitudinalSaturation` and `lateralSaturation` report the pure curve fractions before weighting.
- Modes 3 and 4 blend trapezoidal Dahl bristle forces into the fitted forces between |u| = 1 and 3 m/s. Loss of grip or support releases both bristles. The aligning moment uses the fitted trail and residual. Overturning uses the resulting lateral force. The QSY rolling fit returns a signed moment using the speed scale √(gR), where `gravity` defaults to 9.81 m/s². This Chrono convention can yield a moment at rest and does not reverse its sign automatically in reverse. Verify reverse operation before using a forward-only fit.

#### Property file support

`loadPac02Tir(text, options)` parses text in memory. Use `[MODEL]` with `PROPERTY_FILE_FORMAT` PAC2002 or MF_05, `USE_MODE` 0–4 and optional `FITTYP` 6, 21 or 52. `FE_METHOD = 'NO'` selects fitted combined weights. YES or omission selects the ellipse. Pass `options.referenceFriction` if the calibration surface differs from 0.8. The reader accepts decimal numbers including D exponents, quoted names, $ and ! comments and SI units by default. Supported alternatives include mm, cm, inch, foot, kN, lbf, ms and matching pressure pairs in kPa, bar or psi. Angles must be radians. Duplicate fields, unsupported units, missing required coefficients and ambiguous inflation pairs fail import. Review `ignored` for unused section keys such as rim geometry, limit metadata, belt dynamics and QSX6.

The default `interpretation: 'coefficients'` uses IP and IP_NOM or INFLPRES and NOMPRES. Both pressures may be absent. It fits `[DEFLECTION_LOAD_CURVE]` pairs through the origin as F = kd + qd² with positive k and nonnegative q required. Otherwise it uses QFZ1 and QFZ2 where present or VERTICAL_STIFFNESS. QPFZ1 adjusts the stiffness at import. LCZ scales the static load. Optional `[BOTTOMING_CURVE]` pairs add piecewise linear force with a zero start and constant tail. Direct models can instead use the linear `bottoming` stop.

Use `interpretation: 'chrono10'` to reproduce the tested Chrono 10.0.0 file path. Its reader misses PDX3, resets PPX1–4, PPY1–4, QSY1, QSY2, QSY8 and QPFZ1, and uses the vertical stiffness or load table. Standard synchronization leaves the fitted camber at zero. The importer returns the suppressed keys in `ignored` and sets `camberLimit: 0`. This setting models those observed differences on well-formed files. It does not emulate parser errors or arbitrary TIR dialects. Both interpretations read optional length coefficients. Turn slip, thermal evolution and MF 6.x are outside this implementation. Keep loads and speeds within the calibration range.

#### Independent PAC02 measurements

- The [dynamometer subset](../../functions/tests/fixtures/chrono-pac02.csv) retains 250 of 910 native `ChPac02Tire` samples. Both sides cover 2–12 kN, friction 0.05–1.25, standstill, creep, reversal, ±0.18 rad tilt, all five modes and both combined-slip methods. Sixty samples use the original reader and standard synchronization. For the other 850 the host explicitly restores the omitted calibration terms and supplies clipped camber before native `Advance`. The comparison uses measured contact speeds and deflection. Peak differences were 1.01 × 10⁻¹¹ N in force, 2.91 × 10⁻¹³ N m in moment and 4.56 × 10⁻¹⁸ m in bristle displacement.
- The [straight car](../../functions/tests/fixtures/chrono-vehicle-pac02.csv) uses four unmodified native tyre file loads, the 1,200 kg split-friction rig and native shafts, converter, clutches and differential. The car travels 8.507692 m in 1,150 steps of 1 ms and finishes at 7.546963 m/s. Gear and phase agreed every step. Peak differences were 2.44 × 10⁻⁹ N in traction, 6.10 × 10⁻¹⁰ N m in axle torque and 2.90 × 10⁻¹³ m in travel.
- The [turning car](../../functions/tests/fixtures/chrono-vehicle-pac02-turn.csv) runs for 0.9 s using the restored calibration. A host calculates each ray load and prescribes spindle motion to recover the intended road-frame speeds, camber and deflection on each native disc. It applies all six tyre wrench components to the free Chrono chassis. Without spin transport the peak position difference was 1.93 × 10⁻¹³ m at 1 kHz. With transport, the host uses the instantaneous steering derivative and PhysJS predicts finite axis changes. The following peak vector errors use the first step and 10 ms intervals.

| Quantity | 1 ms | 0.5 ms |
| --- | ---: | ---: |
| Position | 4.98 µm | 2.49 µm |
| Body angular speed | 4.43 × 10⁻⁵ rad/s | 2.22 × 10⁻⁵ rad/s |
| Spin transport torque | 0.575 N m | 0.288 N m |
| Four wheel normal loads | 0.345 N | 0.173 N |
| Wheel speeds | 0.000281 rad/s | 0.000138 rad/s |

Continuous TypeScript runs and Wasm rigid steps with JSON/YAML and checkpoint restores agreed on the sampled states. Both run the tyre controller in JavaScript. The car controls test an assembled shaft and ray-suspension rig with host shift scheduling. They leave independent validation of physical carrier and irregular terrain behaviour open.

#### Transient PAC02 slip

Enable `relaxation: 'backwardEuler'` or `'exponential'` on a PAC02 tyre or in `loadPac02Tir`. The [guided car](../../examples/vehicle-pac02-transient.json) and [steering car](../../examples/vehicle-pac02-transient-turn.json) embed this [illustrative fit](../../examples/vehicle-pac02-transient.tir) using the Chrono 10 file interpretation and backward Euler. Both examples start with zero slip memory. Omitting `relaxation` retains the steady force law even when the property file contains length coefficients.

```ts
import { readFileSync } from 'node:fs';
import { loadPac02Tir, pac02RelaxationLengths, stepPac02Tire } from '@danielsimonjr/physjs';

const { tire, radius } = loadPac02Tir(
  readFileSync('examples/vehicle-pac02-transient.tir', 'utf8'),
  { interpretation: 'chrono10', relaxation: 'backwardEuler' }
);
const lengths = pac02RelaxationLengths(tire, radius, 4200);
let bristles: readonly number[] = [0, 0];
let slip: readonly number[] = [0, 0];
for (let i = 0; i < 120; i++) {
  const b = stepPac02Tire(tire, {
    radius, normalLoad: i < 100 ? 4200 : 2800, friction: 0.8, side: 'right',
    longitudinalSpeed: 12, lateralSpeed: i < 60 ? 0 : 0.9,
    angularSpeed: i < 100 ? 41 : 31,
  }, bristles, 0.001, slip);
  bristles = b.next;
  slip = b.nextSlip!;
  if (i === 100) console.log(lengths, b.slipRatio, b.relaxedSlipRatio, b.longitudinalForce);
}
```

The two lengths are in metres. For vertical load F, unloaded radius R, clipped axle tilt γ, scaled reference load F₀ = nominalLoad × LFZO and q = F/F₀ − 1, the fits are

- σₓ = (F/F₀) (PTX1 + PTX2 q) exp(PTX3 q) R LSGKP
- σᵧ = PTY1 sin(2 atan(F/(PTY2 F₀))) (1 − PKY3 |γ|) R LFZO LSGAL

Use mode 3 or 4 and positive PTX1, PTY1 and PTY2. The positive scaling factors LSGKP and LSGAL default to one. PTX2, PTX3 and PKY3 default to zero. Choose coefficients such that both lengths remain finite and positive throughout loaded operation. An invalid length aborts the exchange before loads or tread histories are written. `pac02RelaxationLengths(tire, radius, normalLoad, camber)` also works with a steady tyre containing those coefficients. Camber defaults to zero. The function returns zero lengths at zero load.

The transported quantities z are the longitudinal ratio and the tangent of the side slip angle. Their targets z* come from the current kinematic slips. Each obeys dz/dt = |u| (z* − z) / σ. For h = |u| Δt / σ the fraction of the remaining difference covered this step is h/(1 + h) with backward Euler and 1 − exp(−h) with `'exponential'`. The latter is exact for constant inputs. Both hold the entering speed, load, slip targets and geometry fixed. Wheel and chassis exchange stays explicit. At zero forward speed the transport states hold, including during pure spin. The low-speed bristles still evolve from instantaneous contact slip. Loss of support or zero road friction clears both histories, including on individual tread strips. Soil-only contact uses the terrain shear law.

`slipRatio` and `slipAngle` remain kinematic. The fitted force and moment laws use `relaxedSlipRatio` and `relaxedSlipAngle` (rad). `longitudinalRelaxationLength` and `lateralRelaxationLength` report the current lengths. The wheel report averages strip values by normal load. Use each strip's own state for replay. For a prescribed wheel carry both `next` (bristle displacements in metres) and `nextSlip` (ratio and angle in radians). `evaluateTire` has no history or timestep and rejects transient models.

#### Direct lengths and composed transient checks

Chrono 10.0.0 provides `ChPac02Tire::CalcSigmaK` and `CalcSigmaA`. Its standard tyre step does not integrate these relaxation states. Only the [84 length measurements](../../functions/tests/fixtures/chrono-pac02-lengths.csv) directly query those native fits. The probe synchronized a flat spindle at 12 loads from 0.1 to 18 kN, supplied seven fitted tilts from −0.12 to +0.07 rad clipped to ±π/60 and called both methods. Peak difference was below 1.12 × 10⁻¹⁶ m. At 4,200 N and zero tilt the lengths were 0.422240 and 0.535946 m.

The trajectory controls compose native tyre forces with a separate `ChExternalDynamicsODE` for each tyre. The host supplies the two transport equations, uses native length and slip inputs and feeds the evolved slip back to `ChPac02Tire::Advance`. Chrono full implicit Euler solved each step to an equation residual below 5 × 10⁻¹⁵. These controls use the standard reader with zero fitted camber. They check the assembled equations and integration on a synthetic calibration. They provide no experimental validation of tyre transients.

- The [bench samples](../../functions/tests/fixtures/chrono-pac02-transient.csv) come from 1,800 steps at 1 and 2 kHz with load changes, braking, creep, standstill, reversal, lift and touchdown. At 101 ms in the 1 kHz run the kinematic ratio had changed to −0.18386 while the transported value was still +0.05566, producing +2,149.13 N traction. At zero forward speed from 360 to 400 ms the transported pair held while the bristle forces changed. Peak differences were 2.47 × 10⁻¹⁰ N in force, 3.06 × 10⁻¹² N m in moment and 2.05 × 10⁻¹⁵ rad in transported angle. Separate constant-input tests check exponential transport and first-order convergence of backward Euler.
- The [guided car](../../functions/tests/fixtures/chrono-vehicle-pac02-transient.csv) travelled 8.505192 m and reached 7.544303 m/s. Gear and phase agreed for all 1,150 steps. Peak differences were 2.10 × 10⁻⁹ N in traction, 6.37 × 10⁻¹⁰ N m in axle torque and 2.97 × 10⁻¹³ m in travel.
- The [steering car](../../functions/tests/fixtures/chrono-vehicle-pac02-transient-turn.csv) used the same 0.9 s free-chassis manoeuvre as the steady test above. Peak position difference without spin transport was 1.86 × 10⁻¹³ m at 1 kHz. With spin transport, reducing the step from 1 to 0.5 ms reduced peak position error from 7.371 to 3.684 µm, axle torque error from 0.165 to 0.081 N m and the norm of four normal load differences from 0.347 to 0.174 N. The reference evaluates instantaneous steering derivatives. PhysJS uses finite axis changes. Continuous TypeScript and checkpointed Wasm rigid runs agreed on sampled states with the same JavaScript tyre controller.

The linked trajectory files contain regression subsets. These tests cover flat terrain, prescribed vertical load or massless ray suspension and two slip states. They leave transient tyre measurements on uneven roads, turn slip and distributed carcass modes open.

### TMeasy with load-dependent slip and tread memory

Use [vehicle-tmeasy.json](../../examples/vehicle-tmeasy.json) with `createVehicle` or as the `options` of a named wheeled controller in a JSON or YAML scenario. The example is an illustrative calibration. With the default massless ray, the suspension supplies the normal force. `radialStiffness` estimates tyre deflection from that load to determine rolling radius and contact length. It adds no second vertical force. The wheel solve uses the loaded radius for longitudinal slip and axle reaction torque.

The vehicle-level `tireIntegration` option selects TMeasy, TMsimple, PAC89, PAC02 or Chrono Fiala sampling. PAC02 and Chrono Fiala use explicit exchange. For the other three models the default `'implicit'` uses end-step slip and rolling moment. Choose `'explicit'` to sample slip, tread motion and the rolling moment at the entering hub and wheel speeds, as in a Chrono force-element tyre exchange. The controller advances the tread once, balances axle, contact, brake and rolling torques to update wheel speed, then advances wheel angle at the new speed. The rigid solver receives the sampled forces and moments. Explicit exchange can make stiff tyres or low-inertia wheels oscillate at coarse timesteps. Start at 1 ms or less, repeat at half the step, and check wheel speed and energy as well as position.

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

### TMsimple combined slip

Use `tire.model: 'tmsimple'` to specify a tyre from measured force levels and the initial slope. [vehicle-tmsimple.json](../../examples/vehicle-tmsimple.json) is a complete split-friction car with a shaft drive. Load it as a scenario and use the wheeled controller named `road`. The same options work in YAML. With an inertial wheel you can use either integration method, including with physical carriers, camber, four-point or envelope contact. The shaft drive and tread strips require explicit integration.

Each of `longitudinal` and `lateral` takes three pairs at nominal and twice nominal load. Supply `stiffness` in N per unit of normalised slip, and `peakForce` and `slidingForce` in N. All values must stay positive and sliding force must stay at or below peak through the entire load range. TMsimple derives the slip at the peak and approaches sliding asymptotically. It rejects `peakSlip`, `slidingSlip` and `trail`. Its aligning moment is zero. The rolling resistance coefficient defaults to 0.01.

At load fraction q = min(normal load, `maxLoad`) / `nominalLoad`, each measured pair (a,b) gives q × [a + (q − 1) × (b/2 − a)]. Resolve each longitudinal and lateral pair along the unit slip direction (x,y) by taking the norm of (x × longitudinal, y × lateral). This gives initial slope K, peak P and sliding force F. For normalised slip magnitude s the handling force opposes slip velocity with magnitude

```text
A = π − asin(F/P)
force = (road friction / referenceFriction) × P × sin(A × (1 − exp(−s K / (P A))))
```

The road scales the whole force curve including its slope. The handling contribution at exactly zero slip uses its continuous limit of zero. The low-speed Dahl tread, signed-speed blend, positive road coefficient clipping, vertical and rolling laws, optional startup and contact state follow the conventions above. Zero-grip roads clear both tread displacements. For a single prescribed wheel, `evaluateTire` gives a relaxed sample. Use `stepTMsimpleTire` for a time series and carry `next` forward.

```ts
import {
  estimateTMsimpleTire, stepTMsimpleTire, tmsimpleNormalForce,
} from '@danielsimonjr/physjs';

const { radius, tire, tireDamping } = estimateTMsimpleTire({
  category: 'passenger', ratedLoad: 6200, mass: 11, width: 0.205,
  aspectRatio: 0.7, rimDiameter: 0.4064, pressureRatio: 0.8,
});
const deflection = 0.025;
const f = stepTMsimpleTire(tire, {
  radius, deflection, normalLoad: tmsimpleNormalForce(tire, radius, deflection),
  friction: 0.7, longitudinalSpeed: 12, lateralSpeed: 0.9, angularSpeed: 14 / radius,
}, [0, 0], 0.001);
console.log(f.longitudinalForce, f.lateralForce, f.next, tireDamping);
```

`estimateTMsimpleTire` uses passenger 70-series or truck 80-series reference curves. Pass rated load in N, tyre mass in kg, dimensions in metres, aspect ratio as section height divided by width and `pressureRatio` as actual divided by rated pressure, default 1. The nominal handling load is half the rated force times pressure ratio to the power 0.8. Radial stiffness is rated force divided by 16% of section height. The rim stop begins 10 mm above the rim radius, so the section must be taller than 10 mm. The default `dampingRatio` is 0.5. Copy `radius` and `tire` to the vehicle and `tireDamping` in N s/m to its physical suspension. Supply wheel inertia separately. These are static estimates with no load-index conversion or evolving inflation pressure.

#### Independent TMsimple measurements

Three Chrono 10.0.0 controls use native `ChTMsimpleTire` at 1 ms. The linked fixtures keep short regression samples from the full runs.

- [Wheel forces](../../functions/tests/fixtures/chrono-tmsimple.csv) cover 250 combined-slip points from 2 to 12 kN and road coefficients 0.05 to 1.25, 32 consecutive stop and reversal samples, and 30 camber and startup samples through ±0.18 rad. Peak differences were 2.96 × 10⁻¹¹ N force, 1.43 × 10⁻¹⁴ N m moment and 6.94 × 10⁻¹⁸ m tread displacement. The prescribed test uses native deflection and projected contact velocities (`contactU`, `contactV`) alongside the raw hub velocities (`u`, `v`). For example the native disc projects 9 m/s to 8.85459 m/s at 0.18 rad. This isolates the force law. The ordinary PhysJS wheel ray and Chrono's single-point disc can give different contact geometry.
- [Load and pressure estimates](../../functions/tests/fixtures/chrono-tmsimple-estimates.csv) compare `GuessPassCar70Par` and `GuessTruck80Par` at 80%, 100% and 115% inflation. All six parameter sets matched at binary64 precision. The maximum force difference at 25 mm compression was 2.73 × 10⁻¹² N.
- [Shaft-driven car](../../functions/tests/fixtures/chrono-vehicle-tmsimple.csv) repeats the supported 1,200 kg split-friction test with four TMsimple tyres at 3 kN each. All shift phases agreed across 1,150 steps including lockup, coasting and braking. Peak differences were 1.97 × 10⁻⁹ N traction, 5.51 × 10⁻¹⁰ N m axle reaction, 1.07 × 10⁻¹¹ rad/s shaft speed and 3.29 × 10⁻¹³ m travel. The car reached 8.423604 m at 7.419111 m/s. Continuous TypeScript and the Wasm rigid stepper with five checkpoint restores gave identical samples. Both use the same JavaScript tyre controller. The supported rig tests straight-line motion and keeps the body level under constant normal loads.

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

Both configured camber and envelope contact require TMeasy, TMsimple, PAC89, PAC02 or Chrono Fiala `width`. Providing that width activates a tilted-axle contact frame even with a ray. The forward direction is the normalized cross product of the spin axis and the contact normal. The normal crossed with forward gives lateral. For TMeasy and TMsimple, measured `wheel.tire.camber` is the signed angle γ of the spin axis above the contact plane, including chassis roll and road bank. For tread width w, radial stiffness d₁, quadratic coefficient d₂ and deflection h, the overturning moment about forward is −γ w² (d₁ + 2 d₂ h) / 12 in N m. These two models project velocity into the tilted contact frame without a separate camber thrust term. PAC89 and PAC02 use their respective clipped camber, lateral thrust and overturning laws above.

For a prescribed tyre, supply `camber` and optionally `deflection` in `evaluateTire`, `stepTMeasyTire`, `stepTMsimpleTire` or `stepPac89Tire`. Use `tmeasyNormalForce(tire, radius, deflection)`, `tmsimpleNormalForce` or `pac89NormalForce` for the static force in N. At compression h in [0, R], this force is d₁ h + d₂ h², plus `bottoming.stiffness` × max(0, h − R + `bottoming.radius`) when enabled. The stop increases vertical force without increasing tread roll stiffness. Supplying a separate `normalLoad` permits damping or other externally calculated loads. When deflection is omitted, PhysJS inverts this static law up to h = R.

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

For massless envelope contact, the hub starts at full droop along chassis −Y. The solver lifts it along world +Y until the suspension spring force equals the radial tyre force. It reuses the profile for a monotone bisection over the available `restLength`. At the upper travel stop, additional tyre compression increases normal force. The controller then subtracts `damping` times relative hub speed along the road normal and releases the wheel if the result is nonpositive. `contact.compression` reports suspension travel. `envelope.depth` reports tyre deflection. `hit.distance` measures from the vertical query origin, one radius above the prescribed centre or one radius plus the full stroke above the drooped centre.

At a gap or joint between separate road bodies, each body's share of the total overlap weights its velocity, conveyor motion, friction coefficient and opposite contact wrench. The dynamic road term in the wheel response uses the sum of squared shares divided by the respective masses. The largest contributor supplies the common frame. Each body uses the projected point if it lies on that body and its deepest sampled point otherwise. Separate colliders on the same body share one support and use the material at the selected point.

Use this approximation for upward-facing terrain. A longitudinal profile can miss features thinner than the sampling interval. A single profile omits tread-width variation. All profiles exclude overhangs and tyre sidewall impacts. Centres below the bottom-point surface and overlaps larger than half the disc are outside the supported range. A rolled chassis still uses world-vertical suspension travel with massless envelope contact. The spindle offset and default steering angle are prescribed. A [double wishbone](#double-wishbone-suspension) also moves the carrier frame. By default wheel spin uses the scalar longitudinal traction and rolling torque balance. The optional [projected spindle torque](#spindle-torque-from-the-contact-wrench) also accounts for the contact lever. The controller transfers the spin change about the tilted axle and applies the contact couples in the local road frame.

### Single-point disc contact

Use `tireContact: 'singlePoint'` for a Chrono-style rolling disc on a +Y-up road. This method uses the axle direction and road grade to position the tyre force. A chassis-down ray can be sufficient when the axle stays level. Use [four-point contact](#four-point-disc-contact) to sample a neighbourhood or [tread strips](#contact-across-the-tread) for independent, simultaneous shoulder loads. All three disc methods use a width-equipped TMeasy, TMsimple, PAC89, PAC02 or Chrono Fiala tyre.

```ts
import { sampleTireSinglePoint } from '@danielsimonjr/physjs';

const angle = 0.11;
const patch = sampleTireSinglePoint(world, {
  center: [0, 0.304, 0], axle: [Math.cos(angle), Math.sin(angle), 0], radius: 0.32,
}, { excludeBody: chassis });
if (patch) console.log(patch.depth, patch.foot.point, patch.hit.point, patch.camber);
```

For a unit positive spin axis a and upward vector u, the lowest radius points along a × normalize(a × u). The first vertical sample under the end of this radius gives a surface point P and normal n. Project n into the disc plane and normalize the result to get b. For a centre C and unloaded radius R, the gap is g = (C − P) · b. Compression is R(n · b) − g. On level ground with axle tilt γ and height h this gives (R − h) cos γ − R sin² γ.

A second vertical sample through C − g b gives the contact point, material and normal. At a grade break the first probe determines compression and the second determines the entire support reaction. Only the second surface carries load. On a physical carrier the centre is its hub. A massless spring lifts the centre vertically until spring and tyre forces balance or the travel limit takes the remaining load. The force balance precedes damping. While loaded, `wheel.singlePoint` exposes the solved centre, `depth`, `foot`, `hit`, signed `camber` and orthonormal `forward` and `lateral` axes. As with the envelope query, `hit.distance` is measured from the terrain ray origin.

A terrain hole at either probe releases contact. The standalone query excludes sensors and disabled geometry, respects the query filter and rejects vertical axles. Tangency, a solved centre at or below the first road point, a nonpositive gap, a downward projection axis or a degenerate frame produces no contact. This is a centreline height-field model. It cannot resolve overhangs, sidewalls or a narrow obstacle missed by both samples.

[180 prescribed poses](../../functions/tests/fixtures/chrono-single-point.csv) compare the query with Chrono 10.0.0 `ChTire::DiscTerrainCollision1pt`. They use the same five terrain shapes and angles as the [four-point checks](#independent-four-point-measurements). The 120 contacts, 60 misses and all final friction coefficients agreed. Maximum depth and point differences were 2.78 × 10⁻¹⁶ m and 1.50 × 10⁻¹⁶ m. Chrono's returned frame can contract with camber. PhysJS keeps a unit road normal and an orthonormal tangent frame for load application. Peak Euclidean differences in the forward and normal vectors were 0.04453 and 0.04482. This can affect slip, load and moment, especially on a bank.

#### Spindle torque from the contact wrench

Set `spindleTorque: 'contactMoment'` and `tireIntegration: 'explicit'` with `singlePoint`, `fourPoint` or a single `envelope` profile. Omit `treadStrips`. The default `'effectiveRadius'` keeps the usual rolling couple minus longitudinal force times rolling radius. Both methods use the tyre law's own rolling radius for slip.

The projected method sums (Pᵢ − C) × Fᵢ about the hub over the actual support points and adds the tyre's rolling, overturning and aligning couples. `wheel.spindle.moment` reports this vector in world axes. `wheel.spindle.axleTorque` is its signed projection onto a, in N m. These fields are absent when unloaded. The projection feeds the wheel's brake and drive balance or the physical shaft network. Each dynamic road receives its opposite force and contact couple. The carrier reacts the contact wrench less the angular momentum stored in wheel spin. Use `spinTransport: true` to include changes of axle direction. Deformable soil already uses its full hub wrench through `soilTorque`.

### Four-point disc contact

Use `tireContact: 'fourPoint'` with a TMeasy, TMsimple, PAC89, PAC02 or Chrono Fiala tyre and positive `width` to select the Chrono 10 four-point contact model. It produces one patch per wheel with an individual tread history for models with bristles. Massless suspension and physical carriers support either integration scheme for TMeasy, TMsimple and PAC89. PAC02 and Chrono Fiala use explicit exchange. Leave `treadStrips` unset. The [four-point example](../../examples/vehicle-four-point.json) drives across a 35 mm high, 110 mm long cleat. The chassis has a fixed heading of +0.23 rad and all four axles have +0.11 rad camber.

```ts
import { readFileSync } from 'node:fs';
import {
  applyVehicle, getVehicleState, loadScenario, setVehicleState, step,
} from '@danielsimonjr/physjs';

const { world, controllers } = loadScenario(
  readFileSync('examples/vehicle-four-point.json', 'utf8'), 'json'
);
const car = controllers.get('controller');
if (car?.type !== 'wheeled') throw Error('expected vehicle');
const vehicle = car.vehicle;
setVehicleState(vehicle, { ...getVehicleState(vehicle), wheelSpeeds: [12.5, 12.5, 12.5, 12.5] });
for (let i = 1; i <= 180; i++) {
  const drive = i <= 60;
  const input = { gear: drive ? 1 : 0, throttle: drive ? 0.5 : 0, brake: i > 120 ? 0.4 : 0, steering: 0 };
  const wheel = applyVehicle(world, vehicle, input, 0.001).wheels[1]!;
  const patch = wheel.fourPoint;
  if (i % 5 === 0) console.log(i, patch?.samples.length, patch?.depth, wheel.contact?.normalLoad);
  step(world, 0.001);
}
```

The front-right wheel has three accepted probes at 65 ms. At 70 ms the contact is on the cleat with four probes, about 43.2 mm of deflection and 9925 N of load. These values describe contact at the beginning of each sampled step. The tyre later unloads and leaves the road.

For a prescribed hub, call `sampleTireFourPoint(world, { center, axle, radius, width }, filter)`. The hub centre and unit spin direction use world coordinates, with +Y up. The sampler normalizes the supplied axle, ignores sensors and disabled geometry, and returns `undefined` for unsupported wheels. A vertical axle is invalid. It returns geometry before damping. On an attached wheel, `wheel.fourPoint` reports the same fields while carrying positive load.

#### How the probes select one contact

1. Sample the surface below the lowest point on the tilted disc. Keep this initial terrain point as the plane origin. Project the surface normal onto the disc plane and normalize it.
2. Measure from the hub at +0.1 R and −0.1 R along the initial rolling direction, then at +0.3 W and −0.3 W along the axle, where R is radius and W is width. For each offset, compare the distance to the circular boundary with the distance to the reference plane along the current normal. Keep positive penetrations on available terrain. An accepted projection replaces the normal for the next probe with the actual surface normal at its projected location. This order matters on changing grades.
3. Average the accepted depths. Query the terrain again at the mean horizontal projection. This final `hit` supplies the normal, point, material and road motion for the whole tyre, including the opposite reaction on a moving surface. The `samples` array contains the contributing probe names, depths and individual hits. Its length can be less than four.

On level terrain with an upright wheel at height H, the longitudinal pair has penetration √(R² − (0.1 R)²) − H. The transverse pair uses 0.3 W in place of 0.1 R. Only positive values enter the mean. At R = 0.32 m, W = 0.20 m and H = 0.317 m, the longitudinal pair alone contributes about 1.40 mm of penetration.

The probe count can change abruptly. A raised edge with the same normal as the base road can be missed if the disc bottom stays over the base. For independently loaded shoulder regions or split grip across the width use [tread strips](#contact-across-the-tread). The four-point model requires terrain under both the disc bottom and the final averaged projection. PhysJS skips unavailable intermediate probes. A prescribed hub at or below the initial surface, a degenerate frame or penetration beyond the radius gives no patch. The massless suspension brackets the balance of radial and spring forces over the available lift, keeping the loaded side. A change in active probes can make this balance discontinuous or admit more than one root. Prefer a physical carrier when crossing repeated steps or if travel changes abruptly.

### Contact across the tread

[vehicle-tread.json](../../examples/vehicle-tread.json) places a 60 mm cleat under the positive-X shoulder of each tyre. Its centreline stays on flat ground. The car drives, coasts and brakes with free forward and vertical translation. Inspect the moment about the forward axis to see how the uneven load would roll a free upright.

```ts
import { readFileSync } from 'node:fs';
import { applyVehicle, loadScenario, step } from '@danielsimonjr/physjs';

const { world, controllers } = loadScenario(
  readFileSync('examples/vehicle-tread.json', 'utf8'), 'json'
);
const car = controllers.get('controller');
if (car?.type !== 'wheeled') throw Error('missing vehicle');
for (let i = 1; i <= 180; i++) {
  const drive = i <= 60;
  const input = { gear: drive ? 1 : 0, throttle: drive ? 0.5 : 0, brake: i > 120 ? 0.4 : 0, steering: 0 };
  const wheel = applyVehicle(world, car.vehicle, input, 0.001).wheels[1]!;
  const tread = wheel.tread!;
  if (i % 10 === 0) {
    console.log(i, wheel.contact?.normalLoad, tread.moment[2], tread.strips.map(s => s.normalLoad));
  }
  step(world, 0.001);
}
```

Set `tireContact: 'envelope'`, `tireIntegration: 'explicit'` and an integer `treadStrips` from 1 through 64. Use a TMeasy, TMsimple, PAC89, PAC02 or Chrono Fiala tyre with a positive `width`. Omit `treadStrips` for single-profile telemetry and the integration methods supported by the chosen tyre. The strip model samples entering speeds, so check convergence from 1 ms or smaller for light wheels or stiff tyres.

For N strips across width W, strip j starts at offset W × ((j + ½)/N − ½) along the wheel's positive spin axis. Increasing indices follow the same axis on both sides of the vehicle. Steering and camber rotate this axis. Each strip samples its own 101-point longitudinal profile. To query a prescribed hub without applying loads, use `sampleTireTread(world, { center, axle, radius, width, strips: 5 }, filter)`. It returns contacts in index order with `index`, `offset` and `envelope`, omitting unsupported strips. The same terrain and filter rules apply as for `sampleTireEnvelope`.

The strips share one spindle. With physical carriers, each sees the velocity at its offset centre. With massless suspension, one vertical lift balances the spring against the sum of static radial reactions. Each local depth supplies a full-width equivalent load to the full tyre calibration. Each resulting force and couple contributes 1/N, including the viscous reaction. For TMeasy and TMsimple the local camber couple uses width W/N. PAC89, PAC02 and Chrono Fiala weight the full-width fitted couples by 1/N. Offset normal forces contribute the remaining roll moment. Each strip tracks its own tread deformation, road velocity, conveyor motion, friction and release. Uneven longitudinal grip can therefore steer a physical rack. The controller sums traction times each local effective radius and the rolling torques, then applies drive and braking once to the common wheel inertia. Dynamic supports receive opposite forces and couples at their actual points.

- `wheel.tread.strips` contains the loaded strips after damping, with their geometry, mixed friction, `normalLoad`, world `force`, free `couple`, `rollingTorque` and local `tire`. Their reported forces and moments already include the width fraction. An airborne wheel has an empty strip list.
- `wheel.tread.moment` is the total road moment in world N m about `tread.center`, including force levers. `axleTorque` is the scalar torque from traction and rolling resistance used in the wheel-speed update. `meanDepth` averages deflection across all strips with zero for unloaded strips.
- `wheel.contact` sums the normal loads and world forces. Its `hit` identifies the most loaded strip's primary support. Inspect the individual `strip.envelope.supports` for actual contact points. `wheel.tire` sums the local force and couple components, uses `meanDepth` for deflection and reports load-weighted means for slip, effective radius, camber and utilization. For different surface normals use the world force and hub moment.

The strips approximate independent columns. They share no lateral carcass deformation or pressure redistribution. Narrow features can fall between sample centres. Repeat with more strips and check the resulting moment as well as normal load. The number of height probes grows linearly with N.

### Unsprung wheel carriers

[vehicle-suspension.json](../../examples/vehicle-suspension.json) drives over matching 60 mm cleats. It uses four 40 kg carriers and a 1200 kg sprung chassis, for a total of 1360 kg. The example locks chassis rotation and side motion to isolate heave. Remove those locks to let the struts transfer pitch and roll loads.

Add `suspension` to a TMeasy, TMsimple, PAC89, PAC02 or Chrono Fiala vehicle for ray, single-point, four-point or envelope contact. Without this option the suspension remains massless. By default, `createVehicle` adds four ordinary dynamic bodies and four prismatic joints to the world. Each carrier moves independently along chassis −Y. Its initial velocity includes the motion of the chassis about its centre. Supply the sprung mass and inertia on the chassis, excluding the carriers.

| Field in `suspension` | Meaning |
| --- | --- |
| `unsprungMass` | Positive mass of one wheel and carrier in kg. |
| `inertia` | Three positive principal moments of one carrier in the chassis axes, in kg m². The driveline still uses `wheelInertia` for relative spin. |
| `initialLength` | Initial mount-to-hub distance in m. Defaults to `restLength`. |
| `limits` | Minimum and maximum lengths in m. Both must be nonnegative, strictly increasing and include the initial length. Defaults to [0, `restLength`]. |
| `tireDamping` | Normal damping in N s/m between tyre and road. Defaults to zero. |
| `wishbone` | Optional [double wishbone](#double-wishbone-suspension) geometry, arm inertias and bearing compliance. |
| `frontMacPherson` | Optional [MacPherson front suspension](#macpherson-front-suspension) with lower arms, telescoping struts and inclined steering axes. |
| `rearTrailingArm` | Optional [semi-trailing rear suspension](#semi-trailing-rear-suspension) with swept hinges and independent spring geometry. |
| `rearLeafAxle` | Optional [leaf-sprung rear axle](#leaf-sprung-rear-axle) for a rigid beam with coupled heave and roll. |
| `rearThreeLinkAxle` | Optional [three-link solid rear axle](#three-link-solid-rear-axle) with upper triangle, lower rods and passive roll steer. |
| `shock`, `antiRoll` | Optional [offset shocks and axle bars](#anti-roll-bars-and-offset-shocks) for guided or wishbone carriers. |
| `steering` | Optional [rack, tie rods and front kingpins](#physical-steering-rack) for guided carriers, wishbones or MacPherson struts. |

```ts
import { readFileSync } from 'node:fs';
import {
  applyVehicle, getVehicleSuspensionState, loadScenario, step,
} from '@danielsimonjr/physjs';

const source = readFileSync('examples/vehicle-suspension.json', 'utf8');
const { world, controllers } = loadScenario(source, 'json');
const car = controllers.get('controller');
if (car?.type !== 'wheeled') throw Error('expected a wheeled controller');
for (let i = 0; i < 500; i++) {
  const coast = { throttle: 0, brake: 0, gear: 0, steering: 0 };
  const report = applyVehicle(world, car.vehicle, coast, 0.001);
  step(world, 0.001);
  const front = getVehicleSuspensionState(world, car.vehicle)[0]!;
  if (i % 50 === 0) {
    console.log(front.length, front.springForce, report.wheels[0]?.contact?.normalLoad);
  }
}
```

The tyre and suspension now carry different loads. At the beginning of a step the controller measures the carrier's hub position and velocity. A ray measures the distance to the road from this hub along chassis −Y. Single-point, four-point and envelope modes use the hub directly for the disc measurements. In each mode, the normal load is the static tyre force minus `tireDamping` times the relative normal speed. Nonpositive load releases the patch. The carrier receives the force at the patch, contact moments and a reaction for the change in wheel spin. The road receives the opposite contact wrench. The tangential slip solve includes the carrier mass in the quarter-car inertia estimate.

The rigid step solves each strut, its travel stops and the other joint and contact constraints together. For strut length L and extension speed v, the spring and damper apply `stiffness` × (`restLength` − L) − `damping` × v along chassis −Y to the carrier, with an opposite load on the chassis. The solver uses end-of-step velocity and predicted length L + Δt v. A compressed spring can accelerate the wheel even after it leaves the road.

Read `getVehicleSuspensionState(world, vehicle)` after stepping for length, extension speed, compression, total guide force, combined spring and damper force, and stop force. Positive axial force pushes the wheel away from the chassis. The first call before any step reports zero reactions. Wheel order is the same as `applyVehicle`. Its `contact.compression` is the entering strut compression. `wheel.tire.deflection` is radial tyre deformation.

Each entry of `vehicle.struts` exposes a carrier `body` and a `joint` handle. The prismatic guide uses a force-based servo with an effectively uncapped effort. To change the front-left spring setting, call `setJointServo(world, vehicle.struts![0]!.joint, 0.39, 30000, 1800, 20000)`. This sets the free length to 0.39 m, stiffness to 30000 N/m, damping to 1800 N s/m and caps spring and damper force at 20000 N. The default guide locks relative rotation of the carrier. With a rack, the front uprights can steer around their kingpins. The carriers start without collision shapes. The wheel queries ignore the chassis and all its carriers.

Use `setVehicleEnabled(world, vehicle, false)` to pause the whole assembly and `true` to resume. Disabling only the chassis leaves the other bodies free. Call `detachVehicleSuspension(world, vehicle)` before removing the chassis to retire the controller, carriers and their attached joints. Detaching leaves the chassis in the world. Removing a guide or carrier independently invalidates `applyVehicle` and named scenario checkpoints.

The axial spring is implicit. Radial contact and damping use the sampled hub state once per call. Start with a 1 ms step for this example. Reduce it for lighter carriers, stiffer tyres or sharper road features, and check convergence. Use the optional wishbone linkage below for physical control arms and camber change.

### Double wishbone suspension

Use [vehicle-wishbone.json](../../examples/vehicle-wishbone.json) to model changes in camber and track width as the wheel travels. The example drives four physical uprights over 60 mm cleats. The chassis has 1200 kg sprung mass. Each corner adds a 40 kg upright and two 4 kg arms, for a vehicle mass of 1392 kg. The tyre requires TMeasy `width`. Ray, single-point, four-point and envelope contact are supported.

```ts
import { readFileSync } from 'node:fs';
import { applyVehicle, getVehicleSuspensionState, loadScenario, step } from '@danielsimonjr/physjs';

const { world, controllers } = loadScenario(
  readFileSync('examples/vehicle-wishbone.json', 'utf8'), 'json'
);
const car = controllers.get('controller');
if (car?.type !== 'wheeled') throw new Error('missing car');
const coast = { gear: 0, brake: 0, throttle: 0, steering: 0 };
for (let i = 1; i <= 300; i++) {
  applyVehicle(world, car.vehicle, coast, 0.001);
  step(world, 0.001);
  const right = getVehicleSuspensionState(world, car.vehicle)[1]!;
  if (i % 50 === 0) {
    console.log(right.length, right.linkage!.camber, right.linkage!.upper.pivotForce);
  }
}
```

For this run, the right front spring length at 100 ms is about 0.27638 m and the upright angle is +0.01957 rad. Across 300 steps the largest outer ball separation is under 2.4 micrometres with 32 solver iterations. The tolerances depend on the step size, loads and mass ratios.

#### Geometry and forces

Add `suspension.wishbone` to the physical carrier settings. Define the geometry at `initialLength` with the carrier frame aligned to the chassis. Each arm's centre of mass lies halfway between its inboard eye and its outboard ball. The model mirrors the locations across the chassis and uses the same dimensions at each axle.

| Field | Interpretation |
| --- | --- |
| `height` | Positive spacing of the outer ball joints in metres. Their local offsets from the hub are [0, ±height/2, 0] |
| `upper`, `lower` | Each needs positive `span` in metres, positive `mass` in kg and three positive principal moments `inertia` in kg m² about the arm midpoint in the initial chassis axes. Optional signed `rise` defaults to zero |
| `bushing` | Optional diagonal `stiffness` in N/m and `damping` in N s/m for both inboard bearings. Give three positive stiffnesses and three nonnegative damping coefficients in chassis XYZ order |

With side s = −1 on the left and +1 on the right, the vector from the eye to the ball at assembly is [s × span, rise, 0]. Keep the upper eye above the lower eye. Positive rise puts the ball above its eye. Omit `bushing` for rigid hinges along chassis +Z. With compliant eyes, each arm can also translate against its three spring-damper pairs. For a linear bushing with relative pivot displacement d and speed v, the force on the arm in each chassis direction is −k d − c v, evaluated implicitly. The opposite reaction loads the chassis.

Both arms connect to the carrier through spherical joints. A generic joint between chassis and carrier suppresses the remaining steering rotation about chassis Y unless the front upright has a tie rod. By default it also supplies the suspension spring, damper and travel stops along chassis −Y at the moving hub. Thus `length` is the projected mount-to-hub distance. Unequal arms can produce camber without a prescribed curve. With equal horizontal arms of span a, an upward displacement u gives inward travel a − √(a² − u²) and zero camber in the rigid planar case.

The wheel frame now follows the moving upright. The controller applies either the prescribed steering angle or the physical upright yaw, followed by any authored `camber` offset. `wheel.tire.camber` includes those angles and the road normal. Contact speed uses the actual moving hub. Ray direction remains chassis −Y. Envelope profiles remain world-vertical. The tangential response estimate uses one quarter of sprung mass plus the carrier and both arm masses. The full rigid solve transfers each tyre force and moment through the actual joint geometry.

#### Readback, tuning and limits

- Each `vehicle.struts[i].wishbone` has an `upper` and a `lower` arm. Each exposes a rigid `body`, an inboard `pivot` and an outer `ball` joint. Use `setJointAxisMotor(world, strut.joint, 'LinX', { target: 0.4, stiffness: 30000, damping: 1800, maxEffort: 20000 })` to tune the guided spring. This joint's first axis points down. A compliant inboard pivot's `LinX`, `LinY` and `LinZ` instead follow chassis XYZ.
- `getVehicleSuspensionState(...)[i].linkage.camber` is the angle of upright +X above the chassis XZ plane, in radians before any prescribed steering or spindle tilt. This includes physical steering of the upright. Each arm reports `angle` about chassis +Z in rad, `speed` in rad/s, pivot `deflection` and `deflectionRate` in chassis axes, and `ballGap` in metres. The linear bushing's `elasticEnergy` and `dampingPower` give ½ Σ k d² in J and Σ c v² in W. The figures assume the supplied passive, uncapped force drives.
- `pivotForce` acts on the arm at its eye. `ballForce` acts on the upright. Both use world axes and newtons. The top-level `force` on the carrier sums the two ball forces, the guide reaction and any direct linkage forces from the latest solve. Compare it with carrier mass times acceleration after accounting for gravity and applied loads.
- Wheel queries ignore the controller's arms and carriers. `setVehicleEnabled` and `detachVehicleSuspension` include all twelve suspension bodies. A [scenario checkpoint](VEHICLE_SCENARIOS.md#running-and-replaying) saves their poses, bearing settings and reactions. Removing any pivot or ball independently invalidates the controller.

This symmetric linkage uses diagonal translational bushings and a projected hub spring by default. It omits bearing clearance and nonlinear rubber hysteresis. The arms start without colliders. Check clearances and reachable travel throughout the intended stroke. A toggle or incompatible travel limits can jam the linkage. Monitor `ballGap` and refine the step and solver iterations, especially with soft mounts, heavy uprights or strong impacts.

### MacPherson front suspension

[vehicle-macpherson.json](../../examples/vehicle-macpherson.json) places a steering rack and two telescoping front struts on a vertically guided car. Each front upright connects to a hinged control arm by a lower ball joint. The upper sleeve can tilt about two perpendicular journals at the chassis. Its cylindrical guide on the upright permits sliding and twisting about the strut axis. The guide carries shear and bending. A spring and damper transfer thrust from the upright seat directly to the top mount. The rack and tie rods steer the uprights, including the change of wheel heading caused by suspension travel.

Set `suspension.frontMacPherson` and `suspension.steering`. Supply a tyre with width and physical carriers as above. The front struts take precedence over `wishbone` and `shock` at the front only. You can use rear guides, wishbones or a dedicated rear linkage. For a front anti-roll bar, `pickup` follows the lower arm from the hinge midpoint (0) to the ball (1). Omit it to attach the drop link at the hub.

| Field in `frontMacPherson` | Meaning |
| --- | --- |
| `lower.front`, `lower.back` | Two bearings define the arm hinge from back to front. |
| `lower.ball` | Ball centre on the upright, outboard of the hinge. |
| `lower.mass`, `lower.inertia` | Arm mass and moments about its centre, halfway between the bearing midpoint and ball. |
| `mount`, `seat` | Chassis top mount and upright spring seat. Their line sets the initial guide axis. |
| `mass`, `inertia` | Sleeve mass and moments about the initial midpoint of the mount and seat. |
| `restLength`, `stiffness`, `damping` | Optional free strut length, spring rate and damping coefficient. Defaults are the vehicle values. |
| `stops` | Optional [buffers](#yielding-bushings-and-progressive-stops) acting on seat-to-mount length. |

All point coordinates are [outboard, up, forward] in metres relative to the **initial hub centre** in chassis axes. The outboard coordinate mirrors across the vehicle. State masses in kg and principal moments in kg m² in the initial chassis axes. Exclude arm and sleeve masses from the chassis and upright. Put the top mount above both the ball and seat. Aim the first chassis journal along the vector from seat to back bearing projected perpendicular to the guide. PhysJS constructs the perpendicular sleeve journal automatically.

The axis from the moving lower ball to the top mount sets kingpin inclination and caster. Leave `steering.kingpin` at [0, 0]. Its offset would conflict with these hardpoints. At assembly the rack calibration holds the lower ball fixed and rotates the steering eye in three dimensions about this line. It solves the rod length constraint on the branch through neutral, including the eye's height change, then finds the signed stroke for mean heading `maxSteer`. Keep the inner eyes inboard of both the outer eyes and the lower balls. Verify clearances at full compression, rebound and steering lock. The check at assembly cannot rule out later linkage toggles.

```ts
import { readFileSync } from 'node:fs';
import {
  applyForce, applyVehicle, getVehicleSteeringState, getVehicleSuspensionState,
  loadScenario, step,
} from '@danielsimonjr/physjs';

const { world, controllers } = loadScenario(
  readFileSync('examples/vehicle-macpherson.json', 'utf8'), 'json'
);
const rig = controllers.get('rig');
if (rig?.type !== 'wheeled') throw new Error('missing vehicle');
const v = rig.vehicle;
for (let i = 0; i < 160; i++) {
  const angle = 2 * Math.PI * i / 160;
  const p = Math.sin(angle);
  for (const j of [0, 1]) {
    const vertical = (j ? -850 : 1450) * p + 850 * Math.sin(2 * angle);
    applyForce(world, v.struts![j]!.body, [280 * p, vertical, 450 * p]);
  }
  const steering = 0.018 * p / v.rack!.travel;
  applyVehicle(world, v, { gear: 0, brake: 0, throttle: 0, steering }, 0.001);
  step(world, 0.001);
  if ((i + 1) % 10 === 0) {
    const s = getVehicleSuspensionState(world, v)[0]!;
    const rack = getVehicleSteeringState(world, v);
    console.log(s.macPherson!.slide, s.damper!.length, rack.left.angle, rack.left.torque);
  }
}
```

Read `frontStrut.lower` for the arm body, pivot and ball handles. `frontStrut.body`, `top` and `guide` identify the sleeve and its two joints. Tune the spring at the strut's `shock` handle. The existing `joint` now controls chassis-down hub travel and its stops only. In `getVehicleSuspensionState`, `damper` describes the actual spring length and rate. `macPherson.slide` increases with compression from assembly. Its `axis` points from seat to mount. The state includes bearing camber before tyre tilt, lower hinge angle and rate, four joint gaps, centres and last-solve reactions in world axes. `ballForce`, `guideForce` and `guideTorque` act on the upright. `pivotForce` and `topForce` act on the arm and sleeve. The steering state and wheel `roadSteeringTorque` use the current kingpin line.

#### Chrono 10 suspension and steering measurements

The native control initializes `ChMacPhersonStrut` with `ChRackPinion` on a rigid chassis. It retains the rack guide, tie rods, lower arms, struts and parked spindles. A `ChLinkTSDA` replaces Chrono's prescribed rack motion with the same compliant drive as PhysJS, 36 kN/m and 2300 N s/m. The command, oscillating hub loads and time range match the script. The fixed stand holds the chassis at 0.62 m, removes the road and adds 3440 N upward at each front hub. The loaded stand uses the example's moving chassis, rear guides and four radial tyre loads. The reference host supplies the rear guides and unilateral tyre law. The tyre applies 200 kN/m times penetration minus 1200 N s/m times upward velocity, clipped to nonnegative thrust and zero out of contact.

Each native corner includes an 8 kg upright, a 28 kg spindle, a 6 kg arm and a 5 kg sleeve. The PhysJS carrier combines upright and parked spindle at their common centre and includes 0.02 kg m² of shaft inertia about its bearing. At 2 kHz the native loaded stand reached 2.715° of steering, 0.445° of camber and 8.63 mm of axial travel. The table gives peak absolute differences over both sides at step one and every 10 ms through 160 ms. Vector errors use Euclidean norms. Chrono used implicit Euler with sparse LU. PhysJS used 128 iterations per step.

| Maximum difference | 2 ms | 1 ms | 0.5 ms |
| --- | ---: | ---: | ---: |
| Fixed hub position (µm) | 53.65 | 27.8 | 14.49 |
| Fixed heading (µrad) | 93.81 | 42.78 | 26.57 |
| Fixed camber (µrad) | 30.11 | 16.22 | 9.152 |
| Fixed sleeve centre (µm) | 6.393 | 3.244 | 1.657 |
| Fixed guide force (N) | 1.432 | 0.7782 | 0.5664 |
| Fixed tie rod force (N) | 2.051 | 1.532 | 1.527 |
| Loaded hub position (µm) | 10.81 | 5.76 | 3.136 |
| Loaded chassis height (µm) | 0.3307 | 0.1703 | 0.1341 |
| Loaded rack travel (µm) | 16.29 | 8.881 | 5.033 |
| Loaded rack force (N) | 1.072 | 0.614 | 0.3612 |
| Loaded heading (µrad) | 117.1 | 63.31 | 35.71 |
| Loaded camber (µrad) | 14.08 | 7.124 | 3.91 |
| Loaded spring and damper force (N) | 0.9091 | 0.4578 | 0.2246 |
| Loaded guide force (N) | 0.9782 | 0.5494 | 0.4194 |
| Loaded tie rod force (N) | 1.574 | 1.573 | 1.572 |
| Front radial force (N) | 1.653 | 0.8162 | 0.4026 |

At 1 kHz, the direct TypeScript and resumed Wasm runs agreed on all samples, final wheel states and world checksums. The repeats used the same JavaScript vehicle controller, loaded the scenario through YAML and restored checkpoints at 25, 93 and 126 ms.

The peak tie rod error on the loaded stand occurs at the first sample. Reducing step size alone leaves it near 1.57 N. At 500 Hz, increasing iterations from 32 through 64, 96, 128, 192 and 320 reduced this first-step discrepancy from 16.47 N through 3.098, 3.076, 1.574 and 0.274 N to 0.00673 N. Check both timestep and solver convergence before using reactions to size components.

The controls use ideal bearings, coincident spring and damper eyes, synthetic hardpoints, parked spindles and zero road friction. The separate rolling and rear three-link test checks steering feedback, a lower-arm anti-roll bar and checkpoint replay in PhysJS. The reference data cover the loaded suspension and steering stand only. Sleeve flexibility, mount compliance, spring-seat friction and tie-rod play remain outside this model.

### Semi-trailing rear suspension

Set `suspension.rearTrailingArm` to mount two independent rear arms. Each arm rotates about a line through two chassis hardpoints. The sweep of this line couples wheel travel, wheelbase, track, camber and toe. Use equal heights and equal forward positions at the two pivots for a transverse axis and a simple trailing arm. The rear arm replaces each rear guide or wishbone and carries its own axial spring and damper. The front keeps its existing guide or wishbone, optional offset shock and steering system. Omit all three rear overrides to keep the same suspension design front and rear.

The [test rig](../../examples/vehicle-trailing-arm.json) lets the chassis move vertically. The road is frictionless to isolate suspension motion. Load the file directly as JSON or serialize it to YAML. In this example an upward force pulse at the left rear hub compresses the spring.

```ts
import { readFileSync } from 'node:fs';
import {
  applyForce, applyVehicle, getVehicleSuspensionState, loadScenario, step,
} from '@danielsimonjr/physjs';

const { world, controllers } = loadScenario(
  readFileSync('examples/vehicle-trailing-arm.json', 'utf8'), 'json'
);
const rig = controllers.get('rig');
if (rig?.type !== 'wheeled') throw Error('missing test vehicle');
const car = rig.vehicle;
for (let i = 0; i < 100; i++) {
  const pulse = 1400 * Math.sin(Math.PI * i / 100);
  applyForce(world, car.struts![2]!.body, [0, pulse, 0]);
  applyVehicle(world, car, { gear: 0, brake: 0, throttle: 0, steering: 0 }, 0.001);
  step(world, 0.001);
}
const rear = getVehicleSuspensionState(world, car)[2]!;
console.log(rear.center, rear.trailing!.camber, rear.trailing!.heading, rear.damper!.force);
```

#### Hardpoints and loads

Specify all five points as offsets from the initial hub centre in metres, ordered [outboard, up, forward]. Positive outboard maps to chassis −X on the left and +X on the right. The hub starts at the rear axle, half the track from the centreline and `initialLength` below its mount. Use a tyre with `width`. The road contact and optional spin transport follow the moving bearing axis.

| Field in `suspension.rearTrailingArm` | Meaning |
| --- | --- |
| `inner`, `outer` | Chassis bearing centres. Both must be forward of the hub and the second farther outboard. The rigid hinge lies at the midpoint. |
| `center`, `mass`, `inertia` | Arm centre of mass, mass in kg and three principal moments about this point in the initial chassis axes in kg m². Add this mass separately from the carrier and chassis. |
| `shock.mount`, `shock.pickup` | Chassis eye and moving arm eye. The mount must lie above the pickup. The spring must shorten as the hub rises at assembly. |
| `shock.restLength`, `shock.stiffness`, `shock.damping` | Unloaded distance in m, positive rate in N/m and nonnegative damping in N s/m. The difference between free and assembled length sets preload. |
| `shock.stops` | Optional bump and rebound buffers on the actual coilover stroke. Independent of the projected hub stops. |

Choose a travel interval that avoids a dead centre or inverted lever. Validation checks the assembled pose. An ideal hinge constrains the arm, and a fixed attachment holds the non-spinning carrier to it. Wheel spin uses the regular wheel inertia or shaft solver. `strut.joint` limits only the projected hub distance along chassis −Y and carries optional `suspension.stops`. The coilover applies opposite forces at its own mount and pickup. Use `setJointServo(world, strut.shock!, target, stiffness, damping, cap)` to adjust preload and damping. Rear anti-roll `pickup` interpolates from the hinge midpoint to the carrier centre, in (0, 1]. Omit it to attach to the carrier.

Each rear `strut.trailingArm` exposes the arm `body`, chassis `pivot` and fixed `carrier` joint. Suspension readback includes `trailing.angle` and `speed` about the hinge, positive in initial bump, plus the arm centre, world pivot axis and bearing +X axis. `trailing.camber` measures bearing tilt above the chassis XZ plane. `trailing.heading` is the projected rolling heading toward chassis +X. Both angles use radians before the optional tyre camber offset. `pivotForce` and `pivotTorque` act on the arm. `carrierForce` and `carrierTorque` act on the carrier. These are last-step world reactions in N and N m. `pivotGap` and `carrierGap` are anchor separations in m. The `damper` state reports coilover length, speed, work storage and dissipation. Checkpoints, queries, `setVehicleEnabled` and `detachVehicleSuspension` include both arm bodies.

#### Native semi-trailing arm measurements

The reference instantiates the two-sided Chrono Vehicle 10.0.0 `ChSemiTrailingArm` subsystem on a `ChRigidChassis` in a `ChVehicle`. Each native arm has mass 12 kg and isotropic inertia 0.55 kg m². Its 36 kg spindle has moments 0.85, 1.2, 0.85 kg m² in native forward, left and up coordinates. The parking brake holds the spindle to the arm. The additional 0.02 kg m² native axle inertia is included in the equivalent PhysJS carrier's 1.22 kg m² transverse moment. The reference uses separate co-located spring and damper links. PhysJS uses one implicit spring-damper at the same eyes, with 46 kN/m stiffness, 2.6 kN s/m damping and 0.402 m free length.

The controls run for 0.4 s at 500, 1000 and 2000 Hz. With p = sin(2πt/0.4), the force applied at each rear hub is [280 p, A p + 500 sin(6πt/0.4), 450 p] N in world axes. A is 1400 N on the left and −900 N on the right. The fixed stand adds 2300 N vertically per hub and omits the road. The loaded stand supports a vertically guided 1200 kg chassis on four radial contacts. Its front guides, road law and load schedule are host controls. Both use the actual native rear arms, spindles, shafts, bearings and spring elements. Chrono uses full implicit Euler. PhysJS uses 88 constraint iterations. Peak errors below include the first step and every 10 ms on both sides.

| Maximum difference | 2 ms | 1 ms | 0.5 ms |
| --- | ---: | ---: | ---: |
| Fixed stand hub position | 28.92 µm | 14.90 µm | 7.57 µm |
| Fixed stand coilover force | 1.638 N | 0.828 N | 0.416 N |
| Loaded hub position | 3.221 µm | 1.578 µm | 0.787 µm |
| Loaded chassis height | 2.684 µm | 1.354 µm | 0.680 µm |
| Rear normal force | 0.654 N | 0.327 N | 0.163 N |
| Loaded pivot reaction | 3.146 N | 3.180 N | 3.192 N |

Hinge reactions require an independent iteration check. At 0.5 ms, increasing from 88 to 320 iterations reduced the first loaded left pivot error from 3.19 N to 0.010 N. The 1 kHz TypeScript and resumed Wasm runs agreed on all samples and final states with the same JavaScript controller. The [fixture](../../functions/tests/fixtures/chrono-trailing-arm.csv) retains the first 40 ms at 500 Hz. [Tests](../../functions/tests/vehicle-trailing.test.ts) also check the reflected hinge inertia, both joint force balances, mixed front wishbones and rear anti-roll linkages, moving tyre axes, stops and restart. The native comparison covers parked wheels and vertical road support. Freely rolling traction, compliant arm bearings and independent damper hardpoints remain outside the comparison.

### Leaf-sprung rear axle

Use `suspension.rearLeafAxle` for two rear wheels sharing a rigid tube. A force at one hub can accelerate the other even with a fixed chassis. The front wheels retain their guides or wishbones, shocks and steering. Choose at most one of `rearLeafAxle`, `rearTrailingArm` and `rearThreeLinkAxle`. The [four-wheel example](../../examples/vehicle-leaf-axle.json) uses a vertically guided chassis on a frictionless road to isolate suspension reactions. To drive on the road, remove the chassis axis locks and raise its road collider's friction.

```ts
import { readFileSync } from 'node:fs';
import {
  applyForce, applyVehicle, getVehicleSuspensionState, loadScenario, step,
} from '@danielsimonjr/physjs';

const { world, controllers } = loadScenario(
  readFileSync('examples/vehicle-leaf-axle.json', 'utf8'), 'json'
);
const rig = controllers.get('rig');
if (rig?.type !== 'wheeled') throw Error('missing rig');
const car = rig.vehicle;
for (let i = 0; i < 40; i++) {
  applyForce(world, car.struts![3]!.body, [0, 1600, 0]);
  applyVehicle(world, car, { gear: 1, brake: 0, throttle: 0.8, steering: 0 }, 0.001);
  step(world, 0.001);
}
const rear = getVehicleSuspensionState(world, car).slice(2);
console.log(rear[0]!.leaf!.roll, rear.map(s => s.damper!.length));
```

| Field in `suspension.rearLeafAxle` | Meaning |
| --- | --- |
| `mass`, `inertia` | Positive tube mass in kg and three positive principal moments in kg m² about its centre in the initial chassis axes. Exclude the tube from chassis mass and both `unsprungMass` values. |
| `springTrack` | Horizontal distance between the two spring seats in m. Must be positive and at most `track`. Both chassis eyes start `initialLength` above their seats. Use positive `initialLength` and a tyre with `width`. |
| `restLength`, `stiffness`, `damping` | Optional rear overrides of free length in m, rate in N/m and damping in N s/m. These default to the corresponding vehicle parameters. Set the free length above the initial length for preload. |
| `stops` | Optional bump and rebound buffers acting along the spring line. `suspension.limits` and `suspension.stops` still act on the projected hub stroke along chassis −Y. |

The guide permits roll φ about chassis +Z, positive when the right wheel rises, and heave h along the tilted tube's +Y axis. The tube centre moves by [−h sin φ, h cos φ, 0] in the chassis frame. At 120 ms the native 500 Hz fixed stand shifted 0.929 mm sideways. Holding heave vertical would suppress this displacement and change the guide wrench. The carrier axes rotate with the tube, including for tread sampling and `spinTransport`. Relative spin remains a wheel or shaft state. The spring and damper share each seat and pull on opposite bodies. The initial linearized roll stiffness is 2 k (springTrack / 2)², where k is one spring's stiffness. A rear anti-roll `pickup` in (0, 1] measures the fraction along the tube from centre to hub. Omit it to attach the link directly to the carrier.

Both rear `strut.leafAxle` values point to one `body` and one `guide`. Each has its own fixed `carrier` joint. Use `strut.shock` to adjust either spring with `setJointServo`. Read the actual stroke, velocity and stored energy from `damper`. The top-level `length` and `compression` use projected hub travel and the vehicle rest length. The `leaf` state exposes the tube centre and velocity, rightward unit axis `axle`, `heave`, `heaveSpeed`, `roll` and `rollSpeed` in SI units. `guideGap` measures constrained translation error and `carrierGap` measures attachment separation. The world-space `guideForce` and `guideTorque` in N and N m act on the whole tube at the chassis guide point. Count that wrench once. `carrierForce` and `carrierTorque` act on each side's carrier at its hub.

#### Native leaf axle measurements

The reference runs Chrono Vehicle 10.0.0 `ChLeafspringAxle` on a `ChRigidChassis` in a `ChVehicle`. The 58 kg tube has moments [2, 14, 14] kg m² in PhysJS axes. Each 36 kg spindle has 1.2 kg m² spin inertia and 0.85 kg m² transverse inertia. A 0.02 kg m² shaft couples to each spindle. PhysJS combines these to 1.22 kg m² for wheel spin. Both spring lines are 0.625 m from centre, with 30 kN/m stiffness, 1.8 kN s/m damping, 0.4 m free length and 0.3 m initial length. Independent wheel torques, three-axis spindle loads, the front guides and the radial road law are host controls.

For 0.32 s, set p = sin(2πt / 0.32) and apply [280 p, A p + 850 sin(4πt / 0.32), 450 p] N at each rear spindle. A is 1450 N left and −850 N right. The fixed stand adds 3700 N vertically per hub and omits the road. The loaded stand supports four wheels under a vertically guided 1200 kg chassis. Each radial force is max(0, 200000 d − 1200 v) N for positive tyre compression d and upward hub speed v. The rear wheels start at 20 and 30 rad/s. Per wheel, apply 88 N m until 120 ms, coast until 200 ms, brake at 115 N m until 280 ms, then coast. The tube carries the reaction. Native shaft speed has the opposite sign to forward wheel spin.

Peak differences below cover both sides at step one and every 10 ms. Chrono uses full implicit Euler and sparse LU. PhysJS uses 32 constraint iterations. Guide moments are compared about the same chassis point.

| Maximum difference | 2 ms | 1 ms | 0.5 ms |
| --- | ---: | ---: | ---: |
| Fixed hub position (µm) | 17.59 | 8.978 | 4.537 |
| Fixed tube centre (µm) | 16.18 | 8.273 | 4.189 |
| Fixed spring and damper force (N) | 0.8001 | 0.407 | 0.2052 |
| Fixed guide force (N) | 1.996 | 0.9279 | 0.4504 |
| Fixed guide moment (N m) | 0.5686 | 0.2903 | 0.1467 |
| Loaded hub position (µm) | 2.113 | 1.054 | 0.527 |
| Loaded chassis height (µm) | 0.2677 | 0.1377 | 0.06985 |
| Loaded spring and damper force (N) | 0.09787 | 0.04863 | 0.02423 |
| Loaded guide force (N) | 0.1728 | 0.07372 | 0.03467 |
| Loaded guide moment (N m) | 0.7639 | 0.4259 | 0.2615 |
| Loaded wheel speed (rad/s) | 3.99e-12 | 1.112e-11 | 1.18e-11 |
| Rear radial force (N) | 0.4269 | 0.2128 | 0.1062 |

The loaded guide moment includes the effect of changing the bearing direction. As a separate check, the native yaw moment differed from the continuous angular momentum balance by 0.727, 0.362 and 0.181 N m at the three timesteps. PhysJS transports the combined shaft and spindle spin about a predicted bearing axis. Chrono represents shaft inertia separately from the turning spindle. Both 1 kHz TypeScript runs matched the Wasm repeats in every sample, controller state and final world checksum. The repeats round-tripped YAML and restored scenario checkpoints at 85, 173 and 246 ms. Both use the JavaScript vehicle controller.

The [fixture](../../functions/tests/fixtures/chrono-leaf-axle.csv) retains the first 40 ms of both 500 Hz controls. [Tests](../../functions/tests/vehicle-leaf.test.ts) also check exact initial heave and roll inertia, load transfer, front rack and rear bar operation, tilted rolling contact, stops, live preload and restart. The native controls cover a driven rear axle under radial loading. They exclude tangential road forces, free chassis turning and simultaneous steering. This ideal guided model assumes a rigid tube, symmetric seats and a common spring and damper line. Individual leaf bending, shackles, interleaf friction, axle wind-up and compliant bushings require additional mechanics.

### Three-link solid rear axle

Set `suspension.rearThreeLinkAxle` to carry the rear beam on a hinged triangular upper arm and two lower rods. This layout has two suspension degrees of freedom. As the wheels travel, the three links also determine wheelbase change, lateral displacement, pinion pitch and passive rear steering. The [example](../../examples/vehicle-three-link.json) weighs 1428 kg including chassis, four carriers, tube and links. It keeps the front guides and radial contact settings of the leaf-sprung stand. Front wishbones, steering, recovery from JSON or YAML and rear anti-roll pickups are supported.

Use the same tube mass and inertia, spring track, spring rate, rest length, damping and optional spring buffers as for the [leaf-sprung rear axle](#leaf-sprung-rear-axle). The three links replace the ideal guide. Add the following geometry and masses.

| Field in `suspension.rearThreeLinkAxle` | Meaning |
| --- | --- |
| `linkTrack` | Lateral separation of the two parallel lower rods in m. At least 1 µm and at most the wheel track. |
| `triangle.chassis`, `triangle.axle` | Midpoint of the transverse chassis hinge and position of the upper ball joint on the tube. Use [up, forward] coordinates in m from the assembled axle centre. Both lie on the centre plane. |
| `lower.chassis`, `lower.axle` | Position of one universal joint and its ball on the tube, in the same coordinates. The joints lie at ±`linkTrack` / 2. |
| `triangle.mass`, `triangle.inertia` | Upper arm mass in kg and three positive principal moments in kg m² about the midpoint between the hinge and the ball. |
| `lower.mass`, `lower.inertia` | Mass and principal moments for **one** lower rod at its midpoint. All principal axes initially follow the chassis axes. |

Put each chassis pivot ahead of its ball, and the upper ball above the lower pair. Avoid a side-view geometry in which the extended upper and lower links cross at the axle longitudinal station. This would leave no pitch leverage there. At assembly, the two projected lengths along the vehicle must each exceed 1 µm and the side-view lines must be at least 1 µm apart at the axle longitudinal station. Pick `suspension.limits` to stay clear of binding throughout travel. Hard stops and optional projected buffers act at the hubs. Spring and damper loads act at the two seats on the tube.

Use the same loop as the leaf example with `vehicle-three-link.json`. After stepping, inspect the rear suspension.

```ts
const left = getVehicleSuspensionState(world, car)[2]!;
const axle = left.threeLink!;
console.log(axle.heading, axle.camber, axle.triangle.ballForce, axle.lower.ballForce);
```

Each rear `strut.threeLinkAxle` exposes the tube `body`, its rigid `carrier` connection and the `triangle` and `lower` members. Each member carries `body`, `pivot` and `ball` handles. The triangle and tube are shared. Count their mass and reactions once. In `threeLink`, read the tube centre and velocity, world bearing axis `axle`, forward axis and angular velocity. `heading` measures the projected rolling heading toward chassis +X. `camber` measures the bearing tilt above the chassis XZ plane. Both use radians before any additional tyre camber. Each member reports centre, velocity, attachment points, anchor gaps in m, the chassis pivot wrench acting on the link and the ball force acting on the tube. Forces and torques are last-step world values in N and N m.

#### Native three-link measurements

The control mounts Chrono Vehicle 10.0.0 `ChSolidThreeLinkAxle` on a `ChRigidChassis` in a `ChVehicle`. The upper triangle weighs 12 kg and each lower rod weighs 7 kg. The native lower Cardan frames align the rod journal with the lateral axis and the chassis journal with the perpendicular to the initial rod in side view. Measurements of the native joint frames and mass centres determined these conventions. The example reproduces the rig geometry. Apply the asymmetric loading separately. The parking brake locks each spindle to the tube. The shaft speed is the negative component of carrier angular velocity along the rightward bearing axis.

The two stands use the same radial road law and support masses as the leaf-sprung comparison. For 160 ms, apply [280 p, A p + 850 sin(4πt / 0.16), 450 p] N at each rear hub, where p = sin(2πt / 0.16) and A is 1450 N left and −850 N right. Add 3827.53 N vertically per side on the fixed stand with no road. The loaded stand permits chassis heave. Front guides, imposed loading and radial support are host controls. The complete rear assembly, including joints, shafts and spring elements, uses Chrono Vehicle. Peak differences include the first step and every 10 ms. Chrono uses full implicit Euler with sparse LU. PhysJS uses 128 solver iterations.

| Maximum difference | 2 ms | 1 ms | 0.5 ms |
| --- | ---: | ---: | ---: |
| Fixed hub position (µm) | 24.13 | 11.83 | 5.921 |
| Fixed upper arm centre (µm) | 5.414 | 1.931 | 0.9045 |
| Fixed lower rod centre (µm) | 9.769 | 4.906 | 2.493 |
| Fixed upper ball force (N) | 5.877 | 2.67 | 1.293 |
| Fixed lower ball force (N) | 0.9676 | 0.6792 | 0.6203 |
| Loaded hub position (µm) | 3.483 | 1.159 | 0.479 |
| Loaded chassis height (µm) | 0.272 | 0.1412 | 0.07239 |
| Loaded spring and damper force (N) | 0.1965 | 0.08786 | 0.041 |
| Loaded upper ball force (N) | 2.765 | 1.264 | 0.6033 |
| Loaded lower ball force (N) | 0.6418 | 0.364 | 0.2802 |
| Loaded shaft rate (rad/s) | 6.931e-05 | 2.048e-05 | 5.992e-06 |
| Rear radial force (N) | 0.4418 | 0.1951 | 0.09171 |

At 1 kHz, the direct TypeScript and resumed Wasm runs agreed on all samples, final wheel states and world checksums. The repeats used the same JavaScript vehicle controller, loaded the scenario through YAML and restored checkpoints at 25, 93 and 126 ms.

At 2 kHz, native peak rear steering under the asymmetric load was 0.128° on the fixed stand and 0.0401° on the moving chassis. The first loaded upper ball force at 500 Hz differed by 3.81, 1.94, 0.545 and 0.0132 N at 32, 64, 128 and 320 iterations. Check both iteration count and timestep when evaluating reactions.

The [fixture](../../functions/tests/fixtures/chrono-three-link.csv) covers both stands through 20 ms at 500 Hz. [Tests](../../functions/tests/vehicle-three-link.test.ts) also check instantaneous pitch and roll steer, force balance on each rod and the beam, live steering, tyre contact, bar pickups, validation and restart. The native controls cover parked spindles and vertical road loads. Rolling traction, bushing compliance, arbitrary skewed rods and separate damper locations remain outside this comparison.

### Yielding bushings and progressive stops

Run the double-wishbone loop above with [vehicle-suspension-stops.json](../../examples/vehicle-suspension-stops.json). The initially vertical shocks have 20 mm of free bump travel and 15 mm of free rebound travel before their buffers engage. The chassis can heave and coast across the cleats. After stepping, inspect the right front corner with the following statements inside the loop.

```ts
const buffer = right.damper!.stops!;
const eye = right.linkage!.lower;
console.log(buffer.engaged, buffer.depth, buffer.force, eye.plasticOffset, eye.plasticWork);
```

At 1 ms steps and 32 iterations, the right front bump force reaches 3302.62 N during the first 300 ms. At 300 ms the lower eye has dissipated 0.06392 J through yielding.

#### Yield and unloading

Set `suspension.wishbone.bushing.yieldForce` to three positive forces in N along chassis XYZ. At each eye the elastic branch of each axis can yield independently. Its dashpot acts in parallel and stays uncapped. For stiffness k, damping c, yield force Y, displacement d and permanent set p, the force on the arm is −clamp(k(d − p), −Y, Y) − c v. For example, with 180000 N/m and a 600 N threshold, the first 3⅓ mm along X are elastic. After a 5 mm excursion the stress-free position moves by 1⅔ mm. Unloading follows the original stiffness from this new centre.

The implicit solver limits the elastic impulse to ±Y Δt. Each accepted step updates p to d − clamp(d − p, −Y/k, Y/k) using the final pose. Trial solves and readbacks do not change the set. Each arm reports `plasticOffset` in m, cumulative `plasticWork` in J from Σ Y |Δp|, recoverable `elasticEnergy` from ½ Σ k(d − p)² and `dampingPower` from Σ c v². A scenario checkpoint preserves the offsets and work. Omit `yieldForce` for the linear bearings. Adding a generic axis motor to a yielding bearing adds a parallel drive. The model has independent axes and no hardening, fatigue, fracture or rate-dependent rubber hysteresis.

#### Bump and rebound buffers

Supply a `VehicleSuspensionStops` object in `suspension.stops` for the projected guide length or `suspension.shock.stops` for the actual distance between the shock eyes. Either or both may be present. If both are supplied their forces act at the respective attachment points and add through the linkage. The guide's hard `limits` still apply.

Specify at least one of `bump` and `rebound`. Each needs a positive engagement `length` in metres and a `curve` of [depth in m, force magnitude in N] pairs. Guide engagement lengths must be strictly inside the hard travel range. Bump engages below its length and pushes the ends apart. Rebound engages above its length and pulls them together. The bump length must be smaller than the rebound length. For instance, `{ bump: { length: 0.28, curve: [[0, 0], [0.005, 160], [0.012, 820]] } }` exerts +820 N at 0.268 m.

Begin each curve at [0, 0], increase depth strictly, keep force nondecreasing and finish at a positive force. Between knots force varies linearly. Beyond the last knot the final force remains constant. Each rising segment adds a unilateral spring row with the segment slope and impulse cap Δt times the segment force rise. The rows solve concurrently with dampers, contacts, bearings and hard limits, including transitions across several knots within one step.

The guide's `stopForce` includes the compliant part in `stops.force` and the remaining hard-limit reaction. For a shock, `damper.stops.force` contributes to `springForce` and `damper.force`. Its stored energy is included in `damper.elasticEnergy`. Each buffer reports `engaged` (`bump`, `rebound` or `none`), `depth` in m, last solved `force` in N, current signed `elasticForce` in N and `elasticEnergy` in J integrated under the curve. Rotation during the step can make the solved and current forces differ. Check convergence with smaller timesteps for steep curves and rapid arm rotation.

### Anti-roll bars and offset shocks

[vehicle-antiroll.json](../../examples/vehicle-antiroll.json) runs the right wheels over 60 mm cleats with the left wheels on level ground. Both axles have independent anti-roll bars. The sprung body can roll, heave and move forward. Four inclined spring-dampers attach to the lower wishbones. The cranks add 8 kg for a total mass of 1400 kg. Omitting `antiRoll` leaves the corners uncoupled by a bar. Omitting `shock` keeps the vertical spring at each guided or wishbone hub. Dedicated rear arms and beams use their own springs. The options work independently on physical TMeasy carriers.

```ts
import { readFileSync } from 'node:fs';
import {
  applyVehicle, getVehicleAntiRollState, getVehicleSuspensionState, loadScenario, step,
} from '@danielsimonjr/physjs';

const scene = loadScenario(readFileSync('examples/vehicle-antiroll.json', 'utf8'), 'json');
const car = scene.controllers.get('controller');
if (car?.type !== 'wheeled') throw new Error('missing car');
const { world } = scene;
const coast = { gear: 0, brake: 0, throttle: 0, steering: 0 };
for (let i = 1; i <= 300; i++) {
  applyVehicle(world, car.vehicle, coast, 0.001);
  step(world, 0.001);
  if (i % 50 === 0) {
    const { front, rear } = getVehicleAntiRollState(world, car.vehicle);
    const right = getVehicleSuspensionState(world, car.vehicle)[1]!;
    console.log(i, front?.torque, rear?.torque, right.length, right.damper?.length);
  }
}
```

At 100 ms, the front and rear torques are about +57.1 and +39.3 N m. The front right hub is 0.27490 m below its travel reference mount and the corresponding damper measures 0.37386 m. By 150 ms both torques have reversed. Over the first 300 steps, the peak drop-link length error is below 1.30 µm with 32 iterations.

#### Mounting the bar

Set `suspension.antiRoll.front`, `suspension.antiRoll.rear` or both. Each axle adds two dynamic cranks with midspan mass centres, two +X chassis bearings, two rigid drop links and one torsional spring-damper. The shaft transmits a pure couple. Both bearings take radial loads. Each massless drop link can carry tension and compression. The joint solver resolves these reactions alongside the suspension, travel stops and contacts.

| Bar field | Meaning |
| --- | --- |
| `lever`, `drop` | Positive lengths in metres. At assembly the tip is `drop` above the suspension pickup and `lever` ahead of its bearing along chassis +Z. |
| `mass`, `inertia` | Mass of each crank in kg and its three positive moments in kg m² at the midpoint, in the initial chassis axes. Exclude those masses from the chassis. |
| `stiffness`, `damping` | Positive torsional stiffness in N m/rad and nonnegative damping in N m s/rad for the whole axle. |
| `pickup` | Omit to connect each link to its hub centre. On a wishbone, a value in (0, 1] attaches to the lower arm at this fraction of the distance from inboard pivot to ball. On a rear trailing arm or rear beam use the corresponding fraction from the pivot midpoint or tube centre to the carrier. |

A positive crank angle about +X lowers its tip. Define twist q as the right angle minus the left angle, and rate w as its derivative. The torque on the right crank is −k q − c w with an equal opposite torque on the left. Equal wheel travel in symmetric heave produces no torsional load, though the cranks still have inertia. Near the horizontal assembly pose with direct hub pickups and lever length r, the bar resists relative wheel displacement with stiffness k/r². The wheel force depends on actual linkage angles as travel increases.

`getVehicleAntiRollState(world, vehicle)` returns only the installed axles. Each exposes `twist`, `speed`, signed `torque`, `elasticEnergy` = ½ k q² and `dampingPower` = c w². Read `left` and `right` for the crank angles and speeds, world points `tip` and `pickup`, signed `linkError` in m, and the signed `momentArm` in m for unit tensile force. The drop-link `force` acts on the suspension. `pivotForce` and `pivotTorque` act on the crank at its chassis bearing. Reaction vectors use world axes. Each `vehicle.struts[i].antiRoll` exposes the crank `body`, `pivot`, `link` and shared `torsion` joint. To tune stiffness and damping use `setJointAxisMotor(world, arm.torsion, 'AngX', { target: 0, stiffness: 850, damping: 20, maxEffort: 1000 })`.

#### Offset spring and damper

With `suspension.shock`, the guided spring moves to a pair of physical eyes. The guide still enforces vertical travel limits. The shock uses the vehicle's `stiffness` and `damping` along its instantaneous axis. Define the moving eye with optional `pickup` using the bar's convention. Set the three components of `offset` from moving eye to chassis eye in metres, measured outboard, up and forward at assembly. Up must be positive. For example, `{ "offset": [-0.15, 0.36, 0], "pickup": 0.75 }` puts the mount 150 mm inboard and 360 mm above a lower-arm eye. The default free length is the initial separation, here 0.39 m. Set `shock.restLength` explicitly for preload.

The travel coordinate and `contact.compression` still use the vertical projection and the vehicle’s top-level `restLength`. In `getVehicleSuspensionState`, `stopForce` remains axial along the guide and `springForce` is now the signed thrust along the shock. Positive pushes the eyes apart. The optional `damper` returns its own `length`, `speed`, `compression`, `elasticEnergy`, `dampingPower`, both world eyes and the reaction on its moving eye. Above 10⁻⁹ m/s absolute travel speed, `motionRatio` gives shock extension speed divided by guide extension speed. On level, parallel, rigid arms the example starts with ratio 0.75 × 0.36 / 0.39 ≈ 0.692. The local wheel stiffness of an initially unloaded spring scales with the **square** of the motion ratio. The carrier’s total `force` counts direct pickups once. Lower-arm forces reach the carrier through its ball joints.

Each `strut.shock` is a distance joint with a force-based servo. Use `setJointServo(world, strut.shock, 0.4, 30000, 1800, 20000)` after checking the handle is present. In 2D and 3D, a distance servo accepts nonnegative `motorTarget` in metres, positive `motorStiffness`, optional nonnegative `motorDamping`, and a `maxMotorForce` cap. A frequency spring can act independently on ordinary distance joints. Keep the vehicle shock free of extra drives and limits and its travel guide free of additional motors.

#### Operating limits

Force and torque readbacks describe the last solve. Geometry, energy and viscous power use the current state. The energy formulas assume passive, uncapped settings. A nonzero torsion target shifts the spring’s neutral angle. The solver uses entering directions with implicit extension or twist. Keep per-step rotation well below a quarter turn so signed thrust and torque remain unambiguous. Avoid coincident shock eyes, zero lever arms and unreachable geometry. Monitor `linkError`, `momentArm`, and any ball gaps as the suspension approaches full travel. Reduce the timestep or increase iterations for large mass ratios.

The crank bodies start without colliders. Tyre queries exclude them, and the quarter-car tangential response estimate includes each corner’s crank mass. Enabling, disabling and detaching the suspension includes both cranks per installed bar. JSON and YAML recreate the assembly. A scenario checkpoint also retains current joint settings, poses and reactions. Removing a link, bearing, shaft drive or shock invalidates the controller.

This model treats a bar as a linear torsion element with rigid arms. It omits shaft bending, rate-dependent hysteresis, damper blow-off valves and joint play. The ideal distance links have no collision shapes or independent inertia. Check packaging and clearance separately.

### Physical steering rack

Use [vehicle-steering.json](../../examples/vehicle-steering.json) to let the road and suspension steer the front wheels back against a finite actuator force. The example starts at 8 m/s on a level road. It has an 8 kg rack, four wishbone uprights with compliant bearings, two anti-roll bars and four offset shocks. The chassis, suspension and rack total 1408 kg. The driver requests a right turn for 100 ms and then centres the rack.

```ts
import { readFileSync } from 'node:fs';
import { applyVehicle, getVehicleSteeringState, loadScenario, step } from '@danielsimonjr/physjs';

const scene = loadScenario(readFileSync('examples/vehicle-steering.json', 'utf8'), 'json');
const car = scene.controllers.get('controller');
if (car?.type !== 'wheeled') throw new Error('missing car');
const { world } = scene;
for (let i = 1; i <= 200; i++) {
  const input = { gear: 0, throttle: 0, brake: 0, steering: i <= 100 ? 0.45 : 0 };
  const report = applyVehicle(world, car.vehicle, input, 0.001);
  step(world, 0.001);
  if (i % 50 === 0) {
    const s = getVehicleSteeringState(world, car.vehicle);
    console.log(i, s.position, s.left.angle, s.right.angle, s.pinionTorque,
      report.wheels[1]!.roadSteeringTorque);
  }
}
```

At 100 ms, the rack has moved −15.86 mm along chassis X. The left and right wheels point +0.08738 and +0.14325 rad from the chassis heading. The actuator supplies +8.69 N m at the equivalent pinion, and the road applied −76.43 N m around the right kingpin at the beginning of that step. Over 200 steps with 32 solver iterations the largest tie-rod length error is below 1.29 µm.

#### Geometry and actuator

Add `suspension.steering` to a physical TMeasy, TMsimple, PAC89, PAC02 or Chrono Fiala suspension. Use the assembled pose at `initialLength` as the reference for every point. Coordinates are in chassis axes, with the outboard component mirrored between left and right. All lengths are in metres.

| Field | Meaning |
| --- | --- |
| `span` | Positive distance between the two inner eyes. The rack centre starts on the chassis centreline. |
| `mount` | [up, forward] of the rack relative to initial hub height and front axle station. |
| `arm` | [outboard, up, forward] of each outer tie-rod eye relative to its hub. The arm is part of the upright. |
| `kingpin` | Optional [outboard, forward] offset from hub to steering axis. Defaults to [0, 0]. For example, [−0.03, 0.025] places the pivot 30 mm inboard and 25 mm ahead, producing positive scrub radius and mechanical trail on level ground. |
| `toe` | Initial toe-in per wheel, in radians. The left wheel starts at +toe and the right at −toe. Defaults to zero. The eyes and pivots above refer to this assembled orientation. |
| `mass`, `inertia` | Rack mass in kg and three principal moments at the rack centre in kg m², all positive. Exclude the rack mass from the chassis. |
| `stiffness`, `damping`, `maxForce` | Positive actuator stiffness in N/m, nonnegative damping in N s/m and positive bound on actuator force in N. |
| `pitman` | Optional [Pitman arm and centre link](#pitman-arm-and-centre-link) in place of rack translation. |
| `pinionRadius` | Positive pitch radius for converting rack displacement, speed and force to equivalent driver rotation, rate and torque. |

By default a prismatic joint guides the rack along chassis X. Two rigid distance constraints join its eyes to the moving uprights. In a sliding suspension, the two front guides become cylindrical joints with translation and rotation along the kingpin. On a wishbone, both spherical joints and their arms move by the specified kingpin offset at assembly. The line through the balls is the steering axis. Removing the front yaw locks leaves steering to the tie rods. Rear suspension geometry stays unchanged.

For guided and wishbone suspensions, the solver projects the tie rods and steering arms onto the XZ plane. It follows the triangle containing the initial pose and finds the signed rack displacement that gives the requested **mean** front heading `maxSteer`. Both inner eyes must lie inboard of the matching outer eye and kingpin. Invalid geometry, zero steering leverage, unreachable lock or excessive initial toe raises an error before assembly. The physical rack has symmetric travel stops. For the trailing geometry in the measurements below, 0.5 rad mean heading requires −67.9522 mm of rack travel and gives 0.43183 and 0.56817 rad left and right wheel angles.

Input `steering` in [−1, 1] selects a fraction of this signed displacement. As the suspension moves, the relationship between displacement and wheel angles changes. A difference in height between the rack and an outer eye can steer the wheel even with a constant target. Without a steering column, the implicit actuator pulls the rack towards the target with force k × (target − position) − c × speed, clipped to ±`maxForce`. The chassis receives the opposite reaction. Servo lag, road load and compliance can all change the actual wheel heading.

#### Readback and operating limits

- `vehicle.rack` exposes the rack `body`, its prismatic `joint` and signed full-scale `travel`. Each front `strut.tieRod` exposes a distance `joint` and a point on the `kingpin` in upright coordinates. Call `setVehicleSteering(world, vehicle, input)` for a steering-only bench without advancing tyres. The next `applyVehicle` writes its own target after accepting all four wheel loads. For direct rack drive, edit the stiffness, damping and cap with `setJointServo` on the rack joint. Subsequent commands retain these gains.
- `getVehicleSteeringState(world, vehicle)` gives current rack `position`, `target` and `speed`, and the last actuator `force`, combined rod reaction `tieForce` and `stopForce` along chassis +X. With signed radius r = sign(travel) × pinionRadius, the direct rack’s equivalent `pinionAngle` and `pinionSpeed` are displacement and speed divided by r. The `pinionTorque` is actuator force times r. This preserves power and makes positive pinion angle command a right turn.
- Each `left` and `right` state includes wheel heading `angle` in radians and relative spin `speed` about the steering axis in rad/s. Read `inner`, `outer`, `pivot` and unit `axis` in world coordinates. The rod's `error` is current length minus imposed length. Its `force` acts at the outer eye in world N. The reported `torque` projects the last force's moment onto the current kingpin in N m. Keep the step small so the change in moment arm during a step remains small.
- `toe` equals left heading minus right heading. The dimensionless `ackermannError` compares where the two wheel normals meet the nominal rear axle. The solver takes the difference in X, divides by wheelbase and multiplies by both heading sines to avoid a singularity at straight ahead. For nominal hub locations it is sin(right − left) − (track / wheelbase) sin(left) sin(right). Zero indicates ideal closure. A physical linkage generally approximates it over a range of angles.
- `applyVehicle` reports each front wheel's **entering** heading in `steering` and its signed `roadSteeringTorque` about the kingpin. This includes the patch force at its actual contact point and tyre couples. Envelope contacts weight each support's moment separately. The wheel uses the rotating upright for both speed and tyre frame. The implicit tangential slip estimate assigns half the mass of the rack and any column to each front wheel. The full rigid solve uses its actual inertia.

The rack and bearings participate in controller enable, detach and checkpoint operations. Tyre queries ignore the rack and any column bodies. Removing a tie rod, replacing the actuator with a velocity drive or locking the front steering freedom invalidates the controller. Both public steering accessors require a physical rack. Omitting `suspension.steering` keeps the original prescribed steering model.

This model has one front rack, rigid massless tie rods and optional column dynamics. Guided carriers and wishbones start with vertical kingpins. The [MacPherson strut](#macpherson-front-suspension) uses the top mount and lower ball to set inclination and caster, with separate three-dimensional rack calibration. It requires the default `kingpin` offset. Tie-rod joint play is omitted. The nominal geometry check covers the initial suspension height. Verify reachable travel and clearance under combined steering, suspension and bushing motion. Monitor tie-rod errors, avoid linkage toggles and increase solver iterations when transient steering forces matter.

### Pitman arm and centre link

[vehicle-pitman.json](../../examples/vehicle-pitman.json) replaces the translating rack with a four-bar steering linkage. A sector shaft swings a massive Pitman arm about a vertical bearing. A universal joint joins the arm to a separate centre link. At the other end a massless idler holds a spherical eye at constant distance from its chassis pivot and in the plane perpendicular to the pivot axis. The two independent constraints transmit radial and vertical loads. This leaves a free circular path with no reaction along its tangent. Both tie rods follow the moving centre link.

Add `pitman` to `suspension.steering`. The steering `mount`, `mass` and `inertia` now describe the centre link. Keep `span` as the distance between the inner tie rod eyes. The example has an 8 kg link and a 0.80 m eye spacing.

| Field in `steering.pitman` | Meaning | Example |
| --- | --- | --- |
| `lever` | Length L of both arms in m. Both pivots lie L ahead of the neutral centre link. | 0.185 |
| `width` | Transverse spacing of the sector and idler pivots in m, centred on the chassis. | 0.70 |
| `side` | `left` (default) or `right` selects the massive arm. The other side carries the idler. | `left` |
| `mass`, `inertia` | Arm mass in kg and principal moments in kg m² at its midpoint, in initial chassis axes. | 3, [0.035, 0.035, 0.035] |

For output angle θ about chassis −Y, an ideal parallel linkage moves both eyes laterally by L sin θ and forward by L (1 − cos θ). Positive θ moves the link towards +X. The actual poses come from the joint solver. At assembly PhysJS uses both components of this path to solve for the signed stroke that gives mean wheel heading `maxSteer`. This includes the eye height change caused by [inclined kingpins](#macpherson-front-suspension). The stroke stays short of the straight-arm toggle at |θ| = π/2.

The steering interface uses **signed arc length** q = L θ in metres. The fields `travel`, `position`, `speed` and `target` refer to q and its rate. As before, input `steering` in [−1, 1] commands the corresponding fraction of `travel`. A positive steering command for the trailing arms in this example moves the link left and steers the wheels right.

- The direct drive converts `stiffness` and `damping` to rotary gains by multiplying each by L². Peak torque is `maxForce` × L. In `getVehicleSteeringState`, drive `force` and `stopForce` are torques divided by L, so drive power equals `force × speed`. The measured `tieForce` remains the sum of the tie rod loads on the centre link along chassis +X.
- With a [steering column](#handwheel-pinion-and-electric-assist), the pinion drives the sector with signed angular ratio sign(travel) × `pinionRadius` / L. A backlash of b metres permits b / L radians on each side. The input shaft centre lies one pinion radius above the sector pivot, with `column.offset` measured laterally from that pivot. The existing torsion bar and assist act through the gear mesh.
- `vehicle.rack.body` identifies the centre link and `vehicle.rack.joint` the sector **hinge**. Live servo and limit edits on this joint use radians and N m. `vehicle.rack.pitman` exposes the `arm`, universal `journal`, idler distance `idler` and idler plane `plane`. Enable, detach, tyre filtering and scenario checkpoints include the extra body and constraints.
- The steering state's `pitman` reports sector angle, speed, drive and stop torque, arm and link centres and velocities, and world forces on the arm at the pivot and on the link at the two ends. `displacement` gives actual link motion in chassis axes. Monitor `journalGap`, `idlerError` and `heightError` in metres.

For the loaded stand, run the [MacPherson script](#macpherson-front-suspension) with `examples/vehicle-pitman.json` and replace 0.018 with 0.039 in the steering command. At the native 2 kHz reference rate the sector reached 4.630°, the link moved forward by 0.604 mm and the wheel heading reached 6.083°. Peak native drive torque was 270.83 N m, with a 1447 N peak universal reaction.

#### Chrono 10 steering measurements

The external control mounts a native `ChPitmanArm` on the preceding MacPherson test stands. The link, arm, universal joint and `ChLinkRevoluteSpherical` idler are native. On the fixed and vertically guided stands the probe disables the prescribed angle motor and fits a revolute bearing and `ChLinkRSDA` at the same location. This reproduces finite actuator stiffness and damping, 1232.1 N m/rad and 78.7175 N m s/rad. The target is 39 mm of sector arc times sin(2πt / 0.16). The original force cap remains inactive. A third run on the fixed stand retains Chrono's angle motor set to zero. The matching PhysJS run sets the sector limits to [0, 0] and compares the combined motor and stop moment to the negative of the native reaction on the chassis.

At each frequency the table shows maximum absolute differences over both wheels after one step and every 10 ms to 160 ms. Vector differences use Euclidean norms. PhysJS used 144 iterations. The native solver, four radial contacts and three-axis hub loads match the MacPherson controls.

| Maximum difference | 2 ms | 1 ms | 0.5 ms |
| --- | ---: | ---: | ---: |
| Fixed hub position (µm) | 58.79 | 31.75 | 18.02 |
| Fixed centre link position (µm) | 34.89 | 16.85 | 7.591 |
| Fixed sector torque (N m) | 0.6367 | 0.3753 | 0.2407 |
| Fixed journal force (N) | 3.641 | 2.12 | 1.335 |
| Loaded hub position (µm) | 20.81 | 11.16 | 6.19 |
| Loaded centre link position (µm) | 38.33 | 20.75 | 11.68 |
| Loaded arm position (µm) | 19.17 | 10.39 | 5.868 |
| Loaded sector torque (N m) | 0.4485 | 0.257 | 0.1527 |
| Loaded journal force (N) | 2.5 | 1.431 | 0.8414 |
| Loaded idler force (N) | 1.667 | 0.8454 | 0.4241 |
| Loaded tie rod force (N) | 2.083 | 1.083 | 1.048 |
| Loaded wheel heading (µrad) | 272.5 | 147.2 | 82.55 |
| Loaded radial force (N) | 1.762 | 0.8543 | 0.4046 |
| Locked centre link position (µm) | 4.161 | 0.9936 | 0.242 |
| Locked sector reaction (N m) | 0.4025 | 0.2042 | 0.204 |
| Locked wheel heading (µrad) | 40.96 | 10.53 | 3.868 |

At 1 kHz, the direct TypeScript and resumed Wasm runs agreed on all samples, final wheel states and world checksums. The repeats used the same JavaScript vehicle controller, loaded the scenario through YAML and restored checkpoints at 25, 93 and 126 ms.

The locked sector reaction remains sensitive to the solver iteration count. At 500 Hz, increasing the iteration count from 48 through 96, 144, 192, 288 and 432 changed the first-step torque discrepancy from 0.4112 N m through 0.2599, 0.2045, 0.1555 and 0.0851 N m to 0.0336 N m. Small constraint gaps alone do not establish load convergence. At 144 iterations, loaded chassis height differences rose from 0.835 to 1.130 and 1.323 µm as step size fell from 2 to 1 and 0.5 ms. Check the signals of interest under refinement.

The model assumes parallel vertical steering pivots, equal arms, a centred link at assembly, ideal bearings and a massless idler. It omits unequal-arm steering trapezoids and flexible link joints. The direct reference covers parked spindles, symmetric mounting and a left-side sector. Separate tests check both arm sides, nonlinear stroke calibration, inertia and force balance, and a rolling vehicle with column assistance and backlash. The next control measures powered cornering with a direct actuator. Assisted gearbox accuracy remains outside these comparisons.

#### Powered cornering with free spindles

[vehicle-turn-pitman.json](../../examples/vehicle-turn-pitman.json) starts at 9 m/s with four 0.32 m wheels at 28.125 rad/s. The free 1200 kg chassis carries the preceding Pitman linkage, MacPherson front struts and rear vertical guides. The controller uses [single-point disc contact](#single-point-disc-contact) with Chrono Fiala tyres, explicit wheel exchange, projected spindle torque and spin transport. The direct drive commands +100 N m per corner, coasts from 110 ms and brakes at 120 N m per corner from 150 ms. Steering reverses during the manoeuvre.

```ts
import { readFileSync } from 'node:fs';
import {
  applyVehicle, getVehicleSteeringState, loadScenario, restoreScenario, snapshotScenario, step,
} from '@danielsimonjr/physjs';

let scene = loadScenario(readFileSync('examples/vehicle-turn-pitman.json', 'utf8'), 'json');
const hz = 1000;
for (let i = 0; i < hz / 5; i++) {
  const t = i / hz;
  if (i === 109) scene = restoreScenario(snapshotScenario(scene));
  const controller = scene.controllers.get('rig');
  if (controller?.type !== 'wheeled') throw Error('expected a wheeled controller');
  const car = controller.vehicle;
  const arc = 0.045 * Math.sin(2 * Math.PI * t / 0.24);
  const report = applyVehicle(scene.world, car, {
    gear: 1, steering: arc / car.rack!.travel, throttle: t < 0.11 ? 1 : 0, brake: t >= 0.15 ? 1 : 0,
  }, 1 / hz);
  step(scene.world, 1 / hz);
  if ((i + 1) % 10 === 0) {
    const s = getVehicleSteeringState(scene.world, car);
    console.log(s.position, s.left.angle, report.wheels[0]!.spindle?.axleTorque);
  }
}
```

The independent control assembles native Chrono Vehicle 10.0.0 `ChPitmanArm`, `ChMacPhersonStrut`, four spinning `ChSpindle` bodies and four JSON-loaded `FialaTire` force elements on `FlatTerrain` at friction 0.75. Each upright weighs 8 kg. The hub, wheel and tyre together weigh 28 kg with 0.65 kg m² transverse inertia. Front spin inertia includes a 0.90 kg m² spindle and a coupled 0.02 kg m² shaft. Rear spindle inertia is 0.92 kg m². PhysJS combines each upright and hub into a 36 kg carrier with inertia [0.30, 0.85, 0.85] kg m² and a separate scalar spin inertia of 0.92 kg m². The host supplies the same sector spring and damper as above, rear guides, rear coilovers and equal and opposite wheel and carrier torque commands. Every step evaluates all native tyre forces and moments at entering speeds and applies them at the spindles. No wheel heading or normal load is prescribed.

[Short regression samples](../../functions/tests/fixtures/chrono-pitman-turn.csv) cover both sides after 2 and 10 ms. The full comparison samples both sides after one step and every 10 ms to 200 ms. The table gives maximum absolute differences against Chrono's implicit Euler solver with sparse LU and up to 16 Newton iterations. Vector differences use Euclidean norms. PhysJS uses 112 solver iterations.

| Peak difference | 2 ms | 1 ms | 0.5 ms |
| --- | ---: | ---: | ---: |
| Chassis position (mm) | 3.913 | 2.237 | 1.219 |
| Yaw rate (rad/s) | 0.04114 | 0.024 | 0.01321 |
| Front hub position (mm) | 8.751 | 5.048 | 2.787 |
| Sector travel (mm) | 2.465 | 1.456 | 0.7971 |
| Tie rod force (N) | 76.66 | 44.26 | 27.17 |
| Front wheel speed (rad/s) | 0.1484 | 0.08632 | 0.04787 |
| Front tyre force (N) | 493.1 | 290.9 | 158.1 |
| Front hub moment (N m) | 145.9 | 86.26 | 47.01 |
| Rear tyre force (N) | 120.4 | 70.86 | 40.87 |

A centred steering bearing isolates one source of step sensitivity. Apply a transverse 300 N m moment to a spindle rotating at 30 rad/s. The entering moment has zero projection on the steering axis. In native implicit Euler the first-step change of yaw rate times the assembly's 0.85 kg m² yaw inertia divided by the step gives −17.983, −8.998 and −4.500 N m at 2, 1 and 0.5 ms. A 1000 N lateral force 0.3 m below the spindle produced the same effect. Reversing spin reversed the sign. The native linearized solver, loading the upright directly in native implicit Euler and both PhysJS steppers on this rigid two-hinge test kept absolute yaw speed below 10⁻¹² rad/s.

Two additional car controls separate the effects of the solver and the load path.

- Native linearized implicit Euler gave peak front force differences of 2729, 279.7 and 147.4 N. The 2 ms run showed large alternating traction, with a peak front spin difference of 2.061 rad/s. Use smaller steps for this setup.
- With the native fully implicit solver, the host applied the measured axial moment to the rotor and the transverse bearing couple directly to the upright. The total entering wrench stayed the same. This composed control mirrors the PhysJS load split. Peak differences were 36.11, 19.59 and 11.3 N in front tyre force, 0.2867, 0.1676 and 0.1062 mm in chassis position and 0.003069, 0.001818 and 0.001168 rad/s in yaw speed. The peak tie force differences of 27.27, 27.2 and 27.17 N were less sensitive to step size. Check iteration convergence before relying on constraint loads.

The 1 ms TypeScript run and a YAML round trip with the Wasm rigid stepper and restores at 25, 109, 126 and 170 ms agreed exactly on all recorded samples, final vehicle state and world checksum. Both use the JavaScript vehicle controller. This comparison checks a short powered steering reversal on a synthetic calibration. PhysJS advances spin separately from the upright and predicts spin transport. It has no distinct rotating hub body, tyre carcass or finite bearing clearance in this model. The native throttle and brake commands are prescribed torques. This control does not test a stock engine or a complete gearbox schedule.

### Handwheel, pinion and electric assist

Use [vehicle-column.json](../../examples/vehicle-column.json) to drive a free chassis through a turn, reverse the steering, then brake. Its front rack includes two rotating bodies and a torsion bar. Steering loads can turn the handwheel from the road side. Omit `column.assist` for manual steering. Omit `column` to keep the direct rack actuator.

```ts
import { readFileSync } from 'node:fs';
import {
  applyVehicle, getPosition, getVehicleSteeringState, loadScenario, step,
} from '@danielsimonjr/physjs';

const source = readFileSync('examples/vehicle-column.json', 'utf8');
const { world, controllers } = loadScenario(source, 'json');
const controller = controllers.get('controller');
if (controller?.type !== 'wheeled') throw Error('Expected a wheeled controller');
const car = controller.vehicle;
const rack = car.rack;
if (!rack?.column) throw Error('Expected a steering column');

const fullLock = rack.travel / rack.column.ratio;
for (let i = 0; i < 500; i++) {
  const angle = i < 150 ? 0.65 : i < 350 ? -0.4 : 0;
  applyVehicle(world, car, {
    steering: angle / fullLock,
    gear: 1,
    throttle: i < 200 ? 0.75 : 0,
    brake: i >= 350 ? 0.6 : 0,
  }, 0.001);
  step(world, 0.001);
  if ((i + 1) % 100 === 0) {
    const s = getVehicleSteeringState(world, car);
    console.log(i + 1, getPosition(world, car.chassis), s.position, s.column);
  }
}
```

The car starts at 11.2 m/s on a level road. At 100 ms the handwheel has turned 0.49794 rad, the pinion 0.45984 rad and the rack has moved −9.197 mm. The bar and assist supply +4.160 and +4.781 N m at the pinion. At 300 ms both torques are negative. After 500 ms the car has moved 5.6675 m forward and 87.73 mm across the road. Removing assist reduces the lateral displacement to 61.58 mm under the same commands.

#### Geometry and control

Set `suspension.steering.column` on a rack or Pitman steering gear with guided, wishbone or MacPherson suspension. By default the two shafts spin in chassis bearings on a common longitudinal axis. Their masses add to that of the vehicle. The pinion centre sits one pitch radius above the rack. For a trailing rack, positive steering rotates both shafts about chassis −Z. For a leading rack with positive travel the axis is +Z.

| Field | Meaning |
| --- | --- |
| `column.offset`, `column.length` | Pinion station along chassis X, default 0 m, and positive shaft path length from pinion to handwheel in m. A straight column follows −Z. Keep the pinion between the rack eyes throughout travel. |
| `column.handwheel`, `column.pinion` | Each requires `mass` in kg and `inertia` as three positive principal moments in kg m². The last entry is the moment around the shaft. |
| `column.stiffness`, `column.damping` | Torsion bar stiffness K in N m/rad and damping C in N m s/rad. |
| `column.backlash` | Optional clearance b on **each** side of the gear mesh, in m. Defaults to zero. Must be smaller than the rack stroke in one direction. |
| `column.assist` | Optional pinion motor with nonnegative torque `gain`, positive `fadeSpeed` in m/s, positive `maxTorque` in N m and positive free `speed` in rad/s. |

Let r = sign(travel) × pinionRadius. The driver's target is `steering × travel / r` radians. The existing rack gains become handwheel gains k r² and c r². The bound on driver torque is `maxForce × |r|`. With the column fitted, use `setJointServo` on `rack.column.driverJoint` in **rotary units** to change the driver gains or reduce its torque cap to zero for a free handwheel. Later steering commands preserve that tuning. The rack joint itself remains passive.

The implicit bar exerts K δ + C δ̇ on the pinion and the opposite on its input shaft. For a straight column δ = handwheel angle − pinion angle. A signed gear constraint couples rack displacement x and pinion angle θ. With backlash, the gear allows free travel while |x − r θ| < b and transmits a unilateral reaction at each flank. Rack stops, tire feedback, spring, motors and gear coupling act through the same bodies. Rack force can exceed the driver's equivalent force limit due to assist, road reactions or stored mechanical energy.

Assist samples elastic bar torque at each call to `applyVehicle` or `setVehicleSteering`. At signed chassis forward speed u the motor uses torque magnitude

`min(maxTorque, gain × |K δ| / (1 + (u / fadeSpeed)²))`.

Its velocity target is sign(δ) × speed. It can brake a pinion driven faster than this target. Zero sensed twist disengages the motor. Refresh commands once per fixed step, including when holding the steering input constant. The last motor command persists until replaced. A high gain and long sample period can produce oscillation.

`getVehicleSteeringState` reports the actual `pinionAngle` and `pinionSpeed`, mesh `force` on the rack, and `pinionTorque` transmitted **to** the rack, equal to r times that force. Its `column` state contains the two body and three joint handles, `target`, `angle` and `speed` at the handwheel, `twist`, `twistSpeed`, `meshError`, `driverTorque`, `barTorque`, `assistTorque`, stored `energy` = K δ² / 2 and dissipated `dampingPower` = C δ̇². Torques use the last solve and project onto the current shaft direction. The power products `driverTorque × speed` and `assistTorque × pinionSpeed` may be negative. Named checkpoints preserve the rotor poses, unwrapped angles, backlash, live commands and reactions. `setVehicleEnabled` and `detachVehicleSuspension` include both rotors.

The default shaft model assumes coaxial bearings, rigid gear teeth and ideal axial alignment. The model omits tooth pressure angle, battery drain and motor thermal limits. Keep angular increments below π per step for turn tracking. The [mechanical tests](../../functions/tests/vehicle-column.test.ts) include first-step energy balance inside the clearance, flank engagement, free-handwheel feedback and speed-dependent assistance.

### Universal joints and steering column phase

Use [vehicle-cardan.json](../../examples/vehicle-cardan.json) in the [handwheel example](#handwheel-pinion-and-electric-assist) for a double Cardan column. Two crosses and an inclined intermediate shaft connect the handwheel to the lower shaft. Its output twists the bar that drives the pinion. The extra bodies add their own mass, rotor inertia and bearing reactions. The example deliberately clocks the two yokes differently. Set `phaseOffset` to zero for matched yokes, remove `intermediate` for a single joint, or omit `cardan` for the original straight drive.

A universal joint is also available independently of vehicles.

```ts
import {
  addBody, addJoint, createWorld, getJointReaction, getUniversalJointState, step,
} from '@danielsimonjr/physjs';

const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const base = addBody(world, { type: 'static' });
const rotor = addBody(world, {
  type: 'dynamic', mass: 1, inertia: [0.04, 0.04, 0.05], angularVelocity: [2, 0, 1],
});
const cross = addJoint(world, {
  type: 'universal', bodyA: base, bodyB: rotor, anchorA: [0, 0, 0],
  axis: [1, 0, 0], secondaryAxis: [0, 1, 0],
});
step(world, 0.001);
console.log(getUniversalJointState(world, cross), getJointReaction(world, cross));
```

- Supply the cross center in world metres. `anchorB` defaults to `anchorA`. The two anchors stay coincident. The journal directions `axis` on body A and `secondaryAxis` on B are **the pins of the cross**. Each must be nonzero, perpendicular to the other and given in world coordinates at assembly. The joint stores them in each body's local frame. It requires a 3D world.
- Three rows constrain the centers. The remaining row holds the angle between journals at π/2. Its rate is the relative angular velocity projected on the normalized cross product of the journals. Rotation about each journal remains free. The joint supports the usual collision filtering and break thresholds. Use separate bearings for a rotating shaft drive. Avoid duplicating the center constraints with fully locked bearing mounts on both shafts.
- `getUniversalJointState` gives the two `anchorA` and `anchorB` world points, `axisA` and `axisB` world unit directions, residual center separation `drift` in m and signed angle minus π/2 in `error` (rad). `getJointReaction` reports world force in N and couple in N m on B at the cross. If an external pose edit leaves the journals collinear the separating direction is ambiguous. For cross product magnitude below 10⁻¹⁰ the solver chooses a deterministic tangent. Restore an assembled pose before using the resulting reactions as measurements.
- Use the same joint fields in named JSON and YAML scenarios, with body IDs in place of handles. Scenario and world checkpoints retain both journal directions and the last reaction.

#### Steering geometry

Set `suspension.steering.column.cardan` on a physical rack. The column length now follows the shaft path from pinion to handwheel. In the neutral pose the first straight section points along chassis −Z, then a bend about chassis X lifts or lowers the inclined shaft. The signed spin axis on the inclined section is the straight spin axis rotated through that bend.

| Setting | Meaning |
| --- | --- |
| `bend` | Signed radians. Positive rises towards the driver. Keep the magnitude below π/2 minus 10⁻⁶ rad and well clear of this mechanical singularity in practice. |
| `lowerLength` | Distance in m from the pinion to the first cross. |
| `output` | Lower shaft `mass` and `inertia`. The mass center is at the first cross. |
| `phase` | Rotation in rad of the lower journal on the inclined shaft from +X about its signed spin axis. Default zero. |
| `intermediate` | Optional second joint with inclined `length` in m, a `rotor` and an optional `phaseOffset` in rad. The offset adds to `phase` at the upper cross. The rotor center is midway between crosses. |

Every rotor uses kg and three positive principal moments in kg m² in its own frame, with the third about its spin axis. Positive shaft lengths must leave room for the handwheel section. In the single-joint layout this section follows the incline. In the double-joint layout the handwheel and lower shafts are parallel. The handwheel uses a revolute bearing. Each additional shaft uses a bearing that locks only its two swing angles. The crosses locate the shaft centers.

The driver target remains a handwheel target. The usual steering scale maps it to a nominal rack target for readback. Actual rack displacement depends on yoke phase, twist, backlash and reactions. With an inclined shaft angle θ and journal phase p, the ideal straight shaft angle is

```text
F(a) = atan2(cos(bend) sin(a), cos(a))
straight angle = F(θ + p) − F(p)
speed ratio = cos(bend) / (1 − sin²(bend) sin²(θ + p))
```

Unwrap angles over multiple turns. In a double joint this equation applies at both ends of the intermediate shaft, using the respective phase. Equal phases give matching angles and speeds at the two straight shafts. The intermediate shaft still varies in speed. The solver enforces journal geometry through forces and torques, so finite iterations, dynamic loading and time discretization can leave a small residual.

Read `getVehicleSteeringState(world, car).column!.cardan!` for `angle` and `speed` of the output relative to the chassis, `intermediateAngle` and `intermediateSpeed` if present, and `handwheelTorque` and `outputTorque` from the crosses. These are signed projections of the last reaction couples onto the current spin axes. `drift` and `error` are maximum absolute cross residuals. The outer column's `twist` and `twistSpeed` now refer to the lower shaft relative to the pinion. This is the twist sensed by the assist.

The state includes `output`, its `bearing`, the `lower` universal joint and any `intermediate` shaft, bearing and upper joint handles. Controller pause, detach, tire filtering and scenario restart include these parts. The model covers coplanar fixed bends and ideal joints. It omits journal inertia, bearing friction, clearance in the crosses and compliant column mounts. Reduce the time step and monitor joint errors as the bend or shaft speed increases.

### Telescoping handwheel and driver loads

The [telescoping steering example](../../examples/vehicle-telescope.json) combines a double Cardan shaft with a sliding handwheel. Pull the wheel while steering into the first turn, then push it away while reversing direction. The moving wheel changes the load on its bearing and the steering torque reaches the road through the same shafts and rack.

```ts
import { readFileSync } from 'node:fs';
import {
  applyVehicle, applyVehicleHandwheelLoad, getVehicleSteeringState,
  loadScenario, setVehicleTelescopeLength, step,
} from '@danielsimonjr/physjs';

const { world, controllers } = loadScenario(
  readFileSync('examples/vehicle-telescope.json', 'utf8'), 'json'
);
const entry = controllers.get('controller');
if (entry?.type !== 'wheeled') throw Error('expected a vehicle');
const car = entry.vehicle;
const fullLock = Math.abs(car.rack!.travel) / 0.02;
for (let j = 1; j <= 500; j++) {
  const angle = j <= 150 ? 0.65 : j <= 350 ? -0.4 : 0;
  setVehicleTelescopeLength(world, car, j <= 150 ? 0.154 : j <= 350 ? 0.09 : 0.12);
  applyVehicleHandwheelLoad(world, car, {
    pull: j <= 70 ? 220 : j > 150 && j <= 220 ? -220 : 0,
    torque: j <= 100 ? -2 : j > 150 && j <= 250 ? 1.7 : 0,
  });
  applyVehicle(world, car, {
    gear: 1, throttle: j <= 200 ? 0.75 : 0,
    brake: j > 350 ? 0.6 : 0, steering: angle / fullLock,
  }, 0.001);
  step(world, 0.001);
  if (j % 20 === 0) {
    const t = getVehicleSteeringState(world, car).column!.telescope!;
    console.log(j, t.length, t.force, t.torque, t.stops?.engaged);
  }
}
```

#### Sleeve and wheel

Set `suspension.steering.column.telescope` for straight, single or double Cardan shafts. Omit it for fixed reach. The `column.handwheel` rotor still describes the wheel at the driver’s end. A separate `sleeve` rotor adds mass and inertia at the upper chassis bearing. The wheel slides relative to that sleeve on a prismatic joint. Its ideal spline transmits torque and lateral loads while allowing axial motion. The sleeve rotates in the bearing, keeping the Cardan centres fixed relative to the chassis as the driver adjusts the wheel.

| Field in `telescope` | Meaning |
| --- | --- |
| `sleeve` | Positive `mass` in kg and three principal moments in `inertia` in kg m². Local Z follows the shaft. |
| `length` | Initial centre separation between sleeve and handwheel in metres. Included in `column.length`. It must leave positive shaft length from the last joint or pinion to the sleeve. |
| `limits` | Positive increasing [minimum, maximum] separations in metres, containing the initial length. |
| `stiffness`, `damping` | Positive axial spring stiffness in N/m and nonnegative damping in N s/m. |
| `stops` | Optional [buffer curves](#bump-and-rebound-buffers) for short (`bump`) and long (`rebound`) separations. Engagement lengths lie strictly inside the hard limits. |

The example starts with a 0.7 m column, a 0.15 m lower shaft and 0.30 m intermediate shaft. The sleeve is 0.13 m from the upper cross and the handwheel a further 0.12 m away. The hard travel interval is [0.06, 0.195] m. The buffers engage below 0.085 m and above 0.16 m.

#### Applying loads and measuring reactions

- `setVehicleTelescopeLength(world, car, target)` changes the spring rest length in metres. The target starts at the initial separation, must remain inside the travel limits and persists across steering commands. Actual motion depends on the applied force, handwheel inertia and chassis acceleration. The implicit spring and damper give k × (target − length) − c × speed. Changing the target can add or remove energy.
- `applyVehicleHandwheelLoad(world, car, { pull, torque })` works on any physical column. Both values default to zero. Positive pull in N acts towards the driver along the wheel’s local −Z. Positive torque in N m steers right, including on a leading rack where the positive spin axis points away from the driver. The chassis takes the opposite wrench at the handwheel centre, conserving linear and angular momentum. These are one-step loads held in the entering world frame. Apply them once per step alongside the regular steering command.
- The driver servo acts at the upper bearing. To steer solely by hand torque, set the torque cap of `column.driverJoint` to zero using `setJointServo`. With a telescope, `column.angle`, `column.speed` and `column.cardan?.handwheelTorque` describe the upper sleeve. The spline constrains the handwheel to share its rotation. `column.handwheel` remains the sliding body handle.
- `getVehicleSteeringState(world, car).column!.telescope` exposes the `sleeve` and prismatic `joint` handles, world extension `axis`, `length`, `speed` and `target`. Its `force` on the wheel includes spring and damper `springForce` and all end reactions `stopForce`. With optional buffers, `stops.force` is their contribution alone. The signed `torque` is the spline couple on the wheel about the positive steering axis. Forces and torques come from the last step. Current `elasticEnergy` in J includes the axial spring and buffers. `dampingPower` in W equals c × speed².
- A named checkpoint preserves the positions, velocities, reactions, current target and pending loads. Vehicle enable, detach and tyre filtering include both the wheel and sleeve. The slide assumes a keyed, frictionless shaft with rigid radial guidance. It omits spline backlash, compliant journals, tilt adjustment and irreversible crash collapse.

### Optional TMeasy startup

For TMeasy or TMsimple set `tire.startup` to `{ "begin": 0.1, "end": 0.25 }` to use Chrono's optional startup interval. Supply nonnegative, strictly increasing times in seconds. Omitting the option gives full force from the first step. For prescribed tyre calls, set `input.time` in seconds. It defaults to zero. A vehicle reads `world.time` before stepping, so a vehicle added after the interval starts with full force.

Let u be elapsed time since `begin`, divided by the interval and clipped to [0, 1]. The factor u − sin(2πu)/(2π) scales both tangential forces and all three contact moments, including the rolling torque in the wheel speed solve. Vertical force and tread deformation continue throughout the interval. A wheel landing later uses the current world time.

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

#### Independent four-point measurements

The [180 prescribed samples](../../functions/tests/fixtures/chrono-four-point.csv) use Chrono 10.0.0 `ChTMeasyTire` with `CollisionType::FOUR_POINTS` and the [example](../../examples/vehicle-four-point.json) calibration. Vary spindle heading among −0.31, 0 and +0.23 rad and camber among −0.14, 0 and +0.11 rad. Use four heights from 294 to 327 mm on a level road, a compound grade, a crease between two grades, a forward step and a lateral shoulder. The raised surfaces are 35 mm high with friction 0.42. The base friction is 0.75. Start each case with relaxed tread, 8 m/s forward, 0.55 m/s lateral, 0.2 m/s downward, spin 26 rad/s and zero radial damping. In PhysJS, invert the front-right Ackermann steering angle to set each requested heading.

Of the 180 poses, 53 were unloaded, 6 had two active probes, 37 had three and 84 had all four. Every count and final material agreed. Across the full prescribed comparison, maximum absolute component differences were below 2.1 × 10⁻¹⁶ m in depth, 1.8 × 10⁻¹⁶ m in position, 5.6 × 10⁻¹⁶ in frame directions, 5.2 × 10⁻¹¹ N in force and 5.3 × 10⁻¹³ N m in contact couple.

The [74 driving samples](../../functions/tests/fixtures/chrono-four-point-drive.csv) use separate native four-point evaluations at the entering state and a 300 kg translating quarter car with 1.2 kg m² wheel inertia. Use 1500 N s/m radial damping, 9.81 m/s² gravity, 1 ms semi-implicit Euler steps, 4 m/s forward and 0.2 m/s lateral speed and 12.5 rad/s spin. Start 310.3 mm before the cleat centre at 303 mm hub height. Apply +110 N m for 60 ms, coast for 60 ms, then apply −160 N m for 60 ms. Record the first step and every fifth step through 180 ms. Mode 0 is straight and upright. Mode 1 uses the angled example. PhysJS uses four identical wheel loads and fixed chassis orientation. Increasing the massless mount stiffness K approaches the direct spindle attachment in the reference.

| Heading and stepper | K (N/m) | Peak height error | Peak force component error | Peak spin error |
| --- | ---: | ---: | ---: | ---: |
| Straight, TS | 10¹¹ | 0.248 µm | 0.0232 N | 1.11 × 10⁻⁶ rad/s |
| Straight, TS | 10¹² | 0.0248 µm | 0.00232 N | 1.11 × 10⁻⁷ rad/s |
| Angled, Wasm | 10¹¹ | 0.196 µm | 0.109 N | 1.15 × 10⁻⁵ rad/s |
| Angled, Wasm | 10¹² | 0.0196 µm | 0.0109 N | 1.15 × 10⁻⁶ rad/s |

The [regressions](../../functions/tests/tire-four-point.test.ts) check all 180 query frames, selected steered forces and moments, the loaded transition through a checkpoint and the reaction on a moving support. These measurements cover the stated integration and terrain inputs. They exclude tyre carcass deformation and moving sidewall contact.

#### Independent tread measurements

The [90 prescribed states](../../functions/tests/fixtures/chrono-tread.csv) and [95 driving samples](../../functions/tests/fixtures/chrono-tread-drive.csv) use native Chrono 10.0.0 `ChTMeasyTire` calls. The two single-tyre controls are `FOUR_POINTS` (N = 0 in the files) and `ENVELOPE` (N = 1). The lateral reference is an experiment assembled from 5, 10 or 20 separate native `ENVELOPE` tyres on prescribed spindles. Each tyre uses the example's full calibration, width 0.2/N m and its own deformation history. Place the spindles at the midpoints of equal-width strips along the tilted axle. Drive all at the same angular speed. Divide each native wrench by N, transport its moment to the common hub and sum. This construction checks integration of the native force laws. It does not establish the accuracy of independent strips for a real carcass.

For prescribed cases use spindle heights 303 and 330 mm, camber −0.07, 0 and +0.07 rad, velocities 10 m/s forward and 0.3 m/s laterally, and 35 rad/s spin. Compare a flat road, a 45 mm raised shoulder starting 39 mm to the positive side of the centreline, and level split friction with coefficient 0.28 below lateral coordinate −17 mm and 0.75 elsewhere. At 330 mm and zero camber both single-tyre controls miss the shoulder. Two of five strips carry 3190.42 N. Three of ten or six of twenty carry 2392.82 N. The step covers 30.5% of the tread. Five midpoints estimate 40% and both finer grids estimate 30%. Across the 72 envelope cases the largest absolute force component difference from PhysJS was under 2.4 × 10⁻¹¹ N and hub moment difference under 3.4 × 10⁻¹² N m.

In the driving experiment, integrate a 300 kg quarter car with one 1.2 kg m² wheel, 9.81 m/s² gravity, 1500 N s/m radial damping and 1 ms semi-implicit Euler steps. Start 310.3 mm before the cleat at height 306 mm, forward speed 4 m/s and spin 12.5 rad/s. Apply +110 N m for 60 ms, coast for 60 ms and apply −160 N m for 60 ms. The cleat is 70 mm long, begins at the same lateral offset as the shoulder and extends beyond the tread. Record entering loads and post-step motion at step 1 and every 10 ms. PhysJS uses the example's four identical wheel loads with a 10¹¹ N/m mount approaching direct spindle attachment. Peak recorded values from Chrono are as follows.

| Native control or bank | Normal force | Absolute roll moment | Hub height |
| --- | ---: | ---: | ---: |
| Four points | 3550.70 N | 0 N m | 306.00 mm |
| Centre envelope | 2952.62 N | 0 N m | 306.07 mm |
| Five envelopes | 4192.62 N | 110.67 N m | 317.86 mm |
| Ten or twenty envelopes | 3879.85 N | 94.94 N m | 314.78 mm |

The [tests](../../functions/tests/vehicle-tread.test.ts) replay the loaded crest, check the shoulder and friction transitions, balance moving support reactions and exercise steering and restart. Over all 76 envelope frames with 1, 5 and 20 strips in TypeScript and 10 in Wasm, peak differences were under 68 nm for height, 0.000048 rad/s for wheel speed, 0.0134 N for force and 0.00269 N m for hub moment. The [four-point comparison](#independent-four-point-measurements) separately checks that method. Neither centreline control resolves the cleat's shoulder load here.

#### Physical suspension and startup checks

The [suspension measurements](../../functions/tests/fixtures/chrono-suspension.csv) use Chrono 10.0.0 `ChSystemSMC`, sparse QR and fully implicit Euler. Two vertical `ChLinkLockPrismatic` guides carry 300 kg and 40 kg masses. A stiff `ChLinkTSDA` connects their centres. Its free length is 0.4 m, stiffness 30000 N/m and damping 1800 N s/m. Initial heights are 0.606 and 0.304 m with zero vertical velocity. Each step calls the native TMeasy envelope model at the entering carrier pose, applies its normal force to the carrier and advances the coupled system. The tyre has quadratic stiffness 800000 N/m², normal damping 900 N s/m and camber +0.1 rad.

Move the hub forward at 4 m/s from 0.3103 m before the step edge or cleat centre. Road 3 rises by 45 mm. Road 4 has a 70 mm long, 60 mm tall cleat. PhysJS uses the suspension example with zero traction and rolling resistance, no startup and matching obstacles at both axles to reproduce that prescribed speed. The fixture reports post-step heights, velocities and spring reaction alongside the entering tyre forces. Each half-second trace samples every 10 ms and at changes in contact.

Across all 305 samples from 1, 2 and 4 kHz runs the maximum absolute differences were below 2.8 × 10⁻¹³ m for height, 2 × 10⁻¹¹ m/s for vertical speed, 3.4 × 10⁻⁸ N for spring reaction and 4 × 10⁻⁸ N for tyre load. Both solvers released and regained contact on cleat steps 129 and 141 at 1 kHz, 257 and 280 at 2 kHz, and 513 and 559 at 4 kHz. These figures compare the same contact sampling and implicit spring discretization. The [regression tests](../../functions/tests/vehicle-suspension.test.ts) check the full 1 kHz runs and the first 160 ms at the two higher rates, including each transition.

The [startup measurements](../../functions/tests/fixtures/chrono-tmeasy-startup.csv) enable Chrono's 0.1 to 0.25 s transition with a 0.305 m hub height, +0.1 rad tilt, linear radial law and no vertical damping. Begin with relaxed tread and advance by 1 ms. Use forward and lateral velocities of 10 and 0.3 m/s at 35 rad/s, then repeat from rest strain at 0.05 and −0.02 m/s at 0.4 rad/s. Across 68 samples, maximum differences were below 9 × 10⁻¹² N for handling forces, 8 × 10⁻¹⁴ N m for moments and 10⁻¹⁶ m for tread deformation.

#### Independent wishbone measurements

The [102 recorded samples](../../functions/tests/fixtures/chrono-wishbone.csv) use a native Chrono 10.0.0 assembly with `ChSystemSMC`, sparse QR and fully implicit Euler. The fixed chassis and initially stationary upright have zero gravity. At the nominal 0.3 m strut length the vertical spring exerts zero force. The 40 kg upright has moments [2, 1.5, 1.2] kg m². The upper and lower ball centres sit 0.16 m above and below the hub. The upper arm's span and rise are 0.34 and 0.06 m. The lower arm's are 0.44 and −0.02 m. Both arms have mass 4 kg and moments [0.02, 0.08, 0.08] kg m².

Use `ChLinkLockSpherical` at the balls and a `ChLinkMateGeneric` Y rotation constraint on the upright. A `ChLoadBodyBodyBushingSpherical` at the hub provides a vertical spring of 30000 N/m and damper of 1800 N s/m. Mode 0 uses `ChLinkLockRevolute` for the two inner pivots. Modes 1 and 2 constrain arm X and Y rotation with generic mates and use native `ChLoadBodyBodyBushingSpherical` elements with stiffness [180000, 150000, 210000] N/m and damping [600, 500, 700] N s/m. Bushing force in the fixture acts on the arm. The rigid pin case has no bushing force.

Apply 2200 N upward at the right hub for 80 ms. Switch to 700 N outward for 80 ms, adding 300 N forward in mode 2. Remove all loads for 160 ms. Sample the first step and every 20 ms through 320 ms. At 80 ms and 1 kHz, the native rigid pins give an upward displacement of 51.66 mm and +0.03928 rad camber. With compliant pivots these change to 51.57 mm and +0.04179 rad.

The [tests](../../functions/tests/vehicle-wishbone.test.ts) use 32 solver iterations and the same applied force history. Maximum absolute component differences across the three cases were below these bounds.

| Rate and stepper | Hub position | Hub speed | Camber | Eye displacement | Bushing force |
| --- | ---: | ---: | ---: | ---: | ---: |
| 1 kHz TS | 26.6 µm | 0.55 mm/s | 25.4 µrad | 7.9 µm | 1.13 N |
| 2 kHz Wasm | 13.7 µm | 0.29 mm/s | 12.9 µrad | 4.1 µm | 0.58 N |

Chrono re-evaluates constraints during a fully implicit step. PhysJS linearizes the linkage at the entering pose and solves the force and constraint rows iteratively. These checks measure an isolated corner, with separate tests for tyre loading on a moving road, steered camber and replay. They exclude a full native Chrono vehicle comparison.

#### Independent bushing and stop measurements

The [186 suspension samples](../../functions/tests/fixtures/chrono-suspension-stops.csv) use Chrono 10.0.0 `ChSystemSMC` with sparse LU and fully implicit Euler. The chassis is fixed with zero gravity. A stiff `ChLinkTSDA` runs from a chassis eye 0.30 m above the hub to its centre. Its `LinearSpringDamperForce` uses 30000 N/m, 1800 N s/m, a free length of 0.30 m and the [example's](../../examples/vehicle-suspension-stops.json) two stop curves. The largest sampled bump and rebound forces are +2480.62 N and −2299.78 N.

Mode 0 uses a 40 kg upright on a vertical prismatic slide. Modes 1 and 2 use the preceding right wishbone geometry and eye stiffnesses. Mode 1 has spherical elastic bushings. Mode 2 uses `ChLoadBodyBodyBushingPlastic` with yield forces [600, 450, 350] N. Each bearing has a separate `ChLoadBodyBodyBushingSpherical` for viscous damping. Apply 2600 N upward at the hub for 60 ms, then 2400 N downward for 60 ms. Switch to [1400, 0, 950] N for 20 ms, then [−1100, 0, −900] N for 20 ms. Unload for 140 ms. Measure step 1 and every 10 ms through 300 ms.

The table gives upper bounds on peak absolute component differences using 32 PhysJS iterations over all six isolated trajectories. These measurements exclude road and tyre forces.

| Mount | Stepper | Hub position | Shock thrust | Buffer force | Eye force | Permanent set |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| Slide | TS 1 kHz | 1.65 × 10⁻¹³ m | 2.20 × 10⁻⁸ N | 2.43 × 10⁻⁸ N | — | — |
| Slide | Wasm 2 kHz | 3.50 × 10⁻¹³ m | 3.40 × 10⁻⁸ N | 1.69 × 10⁻⁸ N | — | — |
| Linear | TS 1 kHz | 27.14 µm | 2.62 N | 1.83 N | 3.78 N | — |
| Linear | Wasm 2 kHz | 14.62 µm | 1.46 N | 1.03 N | 2.03 N | — |
| Yielding | TS 1 kHz | 62.94 µm | 2.20 N | 1.52 N | 7.79 N | 79.34 µm |
| Yielding | Wasm 2 kHz | 1.557 mm | 7.76 N | 0.79 N | 259.86 N | 1.840 mm |

The yielding case is sensitive to when the permanent set changes. An independent check applies the endpoint update to Chrono's own positions and preceding sets at every native step. At 165 ms and 2 kHz the lower eye's X deflection was −3.485 mm, its preceding set −0.058 mm and yield travel 3.333 mm. The endpoint rule predicts −0.152 mm. Chrono reported −2.572 mm, a difference of 2.420 mm in that step alone. The largest such discrepancy at 1 kHz was 0.143 mm. Refining the step here gives no guarantee of closer agreement on plastic history.

The [short regression tests](../../functions/tests/vehicle-suspension-stops.test.ts) replay the first 120 ms of the 1 kHz guided shock, check simultaneous buffers and hard limits, and verify cyclic yielding against the implicit 48 kg common-translation solution on both steppers. The energy balance includes recoverable energy, viscous and plastic loss and backward Euler's numerical dissipation.

#### Independent anti-roll measurements

The [78 recorded samples](../../functions/tests/fixtures/chrono-antiroll.csv) use Chrono 10.0.0 core, `ChSystemSMC`, sparse QR and fully implicit Euler on a fixed, gravity-free axle. Both 40 kg hubs start 0.8 m from the centreline. Each 2 kg crank has moments [0.025, 0.025, 0.006] kg m², a 0.22 m lever and a 0.17 m drop link. Two `ChLinkLockRevolute` bearings and two `ChLinkDistance` rods locate the cranks. A `ChLinkRSDA` couples them with 950 N m/rad and 24 N m s/rad. Stiff `ChLinkTSDA` shocks use 30 kN/m and 1800 N s/m without preload.

- Mode 0 uses vertical sliders and 0.3 m vertical shocks. Lift both hubs with 1600 N each for 60 ms then 700 N each for 60 ms.
- Mode 1 uses the same links and shocks. Lift only the right hub with 1600 N for 60 ms. Then apply 700 N up on the left and 700 N down on the right for 60 ms.
- Mode 2 repeats the one-wheel sequence with parallel horizontal 0.4 m arms separated by 0.32 m. Each 4 kg arm uses moments [0.02, 0.08, 0.08] kg m². The drop link attaches at 65% of the lower arm span and the shock at 75%. The chassis eye starts 0.15 m inboard and 0.36 m above the lower shock eye.

Unload for another 120 ms. Sample after step 1 and every 20 ms through 240 ms. In mode 1 at 1 kHz and 60 ms, Chrono gives 5.359 mm upward travel on the undriven left hub and 23.341 mm on the right. Link forces are +461.84 and −458.47 N vertically. They differ in magnitude because the cranks accelerate. The torque on the right crank is +101.67 N m.

The [tests](../../functions/tests/vehicle-antiroll.test.ts) compare both hubs, cranks, drop links, shocks and shaft using 32 solver iterations. The table bounds maximum absolute differences across all three histories.

| Stepper and rate | Hub height | Hub speed | Vertical link force | Shock length | Shock thrust | Twist | Torque |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| TypeScript 1 kHz | 20.1 µm | 0.478 mm/s | 0.250 N | 14.2 µm | 0.796 N | 43.8 µrad | 0.0563 N m |
| Wasm 2 kHz | 10.2 µm | 0.242 mm/s | 0.127 N | 7.20 µm | 0.400 N | 22.4 µrad | 0.0286 N m |

A separate first-step check reflects crank inertia J about the bearing as J/r² at each hub and compares common and differential wheel motion. The work balance includes stored spring energy, viscous loss and implicit Euler’s numerical dissipation. Another check balances linear and angular impulse on a free chassis. The native reference covers an axle assembly with prescribed forces and excludes tyre contact and chassis motion.

#### Independent steering measurements

The [96 samples](../../functions/tests/fixtures/chrono-steering.csv) use native Chrono 10.0.0 core dynamics with a fixed chassis, zero gravity, sparse QR and fully implicit Euler. An 8 kg rack with inertia [0.1, 0.45, 0.45] kg m² runs on a `ChLinkLockPrismatic` guide, driven by a stiff `ChLinkTSDA` of 36000 N/m and 2300 N s/m. The inner eyes sit 0.8 m apart and 0.15 m aft of the front axle at hub height. Each outer eye starts 0.055 m inboard and 0.15 m aft of the hub. A `ChLinkDistance` constrains each tie rod to 0.345 m. The two 40 kg uprights start 1.6 m apart with inertia [2, 1.5, 1.2] kg m². A vertical bushing load on each provides suspension stiffness of 30000 N/m and damping of 1800 N s/m.

- Mode 0 uses `ChLinkLockCylindrical` joints through the hubs. Target −40 mm for 100 ms, then +18 mm for 100 ms, then centre for 100 ms.
- Mode 1 shifts those pivots 30 mm inboard and 25 mm forward, with 0.01 rad toe-in per wheel. Keep the target centred. Apply [1400, 0, −800] N to the right hub for 100 ms, then +25 N m about Y to the left upright for 100 ms. Release for 100 ms. At 100 ms and 1 kHz, Chrono reports +1.2321 mm rack travel and −74.15 N actuator force from the external load.
- Mode 2 repeats the mode 0 steering command with two horizontal, parallel arms per corner. Each arm has 0.4 m span, 4 kg mass and inertia [0.02, 0.08, 0.08] kg m². The outer balls sit 0.16 m above and below each hub. Apply 1500 N up to the right hub during the first 100 ms.

The [comparison tests](../../functions/tests/vehicle-steering-chrono.test.ts) use 48 solver iterations, 20 mm pinion radius and a 5000 N cap that stays inactive. Sample step 1 and every 20 ms through 300 ms. The table bounds the maximum absolute differences across all three modes.

| Stepper and rate | Rack position | Rack speed | Actuator force | Hub position component | Wheel heading | Tie force component |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| TypeScript 1 kHz | 1.97 µm | 0.111 mm/s | 0.268 N | 2.29 µm | 15.9 µrad | 9.50 N |
| Wasm 2 kHz | 1.02 µm | 0.056 mm/s | 0.136 N | 1.12 µm | 7.89 µrad | 9.42 N |

The largest tie-force differences occur during the initial wishbone load. At 1 kHz, the left rod's first-step X force error falls from 9.491 N at 48 iterations to 0.730 N at 96 and 0.057 N at 160. The two cylindrical cases stay below 0.40 N at 48 iterations. Reducing the step size alone does little to reduce that initial wishbone reaction error.

These measurements cover an isolated axle with an unsaturated actuator. Separate [public API tests](../../functions/tests/vehicle-steering.test.ts) check front and rearward rack placement, reflected inertia, pinion power, saturation, travel stops, contact feedback on moving roads, free-chassis momentum and replay. The complete vehicle measurements below add chassis, tyre and road dynamics.

#### Complete steering and drive measurements

The [closed vehicle experiment](../../functions/tests/fixtures/chrono-drive.csv) assembles a free chassis with four physical carriers, independent spinning wheels and a complete steering column in Chrono 10.0.0. It follows the 500 ms driving sequence in [the column example](#handwheel-pinion-and-electric-assist). The [comparison tests](../../functions/tests/vehicle-column-chrono.test.ts) check all four wheel speeds and contact loads, wheel headings, chassis translation, velocity and yaw, rack position, shaft angles and three torque channels at step 1 and then every 20 ms.

- The 1200 kg chassis has moments [800, 1500, 600] kg m². Each 40 kg carrier has moments [2, 1.5, 1.2] kg m². The track and wheelbase measure 1.6 and 2.6 m. Four `ChLinkTSDA` units have 0.4 m free length, 0.302 m initial length, 30000 N/m stiffness and 1800 N s/m damping. The front cylindrical guides sit 30 mm inboard and 25 mm ahead of the hubs. The rear guides are prismatic.
- Each `ChShaft` starts at 35 rad/s with inertia 1.2 kg m². Apply +165 N m per wheel for the first 200 ms, coast for 150 ms and brake with −240 N m per wheel for 150 ms. Each native `ChTMeasyTire` uses envelope contact and the example calibration. Apply its reported wrench to the associated carrier after subtracting the torque stored in wheel spin. All wheels maintain contact and rotate forward.
- The 8 kg rack drives the uprights through two `ChLinkDistance` rods. A zero-pressure-angle `ChLinkMateRackPinion` couples the rack to the 20 mm pinion. Separate revolute bearings support the 1 kg pinion and 2 kg handwheel. The `ChLinkRSDA` driver has 28 N m/rad stiffness, 1.1 N m s/rad damping and a 12 N m cap. The torsion bar has K = 100 and C = 0.6. The native actuator receives the sampled assist torque with gain 2, fade speed 15 m/s and a 10 N m cap. Peak measured PhysJS pinion speed is below 12.44 rad/s, well below the 25 rad/s motor target magnitude.
- Chrono uses `ChSystemSMC`, sparse QR and fully implicit Euler. PhysJS uses 32 solver iterations and explicit TMeasy sampling. Both apply tire loads from the beginning of each step. The first longitudinal force on each tyre is −1082.38 N. The default implicit PhysJS path gives −584.74 N in the same first 1 ms step because the wheel has already accelerated in its slip calculation.

Upper bounds on the largest absolute differences at the 78 sample times follow. Position and tyre force columns bound the largest component across all relevant bodies and wheels. Torque covers the driver, bar and assist.

| Drive and stepper | Chassis position | Chassis yaw | Rack travel | Handwheel angle | Torque | Wheel rate | Tyre force |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Manual TS 1 kHz | 26.5 µm | 27.7 µrad | 4.71 µm | 160 µrad | 0.0085 N m | 0.00133 rad/s | 4.29 N |
| Assisted TS 1 kHz | 48.2 µm | 52.7 µrad | 11.15 µm | 215 µrad | 0.0119 N m | 0.00253 rad/s | 7.81 N |
| Assisted Wasm 2 kHz | 45.2 µm | 51.7 µrad | 10.81 µm | 220 µrad | 0.0120 N m | 0.00255 rad/s | 7.78 N |

Halving the step has little effect on some differences. Chrono uses its rack-and-pinion velocity constraint with phase enforcement off. Its rolling phase error reaches 17.29 µm. PhysJS stabilizes the displacement relation every step. These comparisons cover a custom assembly on a flat road with zero backlash and prescribed throttle, brake and handwheel targets. They do not validate arbitrary steering geometry, low-speed tyre stability, wheel lift or a complete engine and gearbox model.

#### Steering through universal joints

The [78 Cardan samples](../../functions/tests/fixtures/chrono-cardan.csv) repeat the 500 ms assisted drive with native Chrono 10.0.0 `ChLinkUniversal` crosses, `ChLinkMateParallel` shaft guides, sparse LU and implicit Euler at 1 kHz. The pinion drives the same front rack. For the single joint (mode 0) remove `intermediate` from the [Cardan example](../../examples/vehicle-cardan.json). For matched yokes (mode 1) set `phaseOffset` to zero. Mode 2 uses the example unchanged. Both engines use a 0.55 rad bend, a lower journal phase of 0.25 rad and the same 0.7 m path length. The extra 0.8 kg output shaft has 0.005 kg m² of axial inertia. The double joint adds another 0.6 kg and 0.004 kg m² on the inclined shaft.

The first two numerical columns give maximum **native** differences between handwheel and output over the 26 samples per run. The last two columns measure the resulting motion of the vehicle.

| Column | Angle difference (rad) | Speed difference (rad/s) | Rack at 100 ms (mm) | Chassis X at 500 ms (mm) |
| --- | ---: | ---: | ---: | ---: |
| Single joint | 0.06448 | 1.42473 | −8.628 | 85.648 |
| Matched pair | < 2 × 10⁻¹⁶ | < 3 × 10⁻¹³ | −8.817 | 89.028 |
| Pair with 0.7 rad offset | 0.11054 | 2.07426 | −7.968 | 78.635 |

The [regression tests](../../functions/tests/vehicle-cardan.test.ts) check the two shaft angle laws and the driver torque at every recorded frame, and simulate the first 100 ms of each trajectory. Evaluating the analytical Cardan law at the native inclined angles recovers the measured angles within 5 × 10⁻¹⁵ rad. The rate relationship using the end-of-step Jacobian differs by up to 0.01939 rad/s. The finite-step velocities in this implicit solve are sensitive to the interval size.

For the full comparison, PhysJS used 64 solver iterations and 1 ms intervals. The table bounds peak absolute component differences from Chrono at the 26 sample times. Shaft angles include handwheel, output, intermediate and pinion. Rates cover the first three. Torque compares driver, bar and assist. Chassis position covers X, Y and Z.

| Column and integrator | Chassis position (µm) | Rack (µm) | Shaft angle (µrad) | Shaft speed (rad/s) | Torque (N m) | Front heading (µrad) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Single, TS | 26.3 | 11.01 | 234 | 0.00306 | 0.0112 | 84.5 |
| Matched, TS | 47.4 | 10.7 | 287 | 0.00341 | 0.0108 | 93.6 |
| Offset, Wasm | 41.1 | 9.18 | 188 | 0.00407 | 0.00938 | 76.6 |

Across all 1,500 PhysJS steps the largest journal angle error stayed below 35 µrad and the largest center separation below 1.42 µm. The matched arrangement kept the handwheel and output shaft angles within 0.35 µrad of one another. The two models use different time integration and rack phase correction. Chrono's rack position departs from the ideal geared position by up to 16.34 µm in these runs. The figures cover this steering sequence on a flat road with all wheels grounded. They do not predict wear or losses in actual joints.

#### Independent telescoping column measurements

The [52 measured samples](../../functions/tests/fixtures/chrono-telescope.csv) use the [telescoping drive sequence](#telescoping-handwheel-and-driver-loads) on two free vehicles in Chrono 10.0.0. Mode 0 removes the intermediate stage to put the sliding wheel on the inclined shaft. Mode 2 uses both crosses and a 0.7 rad phase offset. A native `ChLinkLockPrismatic` keeps a 2 kg wheel aligned with a rotating 0.8 kg sleeve. A stiff `ChLinkTSDA` and `LinearSpringDamperForce` provide 10000 N/m stiffness, 120 N s/m damping and the example’s two nonlinear buffers. The prescribed commands avoid the hard limits. Reaction torque is the projection of the native prismatic couple on the wheel onto its positive steering axis.

The four TMeasy tyres, suspension, steering controller and road follow the [complete drive](#complete-steering-and-drive-measurements). Both runs use 1 ms steps with steering reversal at 150 ms and braking from 350 ms. The native solver uses implicit Euler and sparse LU. PhysJS uses 64 iterations. The following bounds are maximum absolute differences at step 1 and every 20 ms through 500 ms.

| Upper shaft and stepper | Length | Axial speed | Axial force | Buffer force | Spline torque | Rack travel |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Inclined, TS | 2.30 µm | 0.081 mm/s | 0.0384 N | 0.0407 N | 0.00526 N m | 9.30 µm |
| Straight, Wasm | 0.646 µm | 0.021 mm/s | 0.00917 N | 0.0113 N | 0.00439 N m | 8.12 µm |

At 40 ms in mode 2 the native wheel reaches 169.134 mm with −320.82 N of rebound force. At 180 ms the wheel retracts to 74.846 mm with +439.22 N of bump force. Native rack phase error reaches 12.36 µm in the single-joint run. PhysJS corrects rack phase each step. These custom assemblies exercise the stated settings on level ground. They provide no calibration for friction, driver anatomy or occupant safety.

The [public regressions](../../functions/tests/vehicle-telescope.test.ts) independently reconstruct the axial force at every reference sample and replay the first 40 ms in both geometries. Separate straight-column tests cover signed torque, hard impacts and momentum. For an initially unloaded slide of mass m on a fixed base, an axial force P gives first-step speed P Δt / (m + c Δt + k Δt²). The energy check includes viscous work and the extra kinetic and elastic increments dissipated by backward Euler.

### Telemetry and restart

Each wheel reports `angularSpeed` in rad/s, accumulated `angle` in radians, and signed `brakeTorque` and `rollingTorque` in N m. While in contact, `wheel.tire` reports slip ratio, slip angle, longitudinal and lateral forces in N, aligning moment in N m, and grip utilization in [0, 1]. `wheel.contact.force` includes suspension and both tyre forces in world coordinates.

Wheel speeds initialize from each hub’s velocity along its tire heading, including any static toe set by the steering rack. To reproduce an inertial controller's trajectory, save and restore its state alongside the world. Wheel speeds and angles use the same order as the telemetry.

```ts
import { getVehicleState, setVehicleState, snapshot, restore } from '@danielsimonjr/physjs';

const checkpoint = { world: snapshot(world), wheels: getVehicleState(vehicle) };
// Advance the simulation, then rewind both states.
restore(world, checkpoint.world);
setVehicleState(vehicle, checkpoint.wheels);
```

For TMeasy, TMsimple, PAC89 and PAC02, `getVehicleState` includes `bristles`, an eight-element array by default with each wheel’s longitudinal and lateral displacements. With N tread strips, store 8N numbers in wheel order, then strip index order, with the longitudinal component first in each pair. Transient PAC02 also saves `relaxedSlip` in the same order and size. Each pair holds a ratio in [−1, 1] and an angle in [−π/2 + 0.01, π/2 − 0.01] rad. Include all configured arrays when calling `setVehicleState`. Named controllers retain it in `snapshotScenario` and `restoreScenario`. A new JSON or YAML scenario starts with relaxed tread. Disc contact is recomputed from body poses on every call. The world snapshot contains the absolute startup time, carrier poses and velocities, guide settings and joint reactions. Save both the world and wheel state for an exact restart.

The default drive synchronizes gears instantly. Choose [physical shaft drive](#physical-shaft-drive) for clutch transients and cross-axle friction. The tyre models above omit deformable carcasses and manufacturer-specific tyre parameter files. For a deformable carcass, mount a [pressurized shell tire](SHELL_TIRES.md) on a rigid spindle and use its reactions as the wheel loads. The example coefficients illustrate the models and require calibration for a real vehicle.
