# Driving on deformable soil

Pass a [soil grid](SOIL.md) as the fifth argument of `applyVehicle` to load it with four rotating, finite-width treads. This path requires [physical suspension](VEHICLE.md), wheel inertia and a TMeasy configuration with a positive `width`. Omit the grid to keep the ordinary rigid-road controller.

## Drive, brake and restart

The [example](../../examples/vehicle-soil.json) supplies a free chassis, four suspended hubs, signed cambers, a [mapped engine](POWERTRAIN.md) with a physical clutch and two soil layers. Its named `bed` has an empty `loads` array because all four wheels arrive in one controller call.

```ts
import { readFileSync } from 'node:fs';
import {
  applyVehicle, loadScenario, restoreScenario, snapshotScenario, step,
} from '@danielsimonjr/physjs';

const dt = 0.001;
let scene = loadScenario(readFileSync('examples/vehicle-soil.json', 'utf8'), 'json');
for (let i = 0; i < 120; i++) {
  if (i === 60) scene = restoreScenario(snapshotScenario(scene));
  const controller = scene.controllers.get('controller');
  if (controller?.type !== 'wheeled') throw new Error('Missing wheeled vehicle');
  const { soil } = scene.soils.get('bed')!;
  const input = i < 80
    ? { gear: 'auto' as const, throttle: 0.8, steering: 0.4, brake: 0 }
    : { gear: 0, throttle: 0, steering: -0.12, brake: 0.65 };
  const report = applyVehicle(scene.world, controller.vehicle, input, dt, soil);
  step(scene.world, dt);
  if (i === 119) console.log(report.wheels.map(w => [w.soil?.normalForce, w.soilTorque]));
}
```

Advance each grid exactly once per world step. Calling another soil step on the same grid would unload missing footprints and advance its clock again. Use a single vehicle per grid with this controller. The same scenario data works in YAML. A scenario checkpoint includes the named grid, suspension, wheel angles and speeds, and transmission state. Resolve the bindings again after a restore.

The example produced a 1,668 N peak wheel load and 40.88 mm maximum permanent rut in 120 ms. Including gravity and all four contact forces, the largest component of the linear momentum residual was below 6 × 10⁻¹² N s. TypeScript and WASM runs with the same inputs and a checkpoint at 60 ms gave identical reports and final snapshots.

## Contact, spin and steering

Each tire is a closed, rigid circular cylinder. The sampler intersects vertical lines with its side and both end disks, including when an axle approaches vertical. It uses the lowest intersection per subcell across all wheels. `samplesPerAxis` controls quadrature from 1 to 8. The column law uses the actual penetration, material palette, depth layers, elastic unloading, permanent ruts and optional bulldozing. A nonzero cohesive Bekker coefficient uses the connected contact patch width.

The velocity at the entering soil node is hub velocity plus total angular velocity crossed with the hub-to-node arm. Total angular velocity includes carrier rotation and signed wheel speed along the axle. Steering follows the actual upright on a physical rack or the commanded Ackermann angle on a guided front axle. Camber tilts the axle toward +Y for a positive value on either side. Each wheel reports `soil` with world force, moment about the hub, pressure centroid and load statistics. An unloaded wheel returns zero load. `soilTorque` is the signed projection of this moment on the positive spin axis.

Soil torque, drive and service brake act on the spin inertia. The hub receives the force and the remaining moment after subtracting the wheel's spin momentum change divided by the step. A physical flywheel reacts on the chassis separately. The rack reports the ground moment about each kingpin in `roadSteeringTorque`. All four contact responses and pending loads are checked before wheel and terrain state commit. A later failure of the world step requires restoring the whole scenario.

The soil supplies both support and traction. Rigid-road queries, TMeasy bristle forces, rolling resistance and tire damping are inactive on this path. The controller clears unused bristle history. `contact` and `tire` are absent. Soil dissipation, including the fore-aft shift of the pressure center in a rut, contributes through the full moment. A rigid collider under the terrain can still interact with other physical world shapes.

## Shear and prescribed hubs

The wheel law accumulates the horizontal sliding distance `j` and opposes the current slip direction. During a stop the stored distance remains and tangential force vanishes. Wheel contact uses the entering node height for velocity and moment, and the new tread height for pressure. Other existing footprint types retain signed vector shear.

Set `VehicleOptions.soilShear` for a common tread, or `shear` on individual `SoilWheel`, rectangular or collider footprints. The alternate interface has `areaRatio` in [0,1], `cohesion` in Pa, `frictionAngle` in radians below π/2 and positive `shearLength` in metres. For each law compute

```text
tau = (cohesion + pressure * tan(frictionAngle)) * (1 - exp(-j / shearLength))
mixed = (1 - areaRatio) * tau_soil + areaRatio * tau_interface
```

Zero area ratio gives the original soil law. At zero pressure the traction vanishes.

For a prescribed rig call `previewSoilWheels(soil, wheels, dt)` or `stepSoilWheels(soil, wheels, dt)`. Each `SoilWheel` supplies world `center`, `axis`, `radius`, full `width`, optional world `velocity` and total `angularVelocity`. The caller supplies the pose at each sample. Preview leaves the grid untouched. The step accepts an optional fourth argument, a read-only validator that can throw to reject the computed batch before terrain updates. Passing an empty batch releases the contacts.

## Independent checks

The [native measurements](../../functions/tests/fixtures/chrono-soil-wheels.csv) use Chrono 10.0.0 Vehicle SCMTerrain in co-simulation mode. Bullet rays intersect four 1,024-sector closed triangle meshes with radius 0.32 m and width 0.195 m. The hub velocities are prescribed. Map Chrono Y, Z, X to PhysJS X, Y, Z. Grid nodes are aligned to the wheel spacing of 0.96 by 1.44 m. The soil uses Kphi = 2 × 10⁶, Kc = 0, exponent 1.1 and unloading stiffness 2 × 10⁸ Pa/m. Cohesion, friction angle and shear length are 350 Pa, 30°, 10 mm for soil and 600 Pa, 18°, 18 mm for the interface. Damping and bulldozing are off. All samples use 1 ms steps.

| Control | Setup | Maximum absolute component differences |
| --- | --- | --- |
| Stationary | 25 mm penetration, 40, 20 and 10 mm grids | 0.085 N and 0.000035 N m |
| Prescribed slip | Fixed centers, 1.4 m/s surface translation, signed toe and camber, speeds 8, 8, 1.5 and −2 rad/s, 24 ms, all three grids with and without interface mixing | 0.381 N and 0.074 N m |
| Moving and reversing slip | Centers travel at 1.4 m/s on the 20 mm grid, speeds change to 1.5, 1.5, 9 and 9 rad/s at step 37 of 80 | 1.24 N and 0.069 N m |

Across 172 wheel samples the largest center pressure and rut differences were below 302 Pa and 1.50 µm. For the first moving hub, Chrono's forward force changed from +179.37 to −200.14 N at the reversal. Small intersection errors are amplified by the unloading stiffness. [Public tests](../../functions/tests/vehicle-soil.test.ts) cover short subsets, an analytical cylinder load, overlap, shear reversal, impulses, steering, rollback and replay.

The native measurements isolate terrain contact with controlled kinematics. They do not establish matching full-vehicle trajectories. Soil uses vertical columns with one history per cell. Subcell samples share that history, so refine the actual grid for rut evolution. The explicit terrain and spin exchange requires a time step small relative to the wheel and soil response. This model omits a deformable tire carcass, detailed tread blocks, moving terrain, simultaneous mixed road and soil support, and gyroscopic effects of a changing spin axis.
