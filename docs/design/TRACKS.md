# Tracked vehicles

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

## Scope

This model resolves the motion of the belt and a distributed contact load. It omits individual shoe inertia, pin forces, derailment, impacts on the return run, and drivetrain reaction torque on the chassis. Rigid-ground sampling uses the centreline of each shoe. Soil sampling assumes a +Y vertical grid. The centre-based suspension estimate can differ from the integrated footprint response near steps or grid boundaries. Add ordinary chassis colliders for body impacts. Reduce the step and refine the shoe count and soil grid to check convergence.
