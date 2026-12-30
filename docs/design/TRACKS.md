# Tracked vehicles

Use the [pin-linked track](#articulated-track) to study individual shoe impacts, sprocket engagement and hinge loads. The distributed controller below provides a lower-cost suspension and traction model for driving on rigid or deformable ground.

Skip `applyTrackedVehicle` and `applyArticulatedTrackSoil` while the [chassis is paused](MOTION.md#pausing-a-body). A single disabled chassis causes a `RangeError` for the entire batch, leaving belt motion, ground loads and soil history unchanged. Articulated shoes and wheels are separate bodies. Pause them individually to freeze the whole assembly. A paused shoe contributes no soil contact while its chassis remains enabled.

## Distributed belts

The [tracked vehicle example](../../examples/tracks.json) drives a dynamic 3D chassis over rigid ground or [deformable soil](SOIL.md). The left and right belts each have their own sprocket speed, travel, drive torque and brakes. Call `applyTrackedVehicle` once before each matching world step.

```ts
import { readFileSync } from 'node:fs';
import {
  addBody, addCollider, applyTrackedVehicle, createTrackedVehicle, createWorld,
  step, trackShoePoses,
} from '@danielsimonjr/physjs';

const world = createWorld({ dims: 3, gravity: [0, -10, 0] });
const ground = addBody(world, { type: 'static', position: [0, -1, 0] });
addCollider(world, ground, {
  shape: { type: 'box', halfExtents: [20, 1, 20] }, density: 1,
});
const body = addBody(world, {
  type: 'dynamic', mass: 2000, inertia: [2000, 2500, 1200], position: [0, 0.65, 0],
});
const config = JSON.parse(readFileSync('examples/tracks.json', 'utf8'));
const vehicle = createTrackedVehicle(world, body, config);
const dt = 0.01;
for (let i = 0; i < 100; i++) {
  const report = applyTrackedVehicle(world, vehicle, { throttle: 0.5, steering: 0.1 }, dt);
  step(world, dt);
  if (i === 99) console.log(report.left.speed, report.right.traction);
}
const shoes = trackShoePoses(vehicle, 'left');
```

## Geometry and controls

Use +Z forward and +Y up in chassis coordinates. The tracks run at X = ±`track`/2, left on −X. The sprocket centres are at Z = ±`wheelbase`/2 and unloaded Y = `anchorY - restLength`. Geometry uses metres. The complete loop length is twice the wheelbase plus 2π times the sprocket `radius`. Each belt has `shoeCount` equal pitches. Use at least four shoes per side and increase the count until the contact response converges.

`trackShoePoses(vehicle, side)` returns the unloaded local centre, tangent and outward normal of each shoe, indexed around the complete loop. Positive travel moves the lower run toward −Z. The labels remain attached to their shoes through reverse motion and complete turns. For rendering contact deformation, use the per-shoe compression from the last report. Only the portions of shoes over the lower straight run carry load. Partially wrapped shoes contribute in proportion to their remaining contact length.

- Supply `throttle` and `steering` in [−1, 1]. The left command is their sum and the right command their difference, each clipped to [−1, 1] and multiplied by `maxDriveTorque`. Positive steering turns toward +X. Zero throttle with nonzero steering produces counter-rotation.
- `brake`, `leftBrake` and `rightBrake` default to zero. Each takes a fraction in [0, 1]. The sum of common and side brake fractions is capped at one, then multiplied by `maxBrakeTorque`. Brakes can hold a stationary sprocket without reversing it. Drive and brake ratings are per side in N m.
- `inertia` is the equivalent belt and driveline inertia in kg m² at each sprocket. Initial belt speeds follow the chassis speed at each unloaded lower midpoint. The mutable `left` and `right` states hold `distance` in metres and `angularVelocity` in rad/s. Save these values and the controller's `time` alongside the world snapshot for replay.

## Shared drive and pivot turns

The [tracked carrier scenario](../../examples/track-differential.json) connects a speed-sensitive differential to both distributed belts. Remove `driveline` to keep the independent throttle and steering controls above. A `driveline.maxBias` of 1 gives the open differential used by Chrono's M113 simple driveline. Larger values send more torque to the slower sprocket. Supply a ratio of at least 1 whenever you configure a driveline.

```ts
import { readFileSync } from 'node:fs';
import { applyTrackedVehicle, loadScenario, snapshotScenario, step } from '@danielsimonjr/physjs';

const scene = loadScenario(readFileSync('examples/track-differential.json', 'utf8'));
const c = scene.controllers.get('tracks');
if (c?.type !== 'tracked') throw new Error('missing tracks');
const dt = 0.005;
for (let i = 0; i < 400; i++) {
  const report = applyTrackedVehicle(scene.world, c.vehicle, {
    throttle: 0.8, steering: i < 200 ? 0 : 0.75, gyration: i >= 300,
  }, dt, c.soil);
  step(scene.world, dt);
  if (i === 399) console.log(report.differential, report.powertrain);
}
const saved = snapshotScenario(scene);
```

Choose the torque source inside `driveline`.

- With `{ maxBias: 3 }` alone, the signed input is twice `maxDriveTorque` times `throttle`. This preserves the straight, equal-speed rating per side. Bias can send more than that rating to one track.
- Add `powertrain` for a [mapped automatic or CVT](POWERTRAIN.md). The signed gearbox output replaces the drive rating. Use throttle in [0, 1] and set `gear` to `'auto'` (default), a positive gear, 0 for neutral or −1 for reverse. Configure a massless transmission. The physical rotor and `clutchTorque` mode requires a different load model and is rejected here.

The powertrain samples the previous synchronization's mean entering sprocket speed, initially zero. It retains the mapped engine and gearbox delays. The differential uses the **current** entering sprocket speeds. The split occurs once before either track advances. Rigid traction, soil iterations and the side brakes all see the same drive torques. `snapshotScenario` and `restoreScenario` retain transmission state and sampled speed alongside the belts and any soil. For manual saves include `vehicle.powertrain.state` and `vehicle.powertrain.feedbackSpeed` when present. Earlier v1 checkpoints without a powertrain keep their original shape.

Use `trackDifferential({ torque, leftSpeed, rightSpeed, steering, gyration, maxBias })` to evaluate the split separately. The effective bias is 1 up to an absolute difference of 0.25 rad/s between signed speeds, rising linearly to `maxBias` at 0.5 rad/s. The side with smaller speed magnitude receives `bias / (1 + bias)` of the signed torque. The other receives the remainder. For exactly opposing equal speeds Chrono favors the right side.

Positive steering scales the right torque toward zero, negative steering scales the left. With `gyration: true`, the multiplier is `1 − 2 |steering|`, reaching zero at half steering and −1 at full steering. Without gyration it is `1 − |steering|`. A pivot requires input torque. Actual direction and turn radius depend on slip, bias, braking and speed. `differential.inputPower` and `outputPower` use entering speeds in rad/s and torques in N m. Their difference can have either sign. This analytical controller can supply or remove steering work and does not model a passive steering gearbox or a steering power source. Use the articulated track drive for shaft and chassis reaction dynamics.

### Chrono 10.0.0 control

The measured [native samples](../../functions/tests/fixtures/chrono-track-differential.csv) cover `M113_SimpleDriveline` with its stock bias 1 and a second instance overriding the maximum to 3. The stand couples each driveline to two independent 12 kg m² `ChShaft` rotors. PhysJS uses the reported sprocket speeds and torques, opposite to native axle rates and applied shaft loads. Negate native steering and reported driveshaft speed for PhysJS conventions.

Each variant used 597 prescribed cases and 500 dynamic steps of 5 ms. The dynamic runs started from rest under an HMMWV simple engine and simple CVT, with constant signed loads of −40 and −100 N m on the forward-positive left and right outputs. Commands covered both steering directions, counter-torque and coast. All 2,194 splits agreed exactly at supplied speeds. On the two independent integrations, peak errors were 1.91 × 10⁻¹¹ rad/s in rotor speed, 3.04 × 10⁻¹⁰ N m at the carrier and 8.56 × 10⁻⁸ N m at the sprockets. The stand measures driveline dynamics only. It omits shoes, ground forces and hull motion.

A separate PhysJS road run used the example for 500 steps at 5 ms, including braking, neutral and reverse selection. The peak forward speed was 2.491 m/s and the maximum per-side torque balance residual was 1.60 × 10⁻¹¹ N m. TypeScript and Wasm rigid stepping with the same JavaScript controller yielded identical reports and final checkpoint bytes through five restores. This road run checks replay and load transfer independently of the native stand.

## Suspension and traction

Each lower shoe patch casts a ray down the chassis −Y axis, ignoring the chassis and sensors. A spring and damper supply nonnegative normal load based on compression up to the rest length and speed relative to the support. `stiffness` (N/m) and `damping` (N s/m) apply to one whole side. For the example on level ground the unloaded bottom is 0.75 m below the origin. At a chassis height of 0.65 m, each track supplies 100000 × 0.10 = 10000 N and the two tracks balance the 2000 kg chassis under 10 m/s² gravity.

`longitudinal` and `lateral` are per-side resistance coefficients in N s/m. Longitudinal slip is belt speed minus forward speed relative to the ground. Lateral slip is the relative velocity across the track. Both speeds include the local translational and angular velocity of the supporting body and its tangential `surfaceVelocity`. The normal component of conveyor velocity has no suspension effect. A dynamic support receives the opposite force at the same point.

The controller caps resistance by translating mass over the time step and limits the resultant tangential force to friction coefficient × normal load. By default it uses the track's `friction`. Set `frictionRule` on the vehicle or `combine.friction` on the road collider to mix both coefficients using the [material rules](COLLIDERS.md). With two explicit rules, the higher-priority rule wins. For example, `frictionRule: 'multiply'` lets a coefficient of zero on one side of the road suppress drive and lateral traction only on that side. An airborne track spins under its drive and brake torques.

The implicit sprocket balance uses the end speed for traction. For each side it solves I Δω / Δt = drive torque + signed brake torque − radius × summed traction. The report gives the resulting speeds, torques, aggregate traction and normal load. Each contact includes a shoe index, length, world point, normal, force, compression, load, slip and lateral speed. Its `torque` is the resultant moment on the chassis about its centre of mass in N m. Sum these moments directly. For soil, shear is distributed over a footprint and its moment can differ from the moment of a single force at the pressure centroid.

## Soil coupling

Supply a `Soil` as the optional fifth argument of `applyTrackedVehicle`. The following example replaces the rigid ground in the first example. Use a fresh world with no floor at the soil surface.

```ts
import { createSoil } from '@danielsimonjr/physjs';

const soil = createSoil({
  origin: [-3, 0, -3], columns: 24, rows: 48, cellSize: 0.25,
  bekkerKc: 0, bekkerKphi: 100000, exponent: 1, elasticStiffness: 200000,
  cohesion: 0, frictionAngle: Math.atan(0.5), shearLength: 0.01,
});
const report = applyTrackedVehicle(world, vehicle, { throttle: 0.5, steering: 0 }, dt, soil);
step(world, dt);
```

A rigid ray hit at or above the unloaded soil surface takes precedence. Outside the grid the controller uses ordinary rigid rays. For soil-supported patches the controller estimates compression by balancing the suspension against pressure at the shoe centre. The soil solver then clips the footprint of the shoe's `width` and supported length to the grid. The soil shear law supplies traction independently of the rigid-surface friction settings. The belt solver previews the batch until the speeds and shear agree, then commits both sides to the terrain together. A soil contact has `support === undefined`. The call advances the grid by dt even when the belts leave the ground, allowing elastic rebound. Use a dedicated grid per controller. A second call to `applySoil` on the same grid would advance its time again.

Before advancing the terrain, the controller checks the belt solution and complete sequence of body loads, including forces and torques already queued for the next world step. Invalid commands, a failed belt solve or a non-finite load leave the controller, grid and world unchanged. Save the soil grid with the world and belt states for deterministic restart.

## Distributed belt limitations

This model resolves the motion of the belt and a distributed contact load. It omits individual shoe inertia, pin forces, derailment, impacts on the return run, and drivetrain reaction torque on the chassis. Rigid-ground sampling uses the centreline of each shoe. Soil sampling assumes a +Y vertical grid. The centre-based suspension estimate can differ from the integrated footprint response near steps or grid boundaries. Add ordinary chassis colliders for body impacts. Reduce the step and refine the shoe count and soil grid to check convergence.

## Articulated track

The [single-track example](../../examples/articulated-track.json) has 18 dynamic shoes, a toothed drive sprocket, a free idler and one road wheel on a moving chassis. All contacts and hinges are ordinary PhysJS world constraints. Calling `step` alone advances the motor, bearings, pins, tread and ground contacts together.

```ts
import { readFileSync } from 'node:fs';
import {
  addBody, addCollider, createArticulatedTrack, createWorld,
  getArticulatedTrackState, getPosition, setJointMotor, step,
} from '@danielsimonjr/physjs';

const input = JSON.parse(readFileSync('examples/articulated-track.json', 'utf8'));
const world = createWorld(input.world);
const chassis = addBody(world, input.chassis);
const floor = addBody(world, { type: 'static', position: [0, -1, 0] });
addCollider(world, floor, {
  shape: { type: 'box', halfExtents: [5, 1, 5] }, density: 1, friction: 0.8,
});
const track = createArticulatedTrack(world, chassis, input.track);
setJointMotor(world, track.sprocket.axle, input.speed, input.maxTorque);
let maxGap = 0;
for (let i = 0; i < 60; i++) {
  step(world, input.dt);
  maxGap = Math.max(maxGap, getArticulatedTrackState(world, track).maxPinGap);
}
const result = getArticulatedTrackState(world, track);
console.log(getPosition(world, chassis), result.angularVelocity, result.speed, maxGap);
```

### Geometry and drive

One call builds one complete track. The dimensions below describe the default single-pin layout. Set `center` to the midpoint of its axles in the chassis frame. For a two-track vehicle call the builder twice with opposite X offsets on the same chassis. Use independent speeds or torque caps for skid steering. Leave lateral room for both tracks and for any colliders you add to the chassis. The builder checks the track's internal spacing. Check clearances to neighbouring bodies yourself.

- A positive motor speed rotates about chassis +X, moving the lower run toward −Z. A dynamic chassis receives the opposing torque. A static chassis works for a bench test. Brake with `setJointMotor(world, track.sprocket.axle, 0, maxBrakeTorque)` or release the motor with `setJointMotor(world, track.sprocket.axle)`. Speeds use rad/s and torque limits use N m.
- Choose pitch `p` in metres, even `teeth` count `n ≥ 8`, and positive integer `straightShoes` count `m`. Axles sit at ±`mp/2` along Z. Each end wrap has `n/2` chords of length `p` on the pitch circle of radius `R = p/(2 sin(π/n))`. The last of the `2m + n` hinges closes the loop without stretching a link. New bodies inherit chassis angular velocity and the linear velocity at each centre.
- Each shoe has mass `shoeMass` and the inertia of a uniform box of dimensions `width × thickness × 0.96p` along local X, Y and Z. Pins sit at ±`p/2` on Z. Shoe 0 starts at the front of the lower run. The inward spherical lug is a collision feature included in the shoe's prescribed total mass. Each wheel's `wheelMass` is assigned equally to its two cylindrical rims. The sprocket teeth are collision features with no extra mass.
- The split rims support the inner tread faces. The end rim radius is `R cos(π/n) − thickness/2`. Rigid `roadWheels` have radius `R − thickness/2` and equal axle spacing. Adjacent rims must clear one another. The central channel leaves room for a lug of radius `0.22p` at an inward offset `0.28p`. The tooth centres run `0.17p` inside the wrapped lug orbit, halfway between successive lugs. Tooth radius leaves `0.01p` initial clearance. The builder rejects tread thickness that blocks the teeth and widths smaller than four times the larger feature radius.
- The rear sprocket and lugs have zero friction. Drive is transmitted by tooth contact with a lug. The idler and road wheels use `rollerFriction` (default 0.45). The tread uses `friction`. Ordinary collider material combination rules apply to all contacts.

### Measurements and checks

`getArticulatedTrackState(world, track)` reports sprocket speed relative to the chassis, motor torque along the axle and mean belt speed. Speed averages the shoe COM velocities relative to the chassis projected onto each shoe's actual −Z tangent. It can differ from the commanded speed times the pitch radius, especially during acceleration and tooth engagement.

In the default layout, pin `i` connects shoe `i` to its successor. Read its centre separation in metres, last world force in N and last world couple in N m from `result.pins[i]`. Forces act on the successor. Optional `pinBreakForce` removes the hinge after a step above that load. Its state then reports `connected: false`, the gap and zero reaction. `maxPinGap` includes connected pins only. Use `getJointReaction(world, track.idler.axle)` for bearing loads or the world's `postSolve` hook for tread impulses. A world snapshot includes the entire physical assembly and motor commands. Retain the returned handle lists for replay.

The assembly has a total mass of 47 kg including the chassis. Over 60 steps at 240 Hz with 25 solver sweeps it travelled 0.08479 m along +Z. Final sprocket speed was 1.99983 rad/s and measured belt speed was 0.51866 m/s. The largest pin gap was 1.08 mm. Tests sum the individual momenta of the chassis, wheels and shoes against gravity and the measured floor contact impulses. A separate frictionless bench check compares integrated belt travel with `np/(2π)` metres per radian of sprocket rotation.

The free axle check uses the same end rims, 0.6 m axle spacing, no road wheel, zero gravity and a 1 ms step. A −6 N m drive torque acts before tooth engagement. With axial inertia `I = wheelMass × rimRadius² / 2`, the predicted absolute spin is −0.08158700264 rad/s. PhysJS and an independent Chrono 10.0.0 run agree within 10⁻¹⁰ rad/s. The Chrono reference isolated the wheels and 20 kg chassis using `ChSystemNSC`, a rear `ChLinkMotorRotationTorque`, a front `ChLinkLockRevolute` and PSOR with 300 iterations and tolerance 10⁻¹². It omitted the shoe chain. Its chassis pitch rate was 0.001083 rad/s compared with 0.000989 rad/s with the belt in PhysJS. This comparison covers the unloaded drive inertia only.

### Double-pin shoes

The [double-pin example](../../examples/articulated-track-double-pin.json) adds a rotating connector between each pair of shoes. One rigid body represents the two lateral sides of each connector. Each pitch now contains two independently moving bodies and two breakable hinges. The default single-pin track keeps its original body count and pin ordering.

```ts
import { readFileSync } from 'node:fs';
import {
  addBody, createArticulatedTrack, createWorld, getArticulatedTrackState, setJointMotor, step,
} from '@danielsimonjr/physjs';

const cfg = JSON.parse(readFileSync('examples/articulated-track-double-pin.json', 'utf8'));
const world = createWorld(cfg.world);
const belt = createArticulatedTrack(world, addBody(world, cfg.chassis), cfg.track);
setJointMotor(world, belt.sprocket.axle, cfg.speed, cfg.maxTorque);
for (let i = 0; i < cfg.steps; i++) step(world, cfg.dt);
const s = getArticulatedTrackState(world, belt);
console.log(belt.doublePin?.connectors[0], s.pins[0].tension, s.pins[1].force, s.maxPinGap);
```

- `pitch` remains the distance between successive shoe centres on a straight run. Let `b = doublePin.length` and `a = pitch − b`. Hinges sit at ±`a/2` on the shoe and ±`b/2` on its connector along their respective local Z axes. The two chords wrap on a common pitch circle. For `n` teeth, solve `asin(a/(2R)) + asin(b/(2R)) = π/n`. The end rim radius is `sqrt(R² − a²/4) − thickness/2`. On the example these radii are 195.622 and 159.334 mm.
- Supply `doublePin.mass` and `doublePin.inertia` for **one complete connector**, in kg and principal kg m² in local X, Y, Z order. `shoeMass` is separate. The tread box length is `0.96a`. Set `doublePin.shoeInertia` for measured shoe moments, or omit it for the inertia of that box.
- `doublePin.spacing` is the centre distance between the two outboard rows. Each end of each hinge has a spherical contact surface of `doublePin.radius`. Its diameter must be less than either link span and no greater than the tread thickness. Spacing must exceed tread width plus pin diameter. In a dual-track drive the gauge must exceed spacing plus pin diameter. Allow room for chassis and suspension parts too.
- Two rows of frictionless cylindrical teeth push on the pin ends. Tooth centres lie `0.1 × pitch` radially inside the wrapped shoe centres. The initial wrapped clearance to each adjacent pin is `0.01 × pitch`. The centre lug guides the belt laterally. This is a simplified tooth profile. The deformable soil helper continues to load shoe colliders only. Rigid terrain can also collide with exposed connectors.
- Connector `i` follows shoe `i`. Pin `2i` connects them. Pin `2i+1` leads from the connector to the next shoe. `tension` in N measures pull on the preceding link along its current −Z direction. Compression is negative. The world-space `force` and `torque` still act on the following body. Either pin can fail under `pinBreakForce`. Keep the connector handles together with the shoes and pins when restoring the world.

#### Measured double-pin dynamics

The [20 native samples](../../functions/tests/fixtures/chrono-track-double-pin.csv) use three Chrono Vehicle 10.0.0 `M113_TrackShoeDoublePin` parts in `ONE_CONNECTOR` mode. The first shoe is clamped. The following two connectors and two shoes move freely on four revolute joints in zero gravity. The 98.4 mm shoe and 54 mm connector spans give a 152.4 mm pitch. The example uses the measured assembled masses of 18.02 and 4 kg and pitch moments of 0.04 and 0.27733961 kg m². The 278.1 mm spacing and 20 mm pin radius follow the native model. The 225 mm tread width is a PhysJS contact choice.

Apply 400 N along the initial chain and successively +1250, −1750, +500 and −250 N upward for 10 ms each at the last shoe centre. Chrono uses SMC with contacts disabled, sparse LU and implicit Euler with at most 16 iterations. PhysJS uses 144 sweeps. The table shows maximum absolute differences at the initial state, step one and every 5 ms through 40 ms. The [short tests](../../functions/tests/track-double-pin.test.ts) check a subset including the first load reversal.

| Component | 1 kHz, TypeScript | 4 kHz, Wasm |
| --- | ---: | ---: |
| Body centre position | 11.05 µm | 2.72 µm |
| Body velocity | 0.434 mm/s | 0.109 mm/s |
| Angular speed | 0.00770 rad/s | 0.00191 rad/s |
| Hinge reaction | 1.64 N | 0.283 N |
| Longitudinal tension | 1.64 N | 0.128 N |

An independent straight-chain inertia calculation gives a first tip angular acceleration of −421.234 rad/s² about native +Y. The PhysJS first step matches the entering-geometry prediction to 10⁻¹² rad/s. Chrono updates geometry within the implicit step. Its peak first-step angular speed difference from this prediction drops from 9.27 × 10⁻⁵ to 1.45 × 10⁻⁶ rad/s on refinement.

The reference isolates the linked bodies and excludes sprocket, idler and ground contact. Separately, the full PhysJS example used 14 shoes and 14 connectors on a fixed chassis. Through 24 steps of 2.5 ms with 24 solver sweeps, the drive rotated 0.11266 rad, the measured belt travel was 19.43 mm and ideal pitch travel was 21.86 mm. This short transient includes clearance take-up and acceleration. Peak pin gap was 0.508 mm and peak tensile load was 4.274 kN. A checkpoint before step seven gave identical bytes after TypeScript and Wasm advancement.

### Independent connectors and pin bending

Run the preceding loop with [the paired example](../../examples/articulated-track-paired.json) for the two-connector layout. Set `doublePin.connectorCount` to 2. Each outboard bar has its own mass, inertia, two hinge joints and two rounded contact ends. Supply `doublePin.mass` and `doublePin.inertia` **per bar**. This example uses 2 kg and [0.1, 0.1, 0.1] kg m². The default count of 1 keeps the spanning connector, including its original ordering and inertia convention.

For shoe `i`, the left and right bars are `belt.doublePin.connectors[2*i]` and `[2*i+1]`, at local X offsets −spacing/2 and +spacing/2. Starting at `belt.pins[4*i]`, the four hinges connect shoe to left bar, left bar to next shoe, shoe to right bar and right bar to next shoe. Each can disconnect independently. All bars inherit chassis motion at their own centres.

`getArticulatedTrackState` also returns `pinPairs` in this layout. Stations `2*i` and `2*i+1` are the incoming and outgoing ends of the pair of bars following shoe `i`. Each reports the midpoint of the two following-link anchors, the number of surviving pins, summed tension, net force and net moment about the midpoint. The moment includes the lever arms of unequal forces. A detached side contributes zero. The two hinge paths impose redundant constraints, so the side reactions depend on solver order and convergence. Use paired reactions for load transfer. Check per-pin convergence before interpreting a break threshold.

#### Bending model

Set `pinBending` on the track for any pin layout. Omit it for free hinges. Specify positive `stiffness` in N m/rad and optional nonnegative `damping` in N m s/rad **per physical hinge**. Set `restAngle` in radians strictly inside (−π, π), measured about the preceding link's +X from straight to the following link. A straight rest angle is the default. Pins on the wrap start preloaded. Each side of a paired station supplies a torque, so halve both coefficients per side if replacing one equivalent spring.

```ts
const options = {
  ...cfg.track,
  pinBending: { stiffness: 1200, damping: 12, integration: 'sampled' as const },
};
```

- The default `integration: 'implicit'` solves a backward Euler spring with the contact and constraint impulses. This is preferable for stiff pins.
- `integration: 'sampled'` holds `−k q − c v` from the beginning of each solve, before external loading, where `q` is the unwrapped angle minus rest angle and `v` the relative angular rate. The solver fixes the impulse at that torque times the step size. Iteration count cannot multiply the applied torque. The modes are mutually exclusive and need no separate update call.
- `pins[i].bending` reports the mode, deflection, speed, last mean torque on the following link, current spring energy `k q²/2` in J and damping power `c v²` in W. The pin's total couple already includes the bending torque. The bending report disappears if that pin breaks. Keep the returned track handles with the world checkpoint. The solver retains the mode, unwrapped angle and reactions. Replacing the pin's joint motor overrides the bending drive.

For a sampled linear spring and a single effective inertia `I`, the semi-implicit velocity and position update requires `k h² + 2 c h < 4 I` for a step of length `h`. For multiple coupled pins with equal rates, use the reciprocal of the largest eigenvalue of `M⁻¹ Dᵀ D` for `I`, where `M` is the constrained inertia matrix and `D` maps generalized rates to all pin rates. The linearized straight stand below gives 2.655 ms as the upper bound. A closed belt, changes of geometry and tooth or floor contacts change the modes. Leave margin and check by reducing the step.

#### Chrono two-connector comparison

The [paired fixture](../../functions/tests/fixtures/chrono-track-paired.csv) captures a subset of the native `M113_TrackShoeDoublePin` stand in `TWO_CONNECTORS` mode. Three shoes and four active bars give eight five-constraint revolutes. The first shoe is fixed. In the bending case all eight native rotational springs use `TrackBendingFunctor(1200, 12)`. Gravity and contact are disabled. Native +X, +Y and +Z map to PhysJS −Z, −X and +Y. Apply 400 N along the run and successively +1250, −1750, +500 and −250 N upward for 5 ms each on the final shoe, 70 mm left of its centre. Add 200 N along the run and 600 N upward at the second left connector's centre. The initial resultant about the first station includes 170.93 N m about PhysJS +Z and 55.81 N m about +Y.

Chrono 10.0.0 uses NSC and PSOR with relaxation 1, tolerance 10⁻¹¹ and up to 1500 iterations. PhysJS uses 240 sweeps. The table shows maximum component differences over the six moving bodies and all hinge stations at initialization, after step one and every 5 ms through 20 ms. Moment compares the two axes perpendicular to the pin. The bending column compares the force law at the reported end angle and rate with Chrono's updated spring reading. Sampled torque actually applied over the step comes from the entering state.

| Pin model | Rate | Position (µm) | Spin (rad/s) | Side force (N) | Pair force (N) | Pair moment (N m) | Bending (N m) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Free | 1 kHz | 1.899 | 0.000160 | 2.730 | 3.842 | 0.340 | — |
| Free | 4 kHz | 0.137 | 0.000040 | 0.914 | 0.967 | 0.085 | — |
| Implicit | 1 kHz | 51.66 | 0.135 | 69.93 | 138.87 | 0.224 | 2.757 |
| Implicit | 4 kHz | 12.95 | 0.01985 | 22.76 | 45.19 | 0.056 | 0.521 |
| Sampled | 1 kHz | 0.087 | 0.000160 | 0.727 | 0.922 | 0.224 | 0.00218 |
| Sampled | 4 kHz | 0.0093 | 0.000040 | 0.296 | 0.266 | 0.056 | 0.000507 |

The [short tests](../../functions/tests/track-paired.test.ts) check the first-step convergence of implicit bending through 16 kHz, side and paired reactions, per-pin release and replay with pending loads. A separate PhysJS test of the 14-shoe example with implicit bending, locked chassis, 24 sweeps and 16 steps of 1 ms measured 2.038 mm of belt travel during startup and 0.314 mm peak pin gap. Sprocket contacts with the pins transferred 110.98 N s in summed impulse magnitudes. A checkpoint before step seven reproduced the same bytes under TypeScript and Wasm. This closed-belt check excludes a floor. The native control excludes the drive, tooth profile, ground interaction and compliance in the other five pin directions.

### Compliant pin bushings

Use the [M113 bushing example](../../examples/articulated-track-bushing.json) with the double-pin loop above. Optional `pinBushing` applies to every physical hinge in a single-pin, spanning or paired track. It replaces the three locked translations and the two locked tilt axes with springs and dampers. Pitch about local +X stays free unless `pinBending` is also supplied. Omitting the bushing keeps the original rigid bearings.

| Per-pin field | SI units | Meaning |
| --- | --- | --- |
| `stiffness` | N/m | Positive isotropic stiffness at the pin |
| `damping` | N s/m | Nonnegative translation damping, default 0 |
| `tiltStiffness` | N m/rad | Positive stiffness opposing misalignment of the two pin axes |
| `tiltDamping` | N m s/rad | Nonnegative damping of angular velocity perpendicular to the preceding axis, default 0 |

The solver applies opposing forces at the following link's anchor. This preserves angular momentum across a deflected pin. It uses the relative velocity at that common point, so a common rigid rotation contributes no damping. The tilt error is the shortest rotation aligning the preceding axis with the following one. The model assumes small lateral and tilt deflections and permits large pitch. It omits coupled stiffness matrices, clearance and plasticity.

For scalar deformation `x`, relative rate `v`, spring rate `k`, damping `c` and time step `h`, the default `pinBushing.integration: 'implicit'` solves `F = −k (x + h v₁) − c v₁` in the entering geometry. To compare with Chrono's `EULER_IMPLICIT_LINEARIZED`, set `integration: 'linearized'`. This retains the initial damping load `−c v₀` in addition to the end-rate term. A constant relative rate then contributes twice the nominal damping to the solver impulse. Choose the mode to match the intended integrator. Both modes include the constraint reactions in the same solve as the other pin, tooth contacts and any separate bending torque.

Read `pins[i].bushing` for displacement, velocity, tilt, transverse angular speed, elastic energy and instantaneous dissipation. Its `force` and `torque` are the current spring and damper loads on the following link, evaluated from the current pose and rates. They exclude the extra entering damping term and any bending torque. The enclosing pin's `force` and `torque` remain the last mean loads actually applied, including both effects. Use the latter for impulse balance. The break threshold acts on this applied force. Broken pins release all bushing loads. A compliant pin's gap includes real deflection and varies with its loading.

#### Measured bushing reactions

The [test fixture](../../functions/tests/fixtures/chrono-track-bushing.csv) samples the same three-shoe stand as the two-connector test. The stock Chrono Vehicle 10.0.0 `M113_TrackAssemblyDoublePin` bushing coefficients are 35 MN/m and 100 N s/m for translation, 300 N m/rad and 100 N m s/rad for tilt, and zero about the pitch axis. Both stands disable contact, gravity and bending. The native system uses SMC with sparse LU, either fully implicit Euler with up to 16 iterations or linearized Euler. PhysJS uses 32 solver sweeps.

- Apply +1250, −1750, +500 and −250 N for consecutive 2 ms intervals, with the load point 70 mm left of the terminal shoe centre. In the lateral case the load acts toward the left.
- In the asymmetric case the same sequence acts upward. Add 400 N along the run and 350 N left at the same point. Apply 200 N along the run, 600 N up and 250 N right at the second left connector's centre. At 1 ms in the 4 kHz implicit case, the two incoming pins of that connector pair carried lateral loads of −8.32 and +125.61 N on the preceding shoe, positive left.

The 80 samples cover rest, the first step and every millisecond through 8 ms. The table shows peak absolute differences in individual body and bushing components. The split is the signed left-minus-right difference in lateral force at each paired station. The comparison uses current bushing loads, matching Chrono's updated material readings.

| Input | Integration | Rate | Position (µm) | Pin force (N) | Lateral split (N) | Tilt couple (N m) |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| Lateral | Implicit | 4 kHz | 0.00132 | 0.0254 | 0.0508 | 0.000747 |
| Lateral | Implicit | 16 kHz | 0.000485 | 0.00979 | 0.0196 | 0.000352 |
| Lateral | Linearized | 4 kHz | 0.00158 | 0.0252 | 0.0338 | 0.000497 |
| Lateral | Linearized | 16 kHz | 0.000457 | 0.00770 | 0.0129 | 0.000221 |
| Asymmetric | Implicit | 4 kHz | 0.328 | 0.986 | 0.0498 | 0.0130 |
| Asymmetric | Implicit | 16 kHz | 0.0831 | 0.658 | 0.00853 | 0.0149 |
| Asymmetric | Linearized | 4 kHz | 0.320 | 0.601 | 0.0350 | 0.00814 |
| Asymmetric | Linearized | 16 kHz | 0.0807 | 0.570 | 0.00745 | 0.00968 |

Smaller steps improved the measured force split and body positions. The mixed-load tilt-couple difference persisted. Chrono uses the relative frame rotation in its small-rotation bushing, while PhysJS separates pin tilt from pitch. The comparison isolates the bearing dynamics. The [public tests](../../functions/tests/track-bushing.test.ts) also check an isolated pin against analytical translation and tilt, momentum balance with displaced anchors, breakage and TypeScript/Wasm replay with simultaneous sampled bending.

### Segmented rubber bands

The [band example](../../examples/articulated-track-band.json) uses a rigid tread body and a flexible web between successive treads. Choose `band` in place of `doublePin` on an articulated track or on the shared track design passed to `createTrackDrive`. The web bends, stretches and shears as the sprocket engages. Each segment has a separate body, box collider, momentum and support reaction. A fixed chassis makes a convenient stand.

```ts
import { readFileSync } from 'node:fs';
import {
  addBody, createArticulatedTrack, createWorld, getArticulatedTrackState,
  getPosition, setJointMotor, step,
} from '@danielsimonjr/physjs';

const cfg = JSON.parse(readFileSync('examples/articulated-track-band.json', 'utf8'));
const world = createWorld(cfg.world);
const belt = createArticulatedTrack(world, addBody(world, cfg.chassis), cfg.track);
setJointMotor(world, belt.sprocket.axle, cfg.speed, cfg.maxTorque);
for (let i = 0; i < cfg.steps; i++) step(world, cfg.dt);
const measured = getArticulatedTrackState(world, belt);
console.log(getPosition(world, belt.band!.segments[0]!), measured.pins[0]!.tension);
```

- Let `pitch` be the straight length per shoe and `band.length` its web portion. The tread backing spans the remainder `a`. Divide the web into `band.segments` equal links of length `b`, with `m` links per pitch. The pitch circle satisfies `asin(a/(2R)) + m asin(b/(2R)) = π/teeth`. The rim touches the longer chord's inner face. The rounded teeth are phased halfway between wrapped lugs. For the example, the pitch and rim radii are 115.261 and 102.155 mm.
- The web and tread backing share `width` and `thickness`. Their box contact lengths are 96% of the respective spans. An additional full-width pad on the outside of the tread is `band.padLength` long and `band.padThickness` thick. The tread span must exceed 44% of the pitch for lug clearance. The pad must be shorter than the pitch and may extend at most one web link beyond each end.
- `shoeMass` and `band.shoeInertia` include the pad and lug. `band.mass` is shared equally among all segments of one web. Supply `band.segmentInertia` for **one segment**. Principal moments are local XYZ values in kg m². More links change the system's stiffness and inertia. Choose rates and moments for the intended segmentation.
- Supply both `pinBushing` and `pinBending` with implicit pitch. Every connection has three elastic translation axes, two tilt axes and one pitch axis. In a band, `pinBushing.integration` controls the damping convention on all six axes, including pitch. The torsion spring needs no separate drive command. Its default zero-load shape is flat. The wrap therefore stores energy even at rest.
- Segment `m*i+j` follows shoe `i` at web index `j`. Pin `(m+1)*i` starts its web, and pin `(m+1)*i+m` joins the next shoe. The last web closes the belt. Pin failure leaves both parts in the world. Keep the returned handles with a world snapshot. Read the web loads from `pins` and use `applyArticulatedTrackSoil` for combined terrain support. Its optional `web` array follows `band.segments`. The totals include exposed web and pad contacts.

#### Stiff web dynamics

The solver factors the six rows per bearing together. Neighboring bearings share one body. The last bearing in a loop also couples to the first. Keeping those six closing rows with their full coupling gives linear storage and work in the number of links. The factors are rebuilt from current effective masses, axis locks and anchors after island partitioning. A missing pin can split the run. Singular factors and violated finite motor bounds use scalar row projection. A locked direction with no inverse mass can also leave a pin outside the block.

The first sweep solves the implicit rows at the entering geometry. Further sweeps correct the velocity of the rotating anchors, which matters for very large viscous drag. The implicit correction uses the finite rotation from the solved angular velocities. The linearized correction differentiates the damping load at the incoming rates. Both retain the original moment arms for impulse balance. The correction assumes the semi-implicit Euler orientation update. It is skipped above 0.25 rad of predicted rotation on either body. Use small steps and check convergence under load. Contacts and bearings still exchange impulses across sweeps.

#### M113 web measurements

The [test records](../../functions/tests/fixtures/chrono-track-band.csv) come from a three-tread Chrono Vehicle 10.0.0 `M113_TrackShoeBandBushing` stand. The first tread is fixed. Two complete webs and two tread bodies move in zero gravity without contact. The stock 34.84 mm web has a single 0.33 kg segment. A second control overrides only `GetNumWebSegments` to return two. Native segment mass halves while the measured native moments of each segment remain unchanged at [0.003, 0.001, 0.003] kg m² in Chrono XYZ. Native X, Y and Z map to PhysJS −Z, −X and +Y. The 1.8 kg tread spans 55.016 mm. Each bearing uses 70 MN/m and 3.5 MN s/m in translation, 100,000 N m/rad and 5,000 N m s/rad in tilt, and 500 N m/rad and 25 N m s/rad in pitch.

The load `P` goes through +1250, −1750, +500 and −250 N for 2 ms each. A straight pull applies `P` along the belt at the terminal tread centre. A second trial applies [400, 350, P] N in native axes 70 mm to the left of that centre, plus [200, −250, 600] N at the first segment of the second web. Native SMC and sparse LU use implicit Euler with up to 16 iterations or linearized Euler. PhysJS uses four sweeps. The 160 measurements cover initialization, step one and every millisecond to 8 ms. The force and moment comparison uses the current material reaction on the preceding body, including the pitch spring and damper. The last mean solver loads also contain the entering viscous term in linearized mode.

An independent tridiagonal axial model agreed with native speed within 6.24 × 10⁻¹⁴ m/s and axial force within 2.27 × 10⁻⁷ N. Across the axial trials the largest PhysJS velocity difference was 6.18 × 10⁻⁹ m/s. The table gives peak absolute component differences over **both segment counts** with the asymmetric loads.

| Timing | Sampling | Body position (µm) | Speed (mm/s) | Spin (rad/s) | Material force (N) | Material moment (N m) |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| Implicit | 4 kHz, TS | 3.194 | 0.568 | 0.00462 | 0.910 | 0.174 |
| Implicit | 16 kHz, Wasm | 0.784 | 0.145 | 0.00117 | 0.236 | 0.035 |
| Linearized | 4 kHz, TS | 0.863 | 0.239 | 0.00201 | 55.34 | 0.304 |
| Linearized | 16 kHz, Wasm | 0.189 | 0.049 | 0.000421 | 15.34 | 0.101 |

For a single segment at 4 kHz, stopping after the first implicit sweep left up to 2943.3 N of material force error from evaluating the viscous term on the moved anchors. Four sweeps reduced this to 0.837 N. Linearized damping retains a larger force discrepancy, especially after load changes. The model separates tilt and torsion, uses entering lever arms and omits finite-element strains, distributed carcass failure and the native circular tooth flanks.

The independent Chrono stand isolates two web spans. In a separate PhysJS drive check, the 14-shoe example at 4 kHz with eight sweeps reached 1.882 mm of belt travel in 24 ticks and 0.0773 mm peak bearing displacement. The summed sprocket contact impulse magnitudes were 79.98 N s. A checkpoint before tick 12 reproduced identical bytes under TS and Wasm. The [public tests](../../functions/tests/track-band.test.ts) also check load reversal, momentum, worker partitioning and terrain support.

### Differential drive and individual brakes

Build a [pair of driven belts](../../examples/articulated-track-drive.json) with one input shaft, a differential lock and two steering brakes. All three clutches, the wheels, the pins and their contact reactions share the world solver. The driver commands a torque and three fractions of the available clutch capacities. The wheel speeds then follow from inertia, ground load and tooth engagement.

```ts
import { readFileSync } from 'node:fs';
import {
  addBody, addCollider, applyTrackDrive, createTrackDrive, createWorld,
  getPosition, getTrackDriveState, setAxisLocks, step,
} from '@danielsimonjr/physjs';

const cfg = JSON.parse(readFileSync('examples/articulated-track-drive.json', 'utf8'));
const world = createWorld(cfg.world);
const chassis = addBody(world, cfg.chassis);
// For the reference experiment, allow translation and yaw. Omit for free pitch and roll.
setAxisLocks(world, chassis, { rotation: [true, false, true] });
const { position, halfExtents, friction } = cfg.ground;
const ground = addBody(world, { type: 'static', position });
addCollider(world, ground, { shape: { type: 'box', halfExtents }, density: 1, friction });
const drive = createTrackDrive(world, chassis, cfg.drive);
for (const { command, steps } of cfg.controls) {
  for (let i = 0; i < steps; i++) {
    applyTrackDrive(world, drive, command);
    step(world, cfg.dt);
  }
  const state = getTrackDriveState(world, drive);
  console.log(getPosition(world, chassis), state.left, state.right, state.slipPower);
}
```

The two assemblies use the same `track` geometry. Measure `track.center` at the midpoint of their four end axles. The left belt lies at −`gauge`/2 and the right at +`gauge`/2 relative to that point along local X. Give the gauge in metres, strictly greater than the tread width. The collision-free `carrier` body adds its own mass and three principal moments of inertia at this midpoint. Its hinge and the two sprocket bearings turn about chassis +X. All start at zero relative speed even on a moving chassis. The carrier hinge is exposed as `drive.input` for an external shaft or motor. To build a custom transmission on a single `createArticulatedTrack` sprocket, set `continuousDrive: true` to retain its unwrapped angle. The pair enables this automatically.

- With the default direct input, positive `torque` in N m drives both lower runs toward −Z and reacts on the chassis about −X. Each call accumulates load for the next step. Call once per integration step. The control leaves the chassis free to react in pitch unless explicitly constrained.
- With the lock released, each axle receives half of the torque transmitted by the differential. The carrier accelerates under the difference between applied and transmitted torque. Shaft angles follow `2θᶜ = θᴸ + θᴿ`. Each speed is measured relative to the chassis. A stalled side can still carry torque.
- `lock` transfers up to `lock × lockTorque` N m from the faster axle to the slower one. Full modulation still permits slip under overload. `leftBrake` and `rightBrake` resist their respective shafts relative to the chassis, each up to the commanded fraction of `brakeTorque`. They can hold an axle at rest. All three controls take values in [0,1], stay active between commands, and release when omitted from a new command.
- `lockThermal` and `brakeThermal` use the [clutch heat and wear settings](TRANSMISSIONS.md). The two brakes have separate temperature and wear histories even with identical parameters. For a configuration ID of `crawler`, the differential uses that ID and the three packs use `crawler.lock`, `crawler.leftBrake` and `crawler.rightBrake` respectively. The returned handles include these IDs.

Read `getTrackDriveState` after the step. The differential exposes carrier, left and right shaft angles, speeds, impulses and torques in that order. Its carrier reaction opposes the transmitted input. `left.torque` and `right.torque` add each differential output, lock reaction and brake torque. Multiplying each by its relative axle speed gives signed shaft power. `slipPower` sums nonnegative resisting power in the three packs at the measured final slip speeds. Integrated heat is available separately on each thermal pack. The single-belt `getArticulatedTrackState(...).driveTorque` still reports only the optional bearing motor. Contact, inertia and external motor reactions are separate from transmission torque.

Keep the returned handles across a world snapshot and restore. The world records pending loads, unwrapped angles, clutch capacities, reactions and any heat histories. Construction rolls back the pair on failure. Invalid commands, missing couplings and disabled driven shafts reject the whole input before loading any body. A disabled chassis alone does not freeze all connected parts. For deformable terrain, omit the floor and call `applyArticulatedTrackSoil(world, soil, [drive.left, drive.right], cfg.dt)` before each step. Save the terrain state as well.

#### Measured response

The [Chrono 10.0.0 trajectories](../../functions/tests/fixtures/chrono-track-drive.csv) use `ChShaftsPlanetary` with ratios [−2, 1, 1] and three `ChShaftsClutch` packs. The input inertia is 0.08 kg m² and the two sprockets each have axial inertia `3 × rimRadius² / 2`. The lock is rated at 12 N m and the brakes at 28 N m. At 240 Hz the six 20-step segments apply +36, +36, +36, 0, −16 and 0 N m. Apply 70% right brake in segments two and three, 25% lock in segment three, full lock in segment four and both brakes at full capacity in the final segment. The straight control instead uses full lock throughout, releasing both brakes until the final segment. Each record samples step 1 and every fifth step through 0.5 s.

Mode 0 isolates the three shafts on a fixed base. With open packs and equal side inertias, initial acceleration is `36 / (0.08 + 3 × rimRadius²)` rad/s². Through slip and the final right brake hold, the maximum absolute differences across 25 samples are below 4 × 10⁻¹⁴ rad, 2.4 × 10⁻¹³ rad/s and 6.5 × 10⁻¹² N m. The right side stops while the left still turns at 2.67262 rad/s.

The loaded comparisons use two closed 14-shoe loops with 0.2 m pitch, 0.36 m width, eight teeth and 1.2 m gauge. The 61 kg guided vehicle rolls on a rigid box with tread and ground friction 0.8. Chrono uses revolute pins, split cylindrical rims and spherical teeth and lugs. A `ChShaftBodyRotation` couples each driven sprocket to its shaft. Each carries half the axial inertia. The carrier's mass and transverse inertia are included in the guided chassis. Chrono uses Bullet collision detection and NSC with 80 PSOR iterations. PhysJS uses 80 sweeps. The chassis cannot pitch or roll in this comparison, so axial speeds relative to the chassis coincide with absolute axial speeds.

| Control | PhysJS final travel | Chrono final travel | Peak travel difference | Peak yaw difference | Peak PhysJS pin gap |
| --- | ---: | ---: | ---: | ---: | ---: |
| 1, full lock, TypeScript | 147.620 mm | 147.434 mm | 0.446 mm | 0.909 mrad | 0.516 mm |
| 2, individual braking, Wasm | 125.303 mm | 125.870 mm | 1.467 mm | 1.370 mrad | 0.451 mm |

The maximum absolute speed discrepancy at either sprocket was 0.887 rad/s with full lock and 1.192 rad/s with individual braking. The corresponding differential torque discrepancies at each sprocket reached 9.343 and 9.075 N m. The lock reactions reached opposite 12 N m limits at one sampled instant in the full-lock case. The actual differential phase residual stayed below 0.071 mrad in PhysJS across both runs. The small net yaw on this high-grip floor does not validate steering radius. Peak differences compare all recorded samples. Pin gap and phase use every step.

The [short regressions](../../functions/tests/track-drive.test.ts) exercise the shaft schedule, reaction balance, checkpoints and initial ground contact. These are measured controls for the specified geometries. The solvers use different contact manifolds, margins, stabilization and friction projection. Chrono filters all shoe pairs in this comparison. PhysJS filters adjacent shoes and permits contact between separated links. Peak tooth loads and instantaneous slip are sensitive to contact order and resolution. A brake-steered differential cannot prescribe independent belt speeds or actively counter-rotate from rest with zero carrier torque. The model omits a dedicated steering motor, bearing drag and a hydraulic pressure circuit.

### Right-angle reduction and brake steering

Use the [conical drive example](../../examples/articulated-track-conical.json) in the loop above. Omit `setAxisLocks` to allow the housing to pitch and roll. This file is a builder configuration, like the other articulated track examples. The named `tracked` scenario controller represents the separate distributed-belt model.

```ts
const drive = createTrackDrive(world, chassis, cfg.drive);
applyTrackDrive(world, drive, { torque: 1500, brake: 0.03, steering: -0.08 });
step(world, cfg.dt);
const s = getTrackDriveState(world, drive);
console.log(s.conical, s.leftBrake.modulation, s.rightBrake.modulation);
```

- Set `drive.conical` in the configuration to `{ ratio: 0.5, mass: 9, inertia: [0.28, 0.28, 0.5] }` for the example's longitudinal pinion. This adds a collision-free rigid rotor at the carrier centre, with mass in kg and principal inertias in kg m². Its input hinge is `drive.conical.shaft` on the returned assembly. `drive.input` remains the transverse carrier hinge. Without a pinion the input torque still goes directly to the carrier.
- The ideal gear enforces `ωcarrier = ratio × ωpinion` relative to the moving housing. The ratio is strictly between zero and one. Positive input acts about chassis +Z and the motor reacts about −Z. The mesh delivers torque to the carrier about +X. Its reaction on the chassis is `[−carrierTorque, 0, −pinionTorque]` in local axes. This is the separate `housingTorque` reading. The motor, brake reactions and bearing loads also act on the chassis. Both shafts and both sprockets participate in the same solve as the contacts. The speed constraint uses no phase correction, tooth clearance or loss. Read `conical.speedError` in rad/s to monitor convergence.
- With either input layout, `brake` applies a common fraction in [0,1]. Positive `steering` adds right brake and negative adds left, up to unit magnitude. The example command above requests 11% left and 3% right. Individual commands add to those fractions and each pack saturates at 100%. `parkingBrake: true` requests both packs at full capacity. It can hold at zero speed and slip above the available torque. It uses the same thermal limits and releases on a subsequent command that omits it. There is no separate parking pawl or active pivot motor.

#### M113 shaft and housing measurements

The [native regression samples](../../functions/tests/fixtures/chrono-track-conical.csv) come from Chrono Vehicle 10.0.0 `M113_DrivelineBDS` with two `M113_BrakeShafts`. The stand retains the stock 0.5 and 0.6 kg m² input and carrier inertias, 100 N m differential lock, 10,000 N m brakes and 0.5 reduction. Each free output shaft has inertia 12 kg m². The PhysJS control removes the shoes and idlers, keeping the two split rims with that axial inertia. The effective inertia at the pinion is initially `0.5 + 0.5² × (0.6 + 2 × 12) = 6.65` kg m². At 1500 N m the first 1 ms step reaches 0.225564 rad/s.

Chrono's raw transverse shaft coordinates and steering command have opposite signs to the corresponding PhysJS readings. The native brake command adds the inner steering magnitude to service braking. The clutch clamps at one. Both steppers reproduced all 72 modulation pairs across four service levels, nine steering values and both native gyration settings.

| Stand, 1 ms steps | Peak shaft speed difference | Peak shaft and pack torque difference | Peak housing torque difference |
| --- | ---: | ---: | ---: |
| Fixed, 100 steps of the example commands | 2.22 × 10⁻¹² rad/s | 2.44 × 10⁻⁸ N m | 4.18 × 10⁻⁹ N m |
| Free, first four steps at 1500 N m | 5.02 × 10⁻¹¹ rad/s | 1.31 × 10⁻⁸ N m | 1.31 × 10⁻⁸ N m |

These maxima use 120 PhysJS sweeps and Chrono PSOR with up to 1500 iterations and tolerance 10⁻¹². TypeScript and Wasm produced the same maxima. The [short tests](../../functions/tests/track-conical.test.ts) restart at selected native shaft speeds. The fixed run includes reversing, brake hold against 750 N m and a slipping lock. Full native service braking serves as the parking command. For the free run the stand replaces the internal motor reaction with an external torque source. It matches the initial pitch and roll inertias to Chrono's 1000 kg m² case and two case-mounted 0.4 kg m² brake shafts, accounting for PhysJS rotor and rim transverse and orbital inertia. It compares absolute shaft speeds by adding projected case rates. The peak case speed difference was 3.05 × 10⁻¹² rad/s. These comparisons cover the transmission on a stand. They do not establish loaded turn radius or whole-vehicle agreement.

At 40 sweeps the TypeScript fixed stand reached 5.84 × 10⁻⁵ rad/s peak shaft speed error and 0.0982 N m peak torque error. Check the differential speed residual as well as the pinion mesh. The mesh can converge within a sweep before the coupled differential and brake loads settle.

A separate PhysJS run kept both full belts on the example floor with the internal motor reaction enabled. It used one 1 ms step per command and 40 sweeps. Maximum pin gap was 8.26 µm. Peak slip power was 529.52 W and the maximum component difference between total momentum and accumulated gravity and terrain impulses was 4.55 × 10⁻¹³ N s. Both checkpoints, taken before stepping the third and eleventh commands, replayed to byte-identical snapshots across TypeScript and Wasm.

### Routed belts and a free tracked vehicle

The [single-pin M113 configuration](../../examples/articulated-track-routed.json) combines two **different closed paths** with independent torsion bars and shocks, translating idler carriers, a brake-steered differential and two driven sprockets. All shoe, roller, carrier and shaft bodies move with or relative to the free chassis. Once assembled, the route supplies no animation or velocity targets. Ground forces arise at the tread contacts. This JSON is a builder input like the other articulated examples.

```ts
const world = createWorld({ ...cfg.world, dims: 3 });
const ground = addBody(world, { type: 'static', position: cfg.ground.position });
addCollider(world, ground, {
  shape: { type: 'halfSpace', normal: cfg.ground.normal },
  density: 1,
  friction: cfg.ground.friction,
});
const chassis = addBody(world, { ...cfg.chassis, type: 'dynamic' });
const drive = createTrackDrive(world, chassis, cfg.drive);
for (const phase of cfg.controls) {
  for (let i = 0; i < phase.steps; i++) {
    const m = stepTrackDrive(world, drive, phase.command, cfg.dt, { terrain: [ground] });
    if (i + 1 === phase.steps) {
      console.log(-m.speed, m.yawRate, m.left.load, m.right.load, m.right.slip);
    }
  }
}
```

The example faces chassis **−Z**, so positive physical travel in the comparison uses negative input torque and `-m.speed`. Left is −X and up is +Y. A positive `steering` command applies the right brake. The default rectangular layout retains its original mounting and control conventions.

#### Specifying the assembly

- `createArticulatedTrack` accepts `RoutedTrackOptions`. Its `center` is the initial drive axle in chassis coordinates. `createTrackDrive` accepts `RoutedTrackDriveOptions` with `routes.left` and `routes.right`. The shared `track.center` locates the midpoint of the two drive axles. Enable `routes.mirrorMounts` to reflect road-arm, damper, idler-carrier and tensioner X offsets for the right belt. It leaves the per-side route data unchanged.
- Supply `pins`, `idler.center` and `road.centers` as **[Y,Z]** pairs in metres relative to that side's sprocket. The lower strand travels toward −Z in the input ordering. The last pin connects to the first, so omit the repeated endpoint. Intervals, including closure, must equal `pitch` within one part in 10⁷. The number of intervals fixes the shoe count. Wheel stations advance along +Z from the sprocket toward the idler. Each axle must have winding number one inside the chain.
- Supply positive roller radii (m), masses (kg) and local XYZ principal inertias (kg m²). Road wheels share `track.wheelMass` and `road.inertia`. The routed idler takes its own mass and inertia. A shoe uses `track.shoeMass` and `shoeInertia`. The cylinder radius of the sprocket is independent of the pitch circle set by pitch and tooth count. Optional `sprocket.phase` rotates the teeth about chassis +X in radians.
- Omit `straightShoes` and `roadWheels`. Routes support single-pin chains with rigid or compliant pins, independent road axles or arms, and a guided or carrier-mounted idler. Bogies, linked pivot idlers, double pins and segmented bands use the generated layouts. With explicit routes, check the layout for self-intersection, shoe clearance and adequate suspension travel yourself. The builder rejects overlapping roller circles at assembly unless `filterWheels: true` disables roller-to-roller contacts within that belt. The example uses this setting for the staggered rear wheels. Shoe, terrain and obstacle collisions remain active.
- Each group of consecutive rigid pins uses a banded mass solve within the normal contact iterations. For a closed planar chain, the preceding hinges already enforce the last pin's lateral coordinate and both tilt constraints. The seam retains the two independent closure coordinates in the plane best aligned to the current pin axis. This avoids a rank-deficient solve. The seam reaction omits the redundant components, so its lateral reaction is unsuitable for sizing a physical pin. Open strands keep every row. Degenerate blocks fall back to scalar iteration. Bending springs and bushings retain their own solvers. Check `getArticulatedTrackState(...).maxPinGap` over the intended run.

#### Terrain and drawbar reactions

`stepTrackDrive` accepts a list of distinct enabled terrain bodies outside the drive and advances **the entire world**. It queues the command and optional `drawbar` force on a trial world, solves, collects contact records and commits only on success. This costs a world copy. Provide `advance: createWasmStepper()` to use Wasm. A drawbar takes a chassis-local `point` in metres and a world `force` in N. A dynamic `attachment` receives the opposite force at the same world point. Omit it for an externally applied load. A world snapshot plus the original drive handles suffices for restart.

For multiple vehicles or a custom world loop, call `applyTrackDrive` for each, step once with `postSolve` collecting the solved contacts, then call `measureTrackDrive(world, drive, terrain, contacts, dt)` for each drive. Do not step again for telemetry. Only shoe, connector and web contacts with the listed bodies contribute to each belt. This excludes roller and chassis collisions and separate external soil loads.

- `impulse` is the signed world impulse on the belt in N s. Divide by `dt` for the mean `force`. The mean world `torque` about the final chassis centre includes contact couples. `load` sums positive normal impulses divided by `dt`. `points` counts loaded points across the step. The normal-impulse-weighted `center` is absent when unloaded.
- `thrust` and `lateral` resolve the force in final chassis +Z and +X. `speed`, `lateralSpeed` and `yawRate` use +Z, +X and +Y. `slip` samples shoe velocity relative to its support at the solved points, removes the normal component and reports the weighted mean longitudinal and lateral velocities and mean tangential speed in m/s. These are end-of-step measurements, including for moving terrain. They do not integrate frictional work over substeps.

#### Full M113 comparison

The [short native trace](../../functions/tests/fixtures/chrono-track-vehicle.csv) uses a Chrono Vehicle 10.0.0 `M113_Vehicle_SinglePin` with brake differential steering. The constructor requests shaft brakes. Both live native links identify as `TrackBrakeSimple`. This PhysJS baseline uses shaft brakes. The chassis is free. Both models start at rest under 9.81 m/s² gravity with the floor 55 mm below the lowest shoe centre. At 500 Hz, settle for 100 steps, apply 8000 N m at the native driveline input for 150 steps, add 90% right brake under power for 125 steps, then release the input and brake both sides fully for 125 steps. The native system uses Bullet collision and NSC with up to 60 PSOR iterations on a rigid box. PhysJS uses a half-space, 24 sweeps and a 2 mm contact margin. The comparison applies torque directly, with no upstream engine.

The measured sprocket, wheel and idler stations use 2.159 m gauge. The initial 63 left and 64 right hinge coordinates come from the native shoe centres and local tangents at 154 mm pitch. Both moving systems total 11,342.86 kg. Chrono has 154 moving bodies. PhysJS takes 21 kg from the chassis for a separate pinion and carrier, giving 156. This changes the inertias. The ten PhysJS arms share the same shock settings. Its split cylindrical rims, round teeth and guide lugs, box treads, collision exclusions and explicit travel stops differ from the native hardware and contact algorithm.

Each cell gives **PhysJS / Chrono**. Forward displacement and speed use the initial forward axis. Yaw is in radians, positive toward the left.

| End of phase | Travel (m) | Speed (m/s) | Yaw (rad) | Vertical ground impulse (kN s) |
| --- | ---: | ---: | ---: | ---: |
| 0.20 s, settle | 0.0078 / 0.0145 | 0.0414 / 0.0241 | 0.0019 / 0.0009 | 20.85 / 19.79 |
| 0.50 s, straight drive | 0.1938 / 0.1770 | 1.2262 / 0.9315 | 0.0026 / 0.0001 | 53.86 / 53.47 |
| 0.75 s, right brake | 0.5777 / 0.3714 | 1.7887 / 0.5809 | -0.0074 / -0.0139 | 83.51 / 82.93 |
| 1.00 s, both brakes | 0.8784 / 0.4328 | 0.5580 / -0.1430 | -0.0188 / -0.0088 | 113.58 / 113.00 |

Across the 21 common positive sample times, peak absolute differences reached 0.4456 m in forward position, 1.2078 m/s in forward speed, 9.98 mrad in yaw and 2.95 kN s in cumulative vertical impulse.

During the right-brake phase PhysJS integrated +7.11 kN s of forward impulse on the left belt and −1.61 kN s on the right. The corresponding native impulses were +2.01 and −6.84 kN s. Both turned right. **PhysJS continued accelerating while Chrono slowed.** During full braking the longitudinal impulses were −14.39 and −7.38 kN s respectively. These results show a substantial transient traction discrepancy. The turn radius and stopping distance need further validation.

At the common samples the largest component of total linear momentum minus gravity and terrain impulses was below 6.5 × 10⁻¹⁰ N s in either system. Including a further PhysJS sample at 20 ms, the largest measured pin gap was 0.815 mm. Peak conical and differential speed residuals were 2.93 × 10⁻⁶ and 0.114 rad/s. The right idler reached its +80 mm limit. Peaks cover sampled observations only. The [regressions](../../functions/tests/track-route.test.ts) check assembly and the first free step plus smaller moving-ground, drawbar, closure and replay cases across TypeScript and Wasm. The one-second trace uses TypeScript and runs separately because of its cost.

#### Circular tooth pockets and sampled service brakes

The [profile and brake settings](../../examples/articulated-track-pockets.json) offer two independent options. Apply the profile to either or both sides of the [routed drive](../../examples/articulated-track-routed.json) before constructing it. Supply the brake model on each command that should use it.

```ts
for (const side of ['left', 'right'] as const) {
  Object.assign(cfg.drive.routes[side].sprocket, patch.sprocket);
}
const drive = createTrackDrive(world, chassis, cfg.drive);
applyTrackDrive(world, drive, { torque: -8000, steering: 0.9, brakeModel: 'sampled' });
step(world, cfg.dt);
```

**Engagement.** A routed single-pin `sprocket.pockets` replaces the round drive teeth with circular recesses on two disks. `sprocket.radius` is the tip radius, 260.5 mm in this example. `pockets.orbit` sets the 300 mm radius of the recess centres. The first centre lies on +Y at zero phase. Each of the ten equal sectors has an 89 mm circular flank, truncated at the tip radius. Disk planes are `separation` apart and symmetric about the axle midpoint. `front` and `rear` are signed shoe-local distances along −Z to two transverse rollers of radius `rollerRadius`. Enter all lengths in metres. The loaded flank and roller share `friction`. The rollers are rigid parts of the shoe with no separate spin degree of freedom.

At each disk plane the solver intersects the roller axis with the plane and tests the nearest recess. A roller centre at distance `d` from a recess centre has clearance `pockets.radius − rollerRadius − d`. Its normal points toward the centre of the recess. Positive clearance can still yield speculative contact within the configured margin. The intersection must lie within the roller span and the witness must lie within the tip radius. The two rollers must be distinct and fit between consecutive pins. Recesses must remain separated, intersect the rim and admit the rollers.

The [pose regression](../../functions/tests/fixtures/chrono-track-pockets.csv) samples an independent sweep of 924 poses of a native M113 shoe across one tooth pitch. The sweep used both disk planes, front roller radii from 215 to 285 mm and shoe angles of 0 and 75 mrad relative to the local tangent. The contact counts agreed at all poses. Of 1,108 native reports, 1,058 matched both witnesses, normals and clearance within 2.3 × 10⁻¹⁵ in SI units. At 50 exact sector ties rounding selected the opposite flank with a clearance difference below 10⁻¹² m.

Only discrete contacts between the paired sprocket and its own rollers use this profile. Other bodies see the external rim cylinders and ordinary shoe surfaces. The solver hides the engagement rollers from other pairs. A low-level shape edit cannot change the type or dimensions of either engagement cylinder. Rebuild the track for these changes so both roller spacings and the flank fit can be validated together. Pose-only edits, material changes and world snapshots retain the pairing. Generic geometry queries can still see the cylinder proxies. The model omits roller end caps, tooth-tip faces outside the recesses, explicit lateral backlash and guide-pin side contact on the gear. It drops nearly parallel roller-axis and disk-plane cases. Use short steps for fast drives. A convex sweep cannot resolve the recesses and CCD skips this internal pair.

**Braking.** The default `brakeModel: 'shaft'` and the parking brake use bounded implicit torque and can hold at rest. `'sampled'` models a dry link brake. Each slice takes the sign of sprocket speed relative to its chassis before external loads and applies the opposing modulated capacity through the same shaft row and chassis reaction. At exactly zero speed it applies zero. Read `sampledBrake` and signed `torques` on each brake in `getTrackDriveState`. Changing modes discards the old brake impulse. Omit the option to return to shaft mode. The sampled law excludes thermal packs.

A sample can drive the shaft through zero. For an isolated rotor of inertia `I`, torque magnitude `T` over step `h` changes speed by `h T / I`. If entering speed magnitude is below `h T / (2 I)`, the rotor gains energy. Reduce the step near zero or use the default holding model. Coupled gearing and contact change the effective inertia.

In the native loaded case the brake getter returns unsigned capacity. The sign from the entering hub speed relative to the chassis agrees with the shaft momentum balance to 7.29 N m over all 375 braked side samples at capacities of 9,000 and 10,000 N m. The balance uses the 0.4 kg m² axle and 0.883 kg m² gear, subtracting measured differential, lock and engagement torques from the change in angular momentum divided by the step. The [brake regression](../../functions/tests/fixtures/chrono-track-braking.csv) replays 24 samples including reversals.

#### Timing sensitivity and loaded comparisons

At 500 Hz the initial 50 ms of powered steering produced +1.638 and −0.249 kN s of forward belt impulses on the baseline left and right sides. Chrono measured +0.461 and −1.513 kN s. Across the 250 ms turn the mean left axle torque was 8,001 N m in the baseline and 8,016 N m in Chrono. Mean engagement torques were −7,994 and +994 N m in PhysJS versus −8,024 and +818 N m in Chrono. The shaft torque comparison alone does not explain the much larger change in ground impulse.

This comparison predates the EPA horizon correction for grazing contacts. At 500 Hz the table integrates signed ground impulse over each braking phase and evaluates yaw error after every step. Both shaft-brake runs used TypeScript throughout. Wasm replayed the ten steps after steering onset from each half-second snapshot with all 34 measurements per step identical. The sampled-brake run continued the pocket snapshot in Wasm for the full final 250 steps.

| Gear and service brake | Travel at 0.5 s (m) | Travel at 0.75 s (m) | Turn impulse (kN s) | Full brake impulse (kN s) | Travel at 1 s (m) | Speed at 1 s (m/s) | Peak yaw error (mrad) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Chrono | 0.1770 | 0.3714 | -4.829 | -7.385 | 0.4328 | -0.1430 | 0.00 |
| Round, shaft | 0.1938 | 0.5777 | +5.496 | -14.394 | 0.8784 | +0.5580 | 9.98 |
| Pocket, shaft | 0.2203 | 0.6085 | +4.473 | -15.254 | 0.8867 | +0.4584 | 5.75 |
| Pocket, sampled | 0.2203 | 0.6086 | +4.465 | -14.075 | 0.8955 | +0.5495 | 5.54 |

The measured pockets reduce peak yaw error and improve the left-side engagement load. The right-side mean normal force during powered steering falls from 160 to 54 kN, below the native 120 kN. Both pocket runs carry more forward momentum into full braking than Chrono and end farther forward than the round-tooth control. A close match at the gear and the correct brake direction therefore leave a substantial longitudinal error.

The native controls are sensitive to step size. Keeping Chrono's PSOR limit, geometry and schedule fixed gave the following results. The sign of the net forward impulse during powered steering changed between 1 and 2 kHz. The 500 Hz data above use the same nominal step as the PhysJS runs. The finer native traces do not establish convergence or a corrected reference stopping distance.

| Native rate | Powered turn impulse (kN s) | 1 s travel (m) | 1 s speed (m/s) |
| --- | ---: | ---: | ---: |
| 500 Hz | −4.829 | 0.4328 | −0.1430 |
| 1000 Hz | −2.616 | 0.5712 | +0.1359 |
| 2000 Hz | +4.083 | 0.8163 | +0.5371 |

#### Wheel rims, rubber pads and centre guides

For a pocket-driven single-pin route, `surfaces` replaces the broad shoe box and round centre lug with an authored set of box pads. It also sets the widths and spacing of the two rims on each road wheel and idler. The profile is optional. Leave it out to keep the earlier contact shapes and material rules.

Use the [pad settings](../../examples/articulated-track-pads.json) with the [sprocket profile](../../examples/articulated-track-pockets.json) and the [complete routes](../../examples/articulated-track-routed.json). For example, after creating the chassis and ground in a world with `solver.restitutionThreshold` set from `pads.restitutionThreshold`, assemble both belts as follows.

```ts
function route(side: 'left' | 'right') {
  const original = cfg.drive.routes[side];
  return {
    ...original,
    sprocket: { ...original.sprocket, ...profile.sprocket },
    surfaces: pads.surfaces,
  };
}
const drive = createTrackDrive(world, chassis, {
  ...cfg.drive,
  track: { ...cfg.drive.track, rollerFriction: pads.rollerFriction },
  routes: { ...cfg.drive.routes, left: route('left'), right: route('right') },
});
```

- Each `pads` entry gives a centre and **full** dimensions along shoe X, Y and Z in metres. +Y is inward on the lower strand and −Z runs along that strand toward the sprocket. Boxes must fit inside the pitch and width. They can overlap. Their shape supplies contacts only. Mass, centre and principal moments still come from `shoeMass`, the pin midpoint and `shoeInertia`.
- Each of `road` and `idler` gives the axial width of **one** rim and the separation between rim centre planes. The two rims must fit inside the shoe width with a positive gap between them. Check guide clearance against your own route and suspension motion.
- Shoe pads and their transverse engagement rollers use `track.friction`. The gear uses `pockets.friction`. Road wheels and idler use `rollerFriction`. The surface set specifies a common restitution between zero and one and requests minimum friction and restitution mixing. Ordinary PhysJS rule precedence applies if the other collider explicitly overrides a mixing rule.
- The pad boxes participate in rigid contact and deformable soil sampling. The engagement rollers remain internal to the sprocket sections and exert no soil pressure through openings in the shoe. Snapshots preserve the shapes, weights and material rules.

The [measured geometry](../../functions/tests/fixtures/chrono-track-surfaces.csv) comes from the live collision instances of a Chrono Vehicle 10.0.0 M113. Each shoe has a 190 mm outer pad, a 180 mm backing pad, two narrow end pads and an 11.4 mm guide 45 mm forward of the midpoint. The two 65 mm rims sit 116 mm apart. The centred guide therefore has (116 − 65 − 11.4) / 2 = 19.8 mm clearance to each inner face. The [tests](../../functions/tests/track-pads.test.ts) verify free motion at 19 mm, side load at 21 mm, radial penetration, soil exposure, momentum, TypeScript/Wasm replay and [initial loading](../../functions/tests/fixtures/chrono-track-pads.csv). The initial idler and road-wheel normal loads sum to 471 and 27.5 kN respectively in PhysJS and 570 and 41.8 kN in Chrono. These are simultaneous loads during take-up on both belts.

The example sets the measured 0.75 internal restitution for the component comparison. This is a high rebound coefficient for a repeatedly loaded, constrained wheel. Monitor contact work and repeat with a smaller step or lower rebound before relying on long running loads. During the first 200 ms at 500 Hz, the two idlers recorded −2.57 kJ of normal contact work and the ten road wheels recorded −2.23 kJ. The corresponding road wheel work before the warm-start correction was +28.0 kJ. Chrono gave −2.37 kJ. These estimates use impulse dotted with the average entering and exiting relative velocity at the contact. They include numerical recovery. Rubber hysteresis is outside this model. The guide and backing are rigid boxes. The model omits pad elasticity, guide wear, tire compliance and a lateral sprocket backlash constraint.

#### Loaded track diagnostics

The 11,342.86 kg vehicle has a nominal drive force of 8,000 / (0.5 × 0.245) N, about 0.587 times its weight. Applying 9,000 N m of brake on the right reduces the nominal ratio to 0.257. This calculation assumes positive shaft speeds, a lossless differential and an assembly radius of 0.245 m. The actual ground impulse divided by elapsed time and weight measures how much force reaches the vehicle.

The runs below use the measured split rims, compound pads, circular pockets and sampled service brakes. The first two PhysJS rows record the earlier solver at the measured internal restitution of 0.75 and at zero. The last row repeats the full drive at 0.75 after the correction below. The half-space keeps zero restitution throughout.

| Model at 500 Hz | Travel at 0.5 s (m) | Travel at 0.75 s (m) | Turn impulse (kN s) | Full brake impulse (kN s) | Travel at 1 s (m) | Speed at 1 s (m/s) | Final yaw (mrad) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Chrono 10 | 0.1770 | 0.3714 | −4.829 | −7.385 | 0.4328 | −0.1430 | −8.82 |
| PhysJS, 0.75 | 0.1956 | 0.5639 | +4.225 | −10.596 | 0.8603 | +0.7401 | −37.54 |
| PhysJS, 0 | 0.2140 | 0.5963 | +4.512 | −14.015 | 0.8678 | +0.5242 | −9.24 |
| PhysJS, 0.75, corrected | 0.2004 | 0.5786 | +4.512 | −13.322 | 0.8573 | +0.5894 | −7.61 |

The earlier TypeScript run at 0.75 resumed a snapshot at 0.6 s. The corrected run stepped continuously from rest. For each of these runs a separate Wasm replay of the first ten steering steps from the 0.5 s checkpoint reproduced all 650 reported values exactly. Each run checked momentum of the whole assembly against gravity and ground impulses. The largest component residual was below 1e−8 N s. Contact work uses the entering moment arms, separate surface witnesses in Chrono and a shared contact midpoint in PhysJS. It excludes joint work, initial preload and changes in gravitational potential.

During the powered turn before the correction, subtracting nominal brake torque from differential torque gave a thrust ratio of 0.2580 in Chrono and 0.2568 in PhysJS at 0.75. Ground force ratios were −0.1736 and +0.1519 respectively. At 2 kHz Chrono gave +0.1468. In the first 50 ms of steering, the two idlers and all ten road wheels together recorded −781 J of tangential work in Chrono at 500 Hz, −77 J at 2 kHz and −1,001 J in PhysJS at 500 Hz. The corresponding road wheel normal work was +12 J, +207 J and +8,316 J. Changing restitution to zero reduced PhysJS road wheel normal work to −17 J while leaving the steering impulse positive. The drive ratio alone cannot predict the sign of ground impulse. This one-second control does not validate endurance, derailment or steady turning.

#### How warm starting affects a loaded belt

The solver measures every approach speed before applying cached contact impulses. Previously a floor impulse saved from the last step could move a shoe toward its wheel while the solver measured the next impact speed. A [stack test](../../functions/tests/restitution-warm.test.ts) isolates this effect. Two touching spheres of 1 and 4 kg rest on a flat floor after the lower one lands at 3 m/s. With gravity off, zero floor rebound and 0.75 mutual restitution, the earlier floor-first order launched the upper sphere at 2.25 m/s one step later. It now stays at rest in either order, as it does with cold starting. A real subsequent 2 m/s impact still rebounds at 1.5 m/s. In a separate Chrono 10 NSC check with a fixed box, the upper sphere stayed stationary with cold PSOR and reached 0.206 or 0.330 m/s with explicit warm starting, depending on creation order. Both checks used 200 sweeps at 500 Hz.

To isolate this change, two Wasm solves started from the same half-second snapshot from the earlier run. For a normal impulse `J`, entering speed `u`, free-motion target `t` and final speed `v`, the measured normal work is `J(u + v)/2`. The difference from the work at the target is `J(v − t)/2`. This residual includes finite solver error, friction and changes to the target during assembly. Across the first ten steering steps, road wheel normal work changed from +1,599.41 to −145.66 J. The signed residual fell from +1,846.39 to +4.67 J, the sum of absolute values from 1,849.80 to 8.27 J. The penetration recovery term was zero in both.

Over the first 50 ms of steering in the fresh corrected run, the wheels recorded −35.4 J of normal work. Throughout the powered turn the nominal drive ratio was 0.2569. The left and right belts delivered +6.162 and −1.650 kN s respectively, a net force ratio of +0.1622. Over one second peak yaw error was 6.89 mrad. Forward travel exceeded Chrono’s by 425 mm at 500 Hz and by 41 mm against its 2 kHz trace. A smaller numerical residual does not establish convergence of the track, brake and terrain model.

#### Solver budget, collision envelope and signed thrust

The same Chrono 10 M113 control was repeated from rest with one change at a time. The envelope below is the suggested value on **each** Bullet shape. Margin stays at 1 mm, relaxation at 1 and PSOR tolerance at 1e−10. The powered turn occupies 0.5–0.75 s, with full service braking from 0.75 to 1 s. Impulse means change in total forward momentum, checked independently against the fixed ground reaction.

| Native rate | Maximum sweeps | Envelope (mm) | Travel at 1 s (m) | Turn impulse (kN s) | Brake impulse (kN s) |
| --- | ---: | ---: | ---: | ---: | ---: |
| 500 Hz | 24 | 2 | −0.1502 | −1.625 | −1.204 |
| 500 Hz | 60 | 2 | +0.4328 | −4.829 | −7.385 |
| 500 Hz | 120 | 2 | +0.6982 | +0.411 | −10.484 |
| 500 Hz | 60 | 0.5 | +0.4836 | −2.499 | −9.297 |
| 500 Hz | 60 | 1 | +0.4310 | −3.590 | −9.134 |
| 500 Hz | 60 | 3 | +0.4183 | −4.934 | −7.443 |
| 2 kHz | 60 | 2 | +0.8163 | +4.083 | −12.882 |

At 24 sweeps the native vehicle failed to drive forward. During braking an additional +41.70 N s of forward impulse came from contacts outside the tagged shoes. At 60 and 120 sweeps the two shoe sets account for the forward impulse to 1e−6 N s. Increasing the iteration budget alone reversed the sign of the turn impulse. Reducing the envelope alone reduced its magnitude. The native assemblies ran with identical input commands.

For a further comparison, keep the corrected compound profile at 500 Hz and set `solver: { iterations: 60, contactMargin: 0.004, warmStart: false, sleeping: false }`. Use the [3D NSC option](REFERENCE_IMPACT.md#finite-sweeps-and-separated-surface-points-in-3d) on each step. The profile uses the earlier free-velocity bounce convention and the measured internal restitution of 0.75.

```ts
applyTrackDrive(world, drive, { ...phase.command, brakeModel: 'sampled' });
step(world, 0.002, {
  nscContact: { tolerance: 1e-10, omega: 1, bouncePhase: 'free' },
});
```

This run uses a cold start, a new contact law, separate witness arms, a larger margin and more sweeps together. It traveled 0.2209 m at 0.5 s, 0.6090 m at 0.75 s and 0.8846 m at 1 s. Final speed was +0.5624 m/s and yaw −5.27 mrad. The nominal turn force ratio was 0.2569 and actual ground force ratio +0.1542. The first 50 ms of steering produced −53.2 J of normal work at the road wheels. Over the whole second the largest linear momentum residual was below 1.06e−9 N s. A ten-step Wasm replay from the half-second TypeScript checkpoint matched all 650 values exactly.

The new profile reduced peak yaw error against Chrono at 500 Hz from 6.89 to 5.83 mrad. It increased final forward travel error to 452 mm at 500 Hz and 68 mm against Chrono at 2 kHz. For the loaded assembly, matching isolated impacts does not guarantee matching the vehicle path.

#### Ground impulse across positive gaps

Separate the points that are still apart when the contacts are generated from those touching or overlapping. Use Chrono’s reported positive distance or PhysJS’s negative signed depth for the first group. Divide each group's normal impulse by total support impulse, then sum the signed forward impulses on the vehicle. These are direct contact measurements. The two collision systems can report different points and distances for similar poses.

| Model and sweep budget | Turn support across gaps | Turn across gaps (kN s) | Turn at closed points (kN s) | Total turn (kN s) | Brake support across gaps | Total braking (kN s) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Chrono, 500 Hz, 60 | 89.90% | −4.605 | −0.224 | −4.829 | 77.05% | −7.385 |
| Chrono, 500 Hz, 120 | 88.99% | +0.820 | −0.409 | +0.411 | 88.44% | −10.484 |
| Chrono, 2000 Hz, 60 | 94.18% | +3.940 | +0.144 | +4.083 | 91.22% | −12.882 |
| PhysJS NSC, 500 Hz, 60 | 73.76% | +4.030 | +0.259 | +4.289 | 78.32% | −13.829 |

At 500 Hz, increasing the native sweep budget changed the contribution across gaps by +5.425 kN s. The contribution at closed points changed by −0.185 kN s and remained negative. The positive-gap share of support stayed near 89%. The sign of thrust depends on how those points exchange tangential impulse, even with a similar amount of support. Both native 500 Hz runs repeated all 32,500 fields exactly when instrumented. The positive-gap impulses identify where the turn differs, but a sum over changing contacts cannot distinguish changes in slip caused by brakes, shoe alignment or unresolved constraints.

#### Measured pin constraints

Routed single-pin belts can close a loop with a spherical joint at the outgoing pin of shoe `route.sphericalPin` and a universal at the next pin. Number shoes from zero. The last shoe wraps to the first. The cross has one journal along the chassis X axis on the preceding shoe and a second on the following shoe along the preceding shoe's initial Y normal. Releasing two tilt constraints at the ball and one at the cross removes three redundant equations in the initially planar assembly. This option requires rigid pins without bushings or bending springs. Omitting it preserves the all-hinge chain and grouped pin solve.

The Chrono Vehicle 10.0.0 M113 single-pin assembly has exactly this layout, starting at shoe zero on each belt. A live inspection of all 127 pin pairs found 123 `ChLinkLockRevolute`, two `ChLinkLockSpherical` and two `ChLinkUniversal` links. The 63 and 64 station routes recover every anchor and both marker orientations to within 10⁻⁸ in metres and quaternion components, allowing opposite quaternion signs.

To use [scalar NSC rows](REFERENCE_IMPACT.md#joint-rows-in-the-same-nsc-sweep) on the pins, put `"sphericalPin": 0` on both routes before creating the drive. The following example assumes the upright chassis orientation in the [routed vehicle](../../examples/articulated-track-routed.json) and uses the measured frame directions. Construct the map at assembly, while both spherical markers coincide with the native world axes. Reuse it at every step including after a checkpoint. Omit handles for removed pins.

```ts
import {
  getJoint, getRotation, step, stepTrackDrive,
  type JointHandle, type NscJointOptions,
} from '@danielsimonjr/physjs';

const joints = new Map<JointHandle, NscJointOptions>();
for (const h of [...drive.left.pins, ...drive.right.pins]) {
  const joint = getJoint(world, h)!;
  if (joint.type === 'universal') joints.set(h, { model: 'direction' });
  else if (joint.type === 'spherical') {
    const [w, x, y, z] = getRotation(world, joint.bodyA);
    // Inverse shoe rotation times [0.5, -0.5, 0.5, 0.5].
    const frameA = [
      (w - x + y + z) / 2,
      (-w - x - y + z) / 2,
      (w + x - y + z) / 2,
      (w - x - y - z) / 2,
    ];
    joints.set(h, { model: 'lock', frameA });
  } else {
    joints.set(h, { model: 'lock', frameA: [Math.SQRT1_2, 0, Math.SQRT1_2, 0] });
  }
}
const nscContact = { joints, tolerance: 1e-10, bouncePhase: 'free' as const };
const result = stepTrackDrive(world, drive, command, 0.002, {
  terrain: [floor],
  advance: (w, h, hooks) => step(w, h, { ...hooks, nscContact }),
});
```

The contact report now uses the surface witness on the shoe when evaluating its moment and pressure centre, and evaluates the relative velocity at both surface points. Ordinary shared-point reports still use the contact midpoint.

##### Loaded 500 Hz comparison

Keep the above 60-sweep, cold-start NSC profile, including pocket contacts, the five measured boxes on each shoe and sampled brakes. The scalar run changes both closure topology and projection on the pins. All other joints keep their PhysJS treatment. For each completed pose measure each pin's anchor separation, then take the maximum over pins and time. The RMS columns give the largest per-step quadratic mean across all 127 pairs.

| Phase | Chrono peak gap (mm) | PhysJS scalar peak gap (mm) | Chrono RMS (mm) | PhysJS scalar RMS (mm) |
| --- | ---: | ---: | ---: | ---: |
| Settle | 10.422 | 8.747 | 1.543 | 1.279 |
| Straight | 1.033 | 1.121 | 0.364 | 0.340 |
| Powered turn | 1.093 | 1.088 | 0.367 | 0.333 |
| Brake | 0.998 | 7.147 | 0.331 | 0.714 |

| Assembly | Travel at 1 s (m) | Speed at 1 s (m/s) | Yaw at 1 s (mrad) | Turn impulse (kN s) | Brake impulse (kN s) |
| --- | ---: | ---: | ---: | ---: | ---: |
| Chrono Vehicle | 0.4328 | −0.1430 | −8.818 | −4.829 | −7.385 |
| PhysJS grouped hinges | 0.8846 | 0.5624 | −5.270 | +4.289 | −13.829 |
| PhysJS scalar pins and measured closure | 0.8620 | 0.5908 | −6.657 | +4.407 | −13.015 |

The peak turning gaps agree within 0.006 mm while the forward impulses have opposite signs. Across positive gaps the scalar run received 66.07% of the turn support and +3.816 kN s forward impulse. Closed points contributed +0.591 kN s. During full braking the maximum closure gap grew to 7.1 times the native value. The scalar profile reduced the total travel discrepancy by 22.6 mm, but the peak speed discrepancy grew from 1.198 to 1.210 m/s and peak yaw discrepancy from 5.83 to 6.03 mrad. Linear momentum balance held to 6.3 × 10⁻¹⁰ N s in the scalar run. Restoring the TypeScript checkpoint at 0.5 s in Wasm repeated all 650 trajectory fields over the next ten steps exactly. Collision point selection, coordinate order on world-axis rows, shoe motion, suspension and brake dynamics remain different. Matching individual link equations and the seam alone does not reproduce native traction.

#### Prescribed shoe poses against the ground

To separate ground geometry from changes in belt motion, record the entering pose of all 127 native M113 shoes at each of the 500 steps. Recover the five measured boxes on each shoe and use `findContacts` with a 4 mm margin and a stationary half-space at the native ground height. No PhysJS velocities or loads advance this comparison. Match reports on the same shoe and step in descending native normal impulse, assigning each the closest unused PhysJS witness within 10 mm. The measured 50,854 native reports include unloaded contacts.

| Ground geometry | Matching witnesses | Extra PhysJS points | Matches within 1 μm | Opposite signs of clearance on matched points | Largest matched gap error |
| --- | ---: | ---: | ---: | ---: | ---: |
| Nominal box | 50,277 | 8 | 0 | 450 | 0.340 mm |
| [2 mm box envelope](REFERENCE_IMPACT.md#box-envelopes-against-half-spaces) | 50,339 | 0 | 50,339 | 3 | 0.125 μm |

The nominal median error in the ground contact location on the shoe was 2.828 mm, consistent with a 2 mm extension along each tangent. With the envelope the median was 0.117 μm and the largest error was 0.724 μm. The other 515 native reports lay beyond the 4 mm search limit, extending to 4.896 mm. One of those points carried impulse, 43.41 N s upward and 33.88 N s forward at step 30. Within the search limit the matched points account for 99.962% of native upward impulse. This percentage weights geometric matches by the measured native impulse. It does not measure agreement between two force solutions.

##### Live motion with the same envelope

The live comparison starts from rest and solves the entire assembly. It uses the preceding scalar pin configuration and changes only `nscContact.boxPlaneEnvelope` from zero to 0.002 m. No recorded shoe poses enter this solve. The powered turn is 0.50–0.75 s, with 90% brake on the right. Forward impulses are positive.

| Assembly | Travel at 1 s (m) | Speed at 1 s (m/s) | Yaw at 1 s (mrad) | Left / right turn impulses (kN s) | Brake impulse (kN s) |
| --- | ---: | ---: | ---: | ---: | ---: |
| Chrono Vehicle | 0.4328 | −0.1430 | −8.818 | +2.011 / −6.840 | −7.385 |
| Scalar pins, nominal pad | 0.8620 | +0.5908 | −6.657 | +6.038 / −1.632 | −13.015 |
| Scalar pins, 2 mm envelope | 0.8607 | +0.5832 | −5.986 | +6.051 / −1.637 | −13.071 |

During the turn the envelope run received +4.414 kN s of forward impulse and the native vehicle received −4.829 kN s. The two PhysJS runs differ by 7 N s in that interval. They first diverged at step 21 and their final travel differed by 1.36 mm. Points across open gaps supplied 66.81% of the upward impulse and +4.619 kN s forward. The largest pin separation during braking was 7.085 mm. The peak absolute linear momentum imbalance stayed below 5.1 × 10⁻¹⁰ N s. Restoring the TypeScript state at 0.50 s in Wasm reproduced all 650 recorded values over ten steps exactly.

The wheel loads also differ. During the turn Chrono reported an average sum of normal forces of 512.3 kN on the two idlers and 252.9 kN on the road wheels, with tangential contact work of −2,152 and −1,063 J respectively. With the envelope, PhysJS measured 341.1 and 196.6 kN and −84 and −120 J. These forces sum contact magnitudes, so load around an idler can exceed the entire vehicle's weight. The work uses impulse dotted with the average sliding velocity at the two surface witnesses. A close match at the ground on prescribed poses alone cannot explain the load distribution or establish agreement during motion.

#### Measured road wheel and idler contacts

The native vehicle reports 62,238 wheel–shoe contacts on the same 500-step drive. Recompute contact geometry at steps 10, 20, …, 500 using the entering poses of all 127 shoes, two idlers and ten road wheels. Use a 4 mm range, the five shoe boxes, measured cylinder dimensions and the 1 mm inward radius where indicated. This test uses `findContacts` without advancing the vehicle. Among the 6,273 reports at the sampled poses, 281 native points lay beyond the range and carried 7.45 N s of the 71.55 kN s of total normal impulse.

Compare only on the same step, wheel and shoe. Starting with the largest native normal impulse, choose the unused PhysJS report that minimizes the larger of the two surface position errors. Require both errors to be within 10 mm and the normals to differ by less than 60°. The last column weights matches within 1 mm by the **native** normal impulse on those reports, divided by all native normal impulse in the sample.

| Wheel–shoe geometry | Reports | Matches within 10 mm | Within 1 mm | Matched share of load within 1 mm |
| --- | ---: | ---: | ---: | ---: |
| Sharp shapes | 3,271 | 1,265 | 19 | 1.05% |
| Rounded shapes and ordinary clipping | 3,610 | 1,244 | 212 | 12.24% |
| Single closest witness | 2,454 | 1,176 | 205 | 11.73% |
| [Bounded finite search](REFERENCE_IMPACT.md#chrono-10-finite-search) | 2,454 | 2,291 | 1,410 | 36.80% |

With the finite search, points within 1 mm carried 43.07% of native idler impulse and 25.22% of native road wheel impulse. Its matched witnesses had a load-weighted mean clearance error of 0.253 mm, compared with 0.537 mm for sharp contact. On 182 of its 2,291 matches the two clearances had opposite signs. The sample measures the location of known native support. It does not solve for traction on those poses.

Across all 500 native steps, 38,266 reports repeated the exact world normal of a contact on the same wheel and shoe one step earlier. Those reports carried 49.07% of total normal impulse, including 67.38% on the road wheels. Repeated normals alone do not establish that the same material points survived. Chrono can retain earlier surface anchors while the single-witness profile recomputes the closest geometry. In addition, six loaded reports between adjacent road wheels transmitted 499.72 N s of summed normal impulse on steps 21, 22 and 26 during settling. The wheel–shoe comparison excludes those reports. The earlier live PhysJS drive used `filterWheels: true`, which suppressed such wheel–wheel interactions. Neither geometry control establishes a correction to the live steering impulse.

##### Following rolling supports continuously

Advance the [retained box and cylinder profile](REFERENCE_IMPACT.md#rolling-supports-across-steps) at the measured entering poses on **all 500 steps**, including those between the 50 sampled frames. Keep the default world Y seed for both bounded searches. A step filter records the geometry and returns false to suppress response. Compare the same 6,273 native reports and use the same one-to-one assignment as above. The last three columns give the fraction of native normal impulse on points within 1 mm in the corresponding group.

| Supports | Reports | Within 10 mm | Within 1 mm | All wheels | Idlers | Road wheels |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Recomputed | 2,454 | 2,291 | 1,410 | 36.80% | 43.07% | 25.22% |
| Retained | 6,623 | 5,567 | 4,603 | 73.24% | 69.21% | 80.68% |

At the 10 mm threshold the matched share of normal impulse changed from 68.44% to 95.88%. Among matches the load-weighted mean absolute gap error changed from 0.253 to 0.111 mm. The retained trial still had 231 matched pairs with opposite signs of clearance. The prescribed motion measures the location of the supports. Live motion must also account for the impulses and their effect on the next poses.

### Spring-mounted road wheels and idler

The default rigid axles use hinges. Set `roadSuspension` to mount each road wheel on its own spring, or `idlerTensioner` to let the front idler move along the track. These options are independent. Each mount uses a 3D wheel joint with fixed steering and free spin about local +X. Its implicit spring, travel stops and bearing reactions participate in the same solver sweeps as the pins and contacts. No intermediate carrier mass or separate suspension update is needed.

| Setting | Meaning |
| --- | --- |
| `stiffness` | Positive spring rate in N/m |
| `damping` | Nonnegative viscous resistance in N s/m, default 0 |
| `preload` | Outward force at zero displacement and speed in N, default 0 |
| `limits` | Signed `[lower, upper]` travel in metres with `lower < upper` and zero inside or at either end |

Positive travel is downward along chassis −Y for a road wheel and forward along +Z for the idler. The initial position defines zero. A road spring with compression stroke `c = −lower` lowers the initial axle by `c/2` and reduces its rim radius by the same amount. This preserves the lower tangent and leaves clearance for the entire compression stroke under the top run. The builder checks rim spacing with the idler fully retracted.

At travel `x` and speed `v` the signed spring force on a wheel is `preload − stiffness × x − damping × v`. The solver evaluates this law at the end of the step. Extension beyond the spring rest offset produces a restoring pull. The tensioner force acts on the idler, so the actual tension in each strand also depends on the wrap angle, loading and pin motion.

Call `setTrackPreload(world, track.idler, 120)` to adjust the rest offset between steps without changing the pose or speed. The same function accepts any sprung road wheel. Read `getTrackSuspensionState(world, wheel)` for signed travel and speed, axle `spinSpeed`, current preload, the spring and stop forces, and the total world force on that wheel. The corresponding reaction on the chassis or rocker beam acts in the opposite direction. Force readbacks refer to the last step. The stored spring reaction identifies the suspension direction at the solve. When that load vanishes the stop measurement uses the current chassis axis. For a sprung axle, `getJointCoordinate` measures travel and `getWheelState` includes spin. Snapshots preserve the joint settings and reactions.

### Independent idler carrier

Use [the idler stand](../../examples/articulated-track-idler.json) to separate the mass of the translating carriage from that of its spinning wheel. Supply `idlerCarrier` in place of `idlerTensioner`. The carrier is a dynamic body with a prismatic guide, a two-eye spring-damper and a revolute wheel bearing. Both the wheel and the carriage exchange momentum with the chassis. Leave the shoes and drive in the world to run the complete belt. To isolate the idler and reproduce the left-hand brake test, load the JSON as `cfg` and run

```ts
const w = createWorld({ ...cfg.world, dims: 3 });
const chassis = addBody(w, { type: 'static' });
const t = createArticulatedTrack(w, chassis, cfg.track);
for (const h of [...t.shoes, t.sprocket.body]) removeBody(w, h);
const idler = t.idlerCarrier!;
setAngularVelocity(w, t.idler.body, [cfg.speed, 0, 0]);
for (let i = 1; i <= cfg.steps; i++) {
  const pull = 270000 + (i <= 80 ? 4000 : i <= 160 ? -5000 : i <= 240 ? 2500 : 0);
  if (i === 81) setJointMotor(w, t.idler.axle, 0, cfg.brake);
  applyForce(w, t.idler.body, [0, i <= 160 ? 3200 : -2200, -pull]);
  step(w, cfg.dt);
}
console.log(getTrackIdlerState(w, idler));
```

- Measure `center` (carrier mass centre), `guide` and the `tensioner.chassis` and `tensioner.carrier` eyes as XYZ offsets in metres from the initial hub in chassis axes. Mirror the X coordinates of all four points on the opposite side. The carrier has its own mass in kg and diagonal inertia in kg m². The wheel uses `wheelMass` and either its split-rim inertia or the supplied `wheelInertia`.
- Guide travel starts at zero. The axis is `[0, sin(pitch), cos(pitch)]`, with pitch in radians strictly between −π/2 and π/2. The default is 0. The signed lower and upper travel limits in metres must straddle or touch zero. The eye line must project forward throughout the stroke. The builder checks inward rim clearance along the belt. Guide pitch can lift a rim off a shoe or drive it into the return run. Check clearance and initial pin loads in the assembled belt.
- The two-eye force is `k (L₀ − L) − c dL/dt` in N, positive in compression. The effective rest length is the assembled separation plus preload divided by stiffness and must remain positive. `setTrackIdlerPreload(w, idler, newtons)` edits this rest length without teleporting the wheel. A negative preload gives a pulling force at assembly. The stroke-dependent derivative `ratio = dL/dtravel` multiplies the axial force to give `alongGuide`. The stored energy is `k (L₀ − L)² / 2` J and damping consumes `c (dL/dt)²` W.
- Read `getTrackIdlerState` for current geometry, material loads and spin, the last guide wrench on the carrier, the signed stop force along the solve-time axis and the last `bearing` wrench on the wheel. `tensioner.reaction` gives the last mean world force on the moving eye. The solver linearizes the eye direction at step entry, so with angled eyes this value can differ from the final constitutive force. The axle accepts the ordinary hinge motor. Retain the `idler` handles with a world snapshot to replay spring and brake changes.

Each sweep eliminates the unconstrained guide and bearing reactions in a common mass matrix, then projects the bounded actuator, brake and stroke rows with the resulting effective masses. Dependent rows fall back to scalar iteration. Contact and pin reactions iterate with this block. A lightly loaded stand can converge in fewer sweeps than a closed belt. Reduce the step and increase the sweep count when testing large preload against a stiff stop. The example's 270 kN preload balances a large external pull. Choose the preload for the actual chain before integrating a free belt.

#### Native M113 idler measurements

[Regression samples](../../functions/tests/fixtures/chrono-track-idler.csv) use the two Chrono Vehicle 10.0.0 `M113_Idler` mountings on a fixed chassis, no gravity or contact. The 10 kg carriage has a 0.1 m lateral mass offset, a 0.2 m guide offset and a separate 25.76 kg wheel of radius 0.255 m and spin inertia 1.12 kg m². The measured tensioner had 0.5 m eye spacing, 0.75 m free length, 1 MN/m stiffness, 14 kN s/m damping and 20 kN additional compression force. These give the same axial law as a 0.77 m effective rest length. Native +X, +Y and +Z map to PhysJS −Z, −X and +Y.

The axial pull was 274, 265, 272.5 and 270 kN over successive 50 ms intervals. An axial-only case used the left mount. Two additional cases started both mirrored setups at 4 rad/s about PhysJS +X, applied +3200 N vertically for 100 ms and −2200 N thereafter, and imposed equal and opposite brake torques on the wheel and carrier after 50 ms. This added test load was capped at 80 N m and at the torque required to stop within one step. Native revolute reactions exclude that applied torque. The PhysJS brake is part of the bearing and its torque was checked separately.

Chrono used fully implicit Euler, sparse LU, 16 iterations and absolute tolerances 10⁻¹¹ and 10⁻⁹. With four PhysJS sweeps, 66 samples across all six trajectories gave the following maximum differences. The right mounting used Wasm and both left cases used TypeScript.

| Rate | Travel (m) | Speed (m/s) | Spin (rad/s) | Axial force (N) | Guide moment (N m) | Bearing force (N) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 1600 Hz | 9.34e−14 | 4.00e−11 | 2.92e−12 | 6.14e−7 | 4.10e−7 | 1.72e−6 |
| 3200 Hz | 1.40e−14 | 1.68e−12 | 4.12e−12 | 2.34e−8 | 6.57e−9 | 2.60e−8 |

With step size `h`, the initial speed is `−4000 h / [35.76 + h (14000 + 10⁶ h)]`. At 1600 Hz this gives −0.055679 m/s. A simplified `idlerTensioner` attached directly to the same wheel carries only 25.76 kg and reached −0.071632 m/s. Its peak axial-only speed and spring force differences reached 0.03490 m/s and 529.17 N at 1600 Hz, and 0.02211 m/s and 334.87 N at 3200 Hz. This difference reflects the missing carrier inertia. The comparison covers parallel eyes and free travel. Pitched guides, stops, the free chassis and the closed belt have separate PhysJS checks. The carrier has no collision shape or journal friction.

### Independent torsion-bar arms

Use [the swinging-arm example](../../examples/articulated-track-arm.json) when a road wheel should move fore and aft as it rises. Set `roadWheels` to a positive count and supply `roadArm` on the track. Each wheel then has a separate massive carrier, a torsion bar at the chassis hinge, two angular stops, a free wheel bearing and an optional linear shock. The pivot and bearing reactions act on the actual connected bodies. The arms can run with an idler tensioner, a driven sprocket and articulated soil contacts. Omit `bogie` and `roadSuspension` for this layout.

```ts
import { readFileSync } from 'node:fs';
import {
  addBody, addCollider, createArticulatedTrack, createWorld, getTrackArmState,
  setJointMotor, setTrackArmPreload, snapshot, step,
} from '@danielsimonjr/physjs';

const rig = JSON.parse(readFileSync('examples/articulated-track-arm.json', 'utf8'));
const world = createWorld(rig.world);
const chassis = addBody(world, rig.chassis);
const floor = addBody(world, { type: 'static', position: [0, -0.2, 0] });
addCollider(world, floor, { shape: { type: 'box', halfExtents: [8, 0.2, 8] }, density: 1 });
const track = createArticulatedTrack(world, chassis, rig.track);
setJointMotor(world, track.sprocket.axle, rig.speed, rig.maxTorque);
for (let i = 0; i < rig.steps; i++) step(world, rig.dt);
const rear = track.arms![0]!;
console.log(getTrackArmState(world, rear));
setTrackArmPreload(world, rear, -9500);
const checkpoint = snapshot(world);
```

All locations are offsets in metres from each **initial wheel centre**, expressed in chassis axes. Supply `center` for the carrier centre of mass, `pivot` for its hinge, and `shock.arm` and `shock.chassis` for the two damper eyes. Mirror the X offsets separately when mounting the other side. `mass` excludes the wheel. The three positive `inertia` values are moments about the arm centre of mass along its initially chassis-aligned axes, in kg m². The carrier has no collision shapes. The road wheel retains the two physical rims and central lug channel.

The pivot axis is chassis +X. Positive angle raises a wheel aft of its pivot. With arm offset `r = −pivot`, the wheel's vertical displacement is `r.y (cos θ − 1) − r.z sin θ` and its forward displacement is `r.y sin θ + r.z (cos θ − 1)`. The builder checks the extrema over `limits`, including interior turning points. It lowers the assembled wheel centre and reduces the roller radius by half the maximum rise to clear the upper run while maintaining lower tangency. Fore-aft clearance is conservative between independently moving wheels and with the idler at its inward limit. Stops use radians within ±π/2 and must include zero.

The torsion bar applies `preload − stiffness × angle − damping × speed`, in N m. Set a negative preload to press down a trailing wheel. The implied rest angle must lie strictly inside ±π. `setTrackArmPreload` changes this angle without moving the bodies. The optional shock uses an independent distance servo with zero stiffness and positive `damping` in N s/m. Its anchor line changes length and moment arm as the carrier rotates. Both eyes must be off the hinge axis and remain separated over the entire sweep.

`getTrackArmState` reports pitch, speed, bar energy, damping power, hinge reaction, bar torque including rotary damping, and stop torque. `shock` adds current length, extension speed, signed lever, force (positive in compression), pitch moment and dissipated power. `shock.reaction` is the last step's mean world force on the arm. It uses the line during the solve, so it can differ from the constitutive force evaluated at the updated geometry. Save the ordinary world snapshot and retain the track handles for replay. The example is a constructor configuration. Named `tracked` scenarios use the separate distributed-belt controller.

#### Native M113 arm checks

The [Chrono 10.0.0 reference](../../functions/tests/fixtures/chrono-track-arm.csv) uses the actual `M113_Suspension` with a fixed chassis, rigid arm journal, no gravity, one free wheel and no shoes. The left arm runs with and without the linear shock. The right arm runs with the shock. The measured 75.26 kg arm and 35.56 kg road wheel use a 25,000 N m/rad spring, −10,000 N m preload, 500 N m s/rad rotational damping and an optional 100 N s/m linear damper. A vertical force at the wheel centre changes every 50 ms through 8,000, 42,000, 20,000 and 34,722 N. Chrono uses fully implicit Euler and sparse LU. PhysJS uses 96 solver sweeps with the other track bodies removed.

| Maximum absolute difference at 60 measurement points | 400 Hz | 1,600 Hz |
| --- | ---: | ---: |
| Pitch (rad) | 0.00589 | 0.00162 |
| Pitch speed (rad/s) | 0.2243 | 0.0635 |
| Vertical wheel displacement (mm) | 1.753 | 0.478 |
| Fore-aft wheel displacement (mm) | 0.662 | 0.191 |
| Bar torque (N m) | 174.63 | 47.74 |
| Shock length (mm) | 1.442 | 0.401 |
| Shock force (N) | 5.406 | 1.543 |

The initial effective pitch inertia is 6.2564375 kg m². The shock lever starts at −0.2507118 m. At 400 Hz the linearized implicit first step predicts −2.505730 rad/s with the shock. PhysJS measures −2.505730 and Chrono −2.507966 rad/s. The native solver updates the geometry within each step. PhysJS uses the entering geometry for constraint directions. The measured discrepancies decrease under refinement. The comparisons exclude impacts, hard-stop engagement, elastomer bushings and road loads. The example uses a shorter generic track loop and split-rim inertias. The reference isolates free wheel rotation with force through the wheel centre, so it does not measure spinning inertia under traction.

A separate PhysJS check runs the complete 32-shoe example on a rigid floor with a 7,000 kg free chassis and two carriers. At 64 solver sweeps over the first eight 1 ms steps the peak connected pin gap was 0.169 mm, absolute bar torque reached 10,054.2 N m and the largest shock force was 3.407 N. Restoring the eighth step and advancing once with the Wasm rigid solver gave the same checkpoint bytes as continuing in TypeScript. This short check covers initial load transfer and replay only.

### Pivoting idler with a suspension link

[The distance-idler example](../../examples/articulated-track-distance-idler.json) links a second hinged carrier to the last road arm, the one nearest the idler. It requires `roadArm` and excludes `idlerCarrier` and `idlerTensioner`. The idler bearing, pivot, actuator, adjacent road arm, road bearing, torsion bar and optional shock solve together. The arm and idler can both move even at constant eye spacing. Changing the spacing produces equal and opposite forces through the two actual eyes.

Supply `distanceIdler.pivot`, `center`, `tensioner.arm` and `tensioner.carrier` in chassis XYZ metres relative to the initial **idler** wheel centre, including the point fixed on the road arm. The carrier pivots about chassis +X. Its limits must contain zero and lie within ±π/2 radians. Set its mass in kg and diagonal inertia in kg m². Optional `wheelMass` and `wheelInertia` override only the idler wheel's mass and principal moments. The rim geometry still follows the belt pitch.

Omit both `tensioner.distance` and `tensioner.duration` to hold the assembled distance. Supply both to prescribe a linear extension or retraction from assembly in metres and seconds. The actuator has no force cap. Its length clock advances on completed solves, including substeps. It stays at the commanded separation after the motion. Read `range` for permissible distances. The builder checks the entire suspension sweep, terminal lengths and possible alignment of the rod with the pivot. Its conservative lever bound can reject a linkage close to a toggle.

```ts
const w = createWorld({ ...cfg.world, dims: 3 });
const t = createArticulatedTrack(w, addBody(w, { type: 'static' }), cfg.track);
const d = t.distanceIdler!;
// Isolate the suspension and idler for the right-hand reference case.
for (const h of [...t.shoes, t.sprocket.body]) removeBody(w, h);
for (let i = 1; i <= cfg.steps; i++) {
  const vertical = i <= 20 ? 30000 : i <= 40 ? 45000 : i <= 60 ? 20000 : 34000;
  applyForce(w, d.arm.wheel.body, [0, vertical, 0]);
  applyForce(w, d.wheel.body, [0, 0, i <= 40 ? -12000 : 4500]);
  step(w, cfg.dt);
}
console.log(getTrackDistanceIdlerState(w, d));
setTrackIdlerDistance(w, d, 0.82, 0.04);
```

`setTrackIdlerDistance` starts from the actual current length. It leaves the pose and velocity untouched until the next step. A new speed or abrupt stop has an impulse cost. Check momentum and effective mass before interpreting a peak force under refinement. The state reports acceleration loads as last-step mean world reactions on the carrier and wheel. The rod reaction acts at the carrier eye, with axial sign positive in compression. The moments project that reaction and its opposite onto the current carrier and suspension axes. A world snapshot preserves the command, elapsed time, joint reactions and body state. Retain the track handles with the snapshot.

#### Native pivot and suspension comparison

[Reference measurements](../../functions/tests/fixtures/chrono-track-distance-idler.csv) use Chrono Vehicle 10.0.0 `ChDistanceIdler` with explicit pivot dimensions, an `M113_IdlerWheel` and the actual `M113_Suspension` arm, road wheel, torsion bar and damper. A fixed chassis supports the assembly without gravity or collisions. Native +X, +Y, +Z map to PhysJS +Z, +X, +Y for this mounting. The actuator extends from 820 to 832 mm over 40 ms on both mirrored sides. The left mount also runs with fixed length. The wheel loads are the pulses above, repeated with the same physical timing at all three resolutions. Four PhysJS solver sweeps per step were compared against Chrono's fully implicit Euler with sparse LU, 16 iterations and tolerances of 10⁻¹¹ and 10⁻⁹. Right-hand measurements used Wasm and left-hand measurements used TypeScript.

Chrono's native linear actuator supplied a 100 mm distance offset in addition to its scheduled length. With that offset, the initial 820 mm rod stepped to 920 mm and longitudinal force reached 2.25, 8.96 and 35.79 MN at 800, 1600 and 3200 Hz. The comparison sets `SetDistanceOffset(0)` to preserve the physical initial length. The following maxima use 207 samples over nine 100 ms trajectories, including the first step, each 5 ms and the first step after stopping.

| Rate | Arm angle (rad) | Road vertical (mm) | Idler longitudinal (mm) | Idler pitch rate (rad/s) | Rod length (µm) | Longitudinal force (N) | Vertical force (N) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 800 Hz | 0.000843 | 0.232 | 0.0782 | 0.01996 | 0.390 | 16.54 | 16.91 |
| 1600 Hz | 0.000446 | 0.123 | 0.0416 | 0.01176 | 0.104 | 6.22 | 8.64 |
| 3200 Hz | 0.000230 | 0.063 | 0.0215 | 0.00639 | 0.027 | 4.56 | 5.88 |

PhysJS builds the constraint directions from the entering pose. The rod follows its scheduled end-of-step length to first order in the anchor motion. The stand controls have no tread or rim contacts. The PhysJS regression separately checks the closed track, signed loads, free chassis momentum and mid-stroke replay. The carrier has no collision shape. A finite-rate actuator with force or power limits needs a separate model.

### Paired road wheels on rocker bogies

Add `bogie` to the track options to pair consecutive road wheels on rigid walking beams. The [example](../../examples/articulated-track-bogie.json) has two wheels and one 3 kg beam. By default each pivot uses a hinge at the midpoint between the wheel centres. The beam starts parallel to chassis +Z. Its centre of mass lies on the pivot. Give the principal `inertia` in kg m² about local X, Y and Z and the angular `limits` in radians, including zero and within ±π/2. Positive rotation raises the rear end. The beam supplies inertia without a collision surface.

```ts
const track = createArticulatedTrack(world, chassis, input.track);
const pair = track.bogies![0]!;
const [rear, front] = pair.wheels;
step(world, input.dt);
const { angle, speed, force, torque } = getTrackBogieState(world, pair);
```

`angle` and `speed` are relative to the chassis in rad and rad/s. The force and couple act on the beam at the pivot in world axes. The opposite wrench loads the chassis. Use `getJointReaction(world, rear.axle)` for the bearing load on that wheel. Both wheels spin freely. If `roadSuspension` is specified, each wheel also has an independent spring with travel along the rotating beam's −Y axis. The builder reduces wheel radius and lowers both axles equally to clear the top run during maximum tilt and compression while retaining the lower tangent. Save the bogie handles with the other track handles for use after a world restore.

The [Chrono 10 measurements](../../functions/tests/fixtures/chrono-bogie.json) isolate one beam by removing the shoes and fixing the chassis. The [regression](../../functions/tests/track-bogie.test.ts) uses two 3 kg wheels at ±0.3 m, a pivot inertia of 0.1 kg m², zero gravity and 120 solver iterations. Chrono used `ChSystemNSC` and three `ChLinkLockRevolute` hinges. Vertical forces at the rear and front centres are (12, 12), (12, −12), (12, 0) and (0, 12) N. Compare after one step and after 0.1 s at 240 Hz and 960 Hz.

The initial effective inertia about X is 0.1 + 2 × 3 × 0.3² = 0.64 kg m². Opposing loads of ±12 N produce 7.2 N m and a first-step angular speed of 0.046875 rad/s at 240 Hz. Equal upward loads give zero rotation and −24 N pivot reaction. Across all 16 samples the maximum angular speed difference from Chrono was 0.000011 rad/s and the angle difference was below 0.0000003 rad. On soil, the complete 61 kg example with 40 sweeps travelled 6.05 mm in 15 steps at 240 Hz. Its maximum connected pin gap was 0.2382 mm. The test balances soil impulses and gravity against the momentum of the chassis, beam, wheels and shoes.

### Sprung and offset bogies

Use [articulated-track-sprung.json](../../examples/articulated-track-sprung.json) for a beam with a shared vertical spring and a torsion spring at an offset pivot. The beam can translate and rock at the same time. Pressing one road wheel upward can move the other wheel and load the chassis. The shoes, wheels and beam each have mass. A single joint constrains the pivot so the guide adds no extra carrier inertia.

```ts
import { readFileSync } from 'node:fs';
import {
  addBody, applyArticulatedTrackSoil, createArticulatedTrack, createSoil,
  createWorld, getTrackBogieState, setJointMotor, setTrackBogiePreload, step,
} from '@danielsimonjr/physjs';

const input = JSON.parse(readFileSync('examples/articulated-track-sprung.json', 'utf8'));
const world = createWorld(input.world);
const chassis = addBody(world, input.chassis);
const track = createArticulatedTrack(world, chassis, input.track);
const soil = createSoil(input.soil);
const beam = track.bogies![0]!;
setJointMotor(world, track.sprocket.axle, input.speed, input.maxTorque);
for (let j = 0; j < input.steps; j++) {
  applyArticulatedTrackSoil(world, soil, [track], input.dt);
  step(world, input.dt);
}
const s = getTrackBogieState(world, beam);
console.log(s.angle, s.suspension?.travel, s.torsion?.springTorque);
setTrackBogiePreload(world, beam, { force: 10, torque: 2.8 });
```

All three options on `bogie` are independent.

| Option | Meaning |
| --- | --- |
| `pivotOffset` | Signed distance from the wheel midpoint to the beam centre of mass and pivot in m. Positive moves the pivot forward. It must lie strictly between wheel centres. Default zero. |
| `suspension` | Common mount for the whole pair. Uses the same `stiffness`, `damping`, `limits` and optional nonnegative `preload` as a road wheel. Travel is positive along chassis −Y. Omit to fix the pivot height. |
| `torsion` | Positive `stiffness` in N m/rad, optional nonnegative `damping` in N m s/rad and optional signed `preload` in N m. Both optional values default to zero. Positive torque raises the rear wheel. With no torsion spring the beam rocks freely between its angular limits. |

The assembly geometry preserves the lower tangent by reducing road wheel radius and lowering the axles. It reserves space for the larger of the two end rises, plus full compression of both the pivot and any individual `roadSuspension`. Those wheel springs still act relative to the rotating beam, so they can move differently from the common pivot. Check fit and positive wheel radius after changing limits or offset.

The pivot uses a generic joint if either spring is present. Its `AngX` axis is pitch about chassis +X. Its `LinY` axis is translation along chassis −Y. Both spring and damping loads use the predicted end of the step and compete with the limit impulses. The chassis receives the opposite wrench. For either spring, the load is preload − stiffness × displacement − damping × speed. The vertical spring can pull when extended. Call `setTrackBogiePreload` to change `force` in N, `torque` in N m or both, without resetting the assembly. This shifts the spring rest position and can change stored energy. A missing spring or invalid value rejects the entire update.

- `getTrackBogieState` retains the relative angle, angular speed and total world reaction at the pivot. Its optional `suspension` state reports `travel`, `speed`, `preload`, `springForce` and `stopForce`. The optional `torsion` state reports signed `preload`, `springTorque` and `stopTorque`. The spring components include damping. Stop values are the remaining projected reactions and can include small constraint residuals.
- Each spring reports `elasticEnergy` in J as half the stiffness times squared deflection from its unloaded position. `dampingPower` in W is damping times the squared relative speed. Static settings, live preloads, positions and last reactions survive a world checkpoint. Keep the handles and soil grid alongside the world.
- Beams have no collision surface. This model assumes a rigid beam with lumped inertia at the pivot, linear springs and dashpots, and a frictionless chassis guide. It omits distributed beam flexibility and elastic bearing clearances.

#### Hydraulic struts between bogies

For two sprung beams use `trackBogieHydraulicAttachment(world, beam, referenceLength)` to attach a [hydraulic cylinder](HYDRAULICS.md#cross-linked-suspension) above each pivot. The chassis pin follows the local suspension axis. The beam pin sits at the pivot, so positive stroke extends the suspension without applying a pitch torque to the beam. The reference length must exceed maximum compression. Set chamber lengths to leave positive oil volume at both stops. Keep the mechanical springs in the bogie configuration. The struts act in parallel with them.

```ts
// track has four road wheels and two bogies with suspension.
const drives = track.bogies!.map((beam) => ({
  attachment: trackBogieHydraulicAttachment(world, beam, 0.5),
  options: { supply: 12e6, tank: 1e5 },
  state: { spool: 0, pressures: [6468750, 8000000] },
  command: 0,
}));
const links = [
  { driveA: 0, chamberA: 'piston', driveB: 1, chamberB: 'piston', diameter: 0.003 },
  { driveA: 0, chamberA: 'rod', driveB: 1, chamberB: 'rod', diameter: 0.002 },
] as const;
// Queue wheel loads, drive and soil once before each coupled step.
const report = stepHydraulicWorld(world, drives, 0.001, { links });
for (const [j, result] of report.results.entries()) drives[j]!.state = result.next;
```

The coupled call advances the rigid world once. The pivot's joint reaction excludes the strut, whose load on the beam is `result.forceOnB`. Save the drive states and connections with the track handles for a world checkpoint. For named scenarios see the [paired heave example](../../examples/hydraulic-bogies.yaml).

For a symmetric check, use a 300 kg beam with two 300 kg wheels per bogie, 0.6 m between axles, 200000 N/m springs and 2500 N s/m dampers. Fix the chassis and remove the shoes to isolate the struts. Splitting the [parallel load schedule](HYDRAULICS.md#paired-bogie-measurements) equally between axles at 1 kHz yielded a maximum strut force difference of 3.2e−7 N from the native heave reference over 36 ms with 32 solver sweeps. This control measures load transfer under symmetric excitation. Rocking, ground contact and tooth impact are outside that comparison.

#### Independent sprung bogie measurements

The [78 samples](../../functions/tests/fixtures/chrono-sprung-bogie.csv) use a separate Chrono 10.0.0 assembly with a fixed chassis, zero gravity, a 3 kg beam with 0.1 kg m² pitch inertia and two freely spinning 3 kg wheels 0.6 m apart. A `ChLinkMateGeneric` with its second frame on the chassis leaves Y translation and X rotation free. Two `ChLinkLockRevolute` joints support the wheels. A stiff `ChLinkTSDA` acts between the pivot and a point 0.3 m above the initial pivot, and a `ChLinkRSDA` acts about X. Use the example coefficients, sparse LU and fully implicit Euler. PhysJS uses 96 iterations with the shoes removed. These runs stay clear of the hard limits.

Modes 0, 1 and 2 place the pivot at the centre, 80 mm forward and 80 mm rearward respectively. Apply vertical forces of [70, 70], [42, −42] and [−25, 60] N to the rear and front wheels in consecutive 50 ms periods. Change the initial 35 N and −1.4 N m preloads to 10 N and +2.8 N m at 100 ms. Remove the wheel forces at 150 ms. Sample step one and every 25 ms through 300 ms. At 50 ms and 240 Hz, the same equal wheel loads produce native pitch angles of −0.002202, +0.010999 and −0.015269 rad.

If the rear and front lever lengths are a and b, the wheel heights relative to assembly are −q + a sin(θ) and −q − b sin(θ), with downward travel q and pitch θ. The initial mass matrix has diagonal terms 9 kg and 0.1 + 3(a² + b²) kg m². Its off-diagonal term 3(b − a) kg m couples heave and pitch. Solving the linearized first step with implicit spring and damping forces reproduces the native heave speed to 4 × 10⁻¹¹ m/s and angular speed to 5 × 10⁻¹⁰ rad/s.

| Rate and stepper | Pivot travel | Pitch | Vertical spring | Spring torque | Axle height | Vertical bearing load |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 240 Hz, TS | 0.616 µm | 18.35 µrad | 0.00766 N | 0.00599 N m | 7.55 µm | 0.0140 N |
| 960 Hz, Wasm | 0.190 µm | 4.93 µrad | 0.00233 N | 0.00152 N m | 1.93 µm | 0.00367 N |

The table bounds maximum absolute component differences across all modes and sample times. The [regressions](../../functions/tests/track-sprung-bogie.test.ts) verify the reference spring laws and axle geometry, replay short trajectories and exercise stops, preload changes, checkpoints and independent wheel mounts. Separately, the full 61 kg PhysJS soil example travels 6.118 mm in 15 steps at 240 Hz. The pivot compresses by 8.153 mm and reaches 0.01132 rad pitch. Maximum connected pin gap is 0.272 mm. The difference between total momentum and accumulated gravity and soil impulses is below 8 × 10⁻¹⁵ N s per component. This soil result checks the assembled PhysJS mechanism only.

### Articulated shoes on deformable soil

The [suspended track example](../../examples/articulated-track-soil.json) starts with the lower run pressed 5 mm into the grid. It has no rigid ground plane.

```ts
import { readFileSync } from 'node:fs';
import {
  addBody, applyArticulatedTrackSoil, createArticulatedTrack, createSoil,
  createWorld, getPosition, getTrackSuspensionState, setJointMotor, step,
} from '@danielsimonjr/physjs';

const input = JSON.parse(readFileSync('examples/articulated-track-soil.json', 'utf8'));
const world = createWorld(input.world);
const chassis = addBody(world, input.chassis);
const track = createArticulatedTrack(world, chassis, input.track);
const soil = createSoil(input.soil);
setJointMotor(world, track.sprocket.axle, input.speed, input.maxTorque);
let support = 0;
for (let i = 0; i < input.steps; i++) {
  const [reaction] = applyArticulatedTrackSoil(world, soil, [track], input.dt);
  support += reaction!.force[1]!;
  step(world, input.dt);
}
console.log(support / input.steps, getPosition(world, chassis));
console.log(getTrackSuspensionState(world, track.idler));
```

Submit all belts sharing a grid in one call before each matching world step. The returned array follows the input order. Each entry contains one contact per shoe, the projected supported area, the total force on that belt, and its moment about the chassis origin. The loads are already queued on the shoes. Their linear and angular velocities determine local slip. The wheel and chassis loads arise through the physical assembly. Detached shoes still contribute while their bodies remain live. Duplicate shoe handles are rejected.

The [soil model](SOIL.md) samples the lowest exposed enabled solid collider at each subcell. Sampling includes the actual boxes and lugs, including tilted or inverted shoes. It excludes separately modelled chassis and wheel bodies. To include other bodies on the same grid, call `applySoil` directly with a combined batch containing `{ body, colliders: 'all' }` for each shoe plus the other footprints. A call advances the terrain immediately. Avoid applying a second batch to that grid or adding a rigid surface over the same patch. Save the grid alongside the world for replay.

### Suspension and soil checks

An isolated 3 kg idler moves on a fixed chassis with gravity and the chain removed. The spring rate is 3000 N/m, the damping coefficient 60 N s/m and the preload 60 N. Stops at −20 and +40 mm remain clear. Starting at rest, the continuous solution in metres is `0.02 × [1 − exp(−10t) × (cos(30t) + sin(30t)/3)]`. An independent Chrono 10.0.0 run used `ChSystemNSC`, a Z-axis `ChLinkLockPrismatic` and `ChLinkTSDA` with initial length 0.5 m and rest length 0.52 m, sleeping disabled and default solver settings.

| Step rate | PhysJS travel at 0.10 s | Chrono travel at 0.10 s | Larger difference at 0.05 or 0.10 s |
| --- | --- | --- | --- |
| 120 Hz | 24.357 mm | 26.685 mm | 3.219 mm |
| 240 Hz | 25.513 mm | 26.862 mm | 1.564 mm |
| 480 Hz | 26.186 mm | 26.911 mm | 0.769 mm |

The continuous solution gives 26.938 mm at 0.10 s. PhysJS matches the backward Euler recurrence `v₁ = (m v₀ + h (preload − k x₀)) / (m + h c + h² k)`, `x₁ = x₀ + h v₁`. Its damping at coarse steps reduces the overshoot. This reference checks the isolated mount only.

The 47 kg suspended example ran for 24 steps at 240 Hz with 25 solver sweeps. Mean vertical support was 400.93 N and mean forward traction 139.04 N. The chassis advanced 13.135 mm. The road wheel and idler finished at −8.087 and −11.801 mm of travel, respectively. Maximum connected pin gap was 0.442 mm. The regression sums all shoe impulses and gravity against total vehicle momentum. A coarse 20 mm sample pitch covers the gaps between adjacent treads in the initial pose, giving 0.36 m² of support versus 0.3456 m² of straight tread. Refine the sampling when those gaps matter.

### Numerical limits

The links use one, two or four hinges per pitch, rounded teeth and rigid rims. Each pair shares one rigid rocker with an optional sprung pivot. For a pressure-driven idler, add a [hydraulic cylinder](HYDRAULICS.md#control-and-attachment) between the chassis and the sprung axle. The wheel bearings remain ideal. Pin bushings are optional. Soil loads use start-of-step geometry and can oscillate for stiff ground or coarse steps. Check terrain resolution and time-step convergence separately. Pins can separate under load and shoes can lose engagement. Check `maxPinGap`, reduce the step and increase solver sweeps before interpreting a failure. Fast motion can skip tooth contact. Many contact points and coupled hinges make this model considerably more expensive than distributed belts. Use one representation per physical belt to avoid applying traction twice.
