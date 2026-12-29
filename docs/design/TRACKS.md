# Tracked vehicles

Use the [pin-linked track](#articulated-track) to study individual shoe impacts, sprocket engagement and hinge loads. The distributed controller below provides a lower-cost suspension and traction model for driving on rigid or deformable ground.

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

One call builds one complete track. Set `center` to the midpoint of its axles in the chassis frame. For a two-track vehicle call the builder twice with opposite X offsets on the same chassis. Use independent speeds or torque caps for skid steering. Leave lateral room for both tracks and for any colliders you add to the chassis. The builder checks the track's internal spacing. Check clearances to neighbouring bodies yourself.

- A positive motor speed rotates about chassis +X, moving the lower run toward −Z. A dynamic chassis receives the opposing torque. A static chassis works for a bench test. Brake with `setJointMotor(world, track.sprocket.axle, 0, maxBrakeTorque)` or release the motor with `setJointMotor(world, track.sprocket.axle)`. Speeds use rad/s and torque limits use N m.
- Choose pitch `p` in metres, even `teeth` count `n ≥ 8`, and positive integer `straightShoes` count `m`. Axles sit at ±`mp/2` along Z. Each end wrap has `n/2` chords of length `p` on the pitch circle of radius `R = p/(2 sin(π/n))`. The last of the `2m + n` hinges closes the loop without stretching a link. New bodies inherit chassis angular velocity and the linear velocity at each centre.
- Each shoe has mass `shoeMass` and the inertia of a uniform box of dimensions `width × thickness × 0.96p` along local X, Y and Z. Pins sit at ±`p/2` on Z. Shoe 0 starts at the front of the lower run. The inward spherical lug is a collision feature included in the shoe's prescribed total mass. Each wheel's `wheelMass` is assigned equally to its two cylindrical rims. The sprocket teeth are collision features with no extra mass.
- The split rims support the inner tread faces. The end rim radius is `R cos(π/n) − thickness/2`. Optional `roadWheels` have radius `R − thickness/2` and equal axle spacing. Adjacent rims must clear one another. The central channel leaves room for a lug of radius `0.22p` at an inward offset `0.28p`. The tooth centres run `0.17p` inside the wrapped lug orbit, halfway between successive lugs. Tooth radius leaves `0.01p` initial clearance. The builder rejects tread thickness that blocks the teeth and widths smaller than four times the larger feature radius.
- The rear sprocket and lugs have zero friction. Drive is transmitted by tooth contact with a lug. The idler and road wheels use `rollerFriction` (default 0.45). The tread uses `friction`. Ordinary collider material combination rules apply to all contacts.

### Measurements and checks

`getArticulatedTrackState(world, track)` reports sprocket speed relative to the chassis, motor torque along the axle and mean belt speed. Speed averages the shoe COM velocities relative to the chassis projected onto each shoe's actual −Z tangent. It can differ from the commanded speed times the pitch radius, especially during acceleration and tooth engagement.

Pin `i` connects shoe `i` to its successor. Read its centre separation in metres, last world force in N and last world couple in N m from `result.pins[i]`. Forces act on the successor. Optional `pinBreakForce` removes the hinge after a step above that load. Its state then reports `connected: false`, the gap and zero reaction. `maxPinGap` includes connected pins only. Use `getJointReaction(world, track.idler.axle)` for bearing loads or the world's `postSolve` hook for tread impulses. A world snapshot includes the entire physical assembly and motor commands. Retain the returned handle lists for replay.

The assembly has a total mass of 47 kg including the chassis. Over 60 steps at 240 Hz with 25 solver sweeps it travelled 0.08479 m along +Z. Final sprocket speed was 1.99983 rad/s and measured belt speed was 0.51866 m/s. The largest pin gap was 1.08 mm. Tests sum the individual momenta of the chassis, wheels and shoes against gravity and the measured floor contact impulses. A separate frictionless bench check compares integrated belt travel with `np/(2π)` metres per radian of sprocket rotation.

The free axle check uses the same end rims, 0.6 m axle spacing, no road wheel, zero gravity and a 1 ms step. A −6 N m drive torque acts before tooth engagement. With axial inertia `I = wheelMass × rimRadius² / 2`, the predicted absolute spin is −0.08158700264 rad/s. PhysJS and an independent Chrono 10.0.0 run agree within 10⁻¹⁰ rad/s. The Chrono reference isolated the wheels and 20 kg chassis using `ChSystemNSC`, a rear `ChLinkMotorRotationTorque`, a front `ChLinkLockRevolute` and PSOR with 300 iterations and tolerance 10⁻¹². It omitted the shoe chain. Its chassis pitch rate was 0.001083 rad/s compared with 0.000989 rad/s with the belt in PhysJS. This comparison covers the unloaded drive inertia only.

### Numerical limits

These are single-pin links with simple rounded teeth, fixed axle positions and rigid rims. This model omits bushings, tensioners, spring-mounted bogies and automatic deformable-soil coupling. Pins can separate under load and shoes can lose engagement. Check `maxPinGap`, reduce the step and increase solver sweeps before interpreting a failure. Fast motion can skip tooth contact. Many contact points and coupled hinges make this model considerably more expensive than distributed belts. Use one representation per physical belt to avoid applying traction twice.
