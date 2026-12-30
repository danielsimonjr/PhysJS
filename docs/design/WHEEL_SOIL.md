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

In soil-only mode the soil supplies both support and traction. Rigid-road queries, TMeasy bristle forces, rolling resistance and tire damping are inactive on this path. The controller clears unused bristle history. `contact` and `tire` are absent. Soil dissipation, including the fore-aft shift of the pressure center in a rut, contributes through the full moment. A rigid collider under the terrain can still interact with other physical world shapes.

## Shear and prescribed hubs

The wheel law accumulates the horizontal sliding distance `j` and opposes the current slip direction. During a stop the stored distance remains and tangential force vanishes. Wheel contact uses the entering node height for velocity and moment, and the new tread height for pressure. Other existing footprint types retain signed vector shear.

Set `VehicleOptions.soilShear` for a common tread, or `shear` on individual `SoilWheel`, rectangular or collider footprints. The alternate interface has `areaRatio` in [0,1], `cohesion` in Pa, `frictionAngle` in radians below π/2 and positive `shearLength` in metres. For each law compute

```text
tau = (cohesion + pressure * tan(frictionAngle)) * (1 - exp(-j / shearLength))
mixed = (1 - areaRatio) * tau_soil + areaRatio * tau_interface
```

Zero area ratio gives the original soil law. At zero pressure the traction vanishes.

For a prescribed rig call `previewSoilWheels(soil, wheels, dt)` or `stepSoilWheels(soil, wheels, dt)`. Each `SoilWheel` supplies world `center`, `axis`, `radius`, full `width`, optional world `velocity` and total `angularVelocity`. The caller supplies the pose at each sample. Preview leaves the grid untouched. The step accepts an optional fourth argument, a read-only validator that can throw to reject the computed batch before terrain updates. Passing an empty batch releases the contacts.

## Crossing from soil to pavement

The [mixed-terrain example](../../examples/vehicle-mixed.json) has a physical steering rack and a box with its top flush with the original soil surface. To enable simultaneous support, set `mixedTerrain: true`, `tireContact: 'envelope'`, `tireIntegration: 'explicit'` and `treadStrips` between 1 and 64. These settings require physical suspension and a TMeasy model with a width. Pass the named soil grid on every step, including when all wheels are on pavement, to release unloaded soil cells.

```ts
import { readFileSync } from 'node:fs';
import { applyVehicle, loadScenario, step } from '@danielsimonjr/physjs';

const scene = loadScenario(readFileSync('examples/vehicle-mixed.json', 'utf8'), 'json');
const c = scene.controllers.get('controller');
if (c?.type !== 'wheeled') throw new Error('Missing vehicle');
const { soil } = scene.soils.get('bed')!;
for (let j = 1; j <= 480; j++) {
  const input = j <= 300
    ? { gear: 'auto' as const, throttle: 0.8, steering: 0.04, brake: 0 }
    : { gear: 0, throttle: 0, steering: -0.05, brake: 0.65 };
  const { wheels } = applyVehicle(scene.world, c.vehicle, input, 0.001, soil);
  step(scene.world, 0.001);
  if (j === 30 || j === 350) {
    console.log(wheels.map(w => [w.soil?.normalForce, w.contact?.normalLoad, w.combined?.force]));
  }
}
```

Each wheel uses one set of solid road candidates. It excludes the chassis, vehicle suspension, steering and sensors. At each sample the highest upward-facing rigid surface wins when it reaches or exceeds the **unloaded** soil elevation, including a tie within roundoff. Outside the grid a road may still provide support. A pavement sample hides the soil column at that location. Deeper pavement stays buried until permanent sinkage or soil transport exposes it. Elastic compression alone must not alternate the support on successive steps. Read the reference level with `soilUnloadedHeight(soil, x, z)`. A prescribed `SoilWheel` can supply its own read-only `covered(x, z)` predicate to skip occupied samples.

Each loaded strip uses its own road velocity, surface material and TMeasy history. Unloaded strips clear their bristles. If the projected force point misses a partial road, 28 bisection iterations find a supported point along the segment from the deepest road ray toward the projection. This keeps the reaction on a real supporting collider. Dynamic road bodies receive the opposite force and couple. The uncovered parts of the wheel load the grid through the cylinder model.

- `contact`, `tire` and `tread` describe the rigid-road contribution. `soil` and `soilTorque` describe the soil contribution.
- `combined.force` and `combined.moment` give the sum in world axes about the hub. The physical rack receives the combined kingpin moment.
- `combined.axleTorque` adds the soil moment along the spindle to the strip spin torque. TMeasy uses an effective rolling radius. This torque can differ from the axle projection of `combined.moment`. Drive, brake and spin inertia are each applied once.
- With `mixedTerrain` off, passing soil still gives the soil-only path. With no grid argument the controller uses its ordinary road model.

The 480 ms drive entered mixed contact at step 14 on the front axle and steps 334 and 337 at the rear. Each wheel shared support for 25 or 26 consecutive steps. The peak vertical load was 2,586 N per wheel and the deepest permanent rut reached 49.74 mm. The largest component of the total linear momentum residual was below 3.6 × 10⁻¹¹ N s, including the chassis, steering rack, hubs, gravity and both terrain reactions. The JSON and YAML runs matched on TypeScript and WASM after restoring checkpoints during both axle transitions.

### What the mixed comparison measures

The [76 measured states](../../functions/tests/fixtures/chrono-mixed-terrain.csv) compose two independent native Chrono 10.0.0 controls at one prescribed hub. One uses `SCMTerrain.SetBoundary` and a 1,024-sector tire mesh. The other uses a bank of six native `ChTMeasyTire` envelope elements on the pavement side. Each element has one sixth of the tread width, carries one sixth of its calculated force and couple, and has independent slip history. The total is an experimental sum. Chrono's standard vehicle driver did not produce a mixed tire result or the free-vehicle trajectory above.

The level boundary is 3 mm from the origin. The rig uses a 320 mm radius, 195 mm width, 307 mm hub height, 20 mm soil spacing and 1 ms steps. Samples cover seven lateral offsets at three signed cambers, a forward crossing at 4 m/s and an inclined wheel returning to soil at −2 m/s laterally. A speed change from 18 to 8 rad/s reverses the slip on both surfaces. Across the measurements, maximum absolute component differences were below 1.4 × 10⁻¹² N for road force, 0.157 N for combined force and 0.0123 N m for combined spin torque.

**Hub moments depend on where the force acts.** The probe supplies Chrono with a terrain height 100 mm lower beyond the pavement so unsupported rays contribute no road overlap. When a strip straddles the lip, the native envelope model can project its resultant onto that lower surface. The unadjusted hub moment differed by up to 123.5 N m. The fixture retains that result. Its final three columns independently transfer each native road force to the nearest point on the upper half-plane while preserving the free couple. Against that geometric control the maximum road moment difference was below 4.5 × 10⁻⁸ N m and the combined moment difference below 0.0168 N m.

The road envelope uses strip midpoints and 101 profile rays per strip. Soil uses separate grid quadrature. A narrow shoulder can fall between strips, and a sharply moving edge can produce discrete load changes. Refine both samplings and the time step for convergence. The TMeasy road model requires an upright chassis and a nonvertical axle. The model treats each support locally. It omits lateral carcass coupling, contact against a vertical curb face, and motion or compaction of the grid by the road body itself.

## Independent soil-only checks

The [native measurements](../../functions/tests/fixtures/chrono-soil-wheels.csv) use Chrono 10.0.0 Vehicle SCMTerrain in co-simulation mode. Bullet rays intersect four 1,024-sector closed triangle meshes with radius 0.32 m and width 0.195 m. The hub velocities are prescribed. Map Chrono Y, Z, X to PhysJS X, Y, Z. Grid nodes are aligned to the wheel spacing of 0.96 by 1.44 m. The soil uses Kphi = 2 × 10⁶, Kc = 0, exponent 1.1 and unloading stiffness 2 × 10⁸ Pa/m. Cohesion, friction angle and shear length are 350 Pa, 30°, 10 mm for soil and 600 Pa, 18°, 18 mm for the interface. Damping and bulldozing are off. All samples use 1 ms steps.

| Control | Setup | Maximum absolute component differences |
| --- | --- | --- |
| Stationary | 25 mm penetration, 40, 20 and 10 mm grids | 0.085 N and 0.000035 N m |
| Prescribed slip | Fixed centers, 1.4 m/s surface translation, signed toe and camber, speeds 8, 8, 1.5 and −2 rad/s, 24 ms, all three grids with and without interface mixing | 0.381 N and 0.074 N m |
| Moving and reversing slip | Centers travel at 1.4 m/s on the 20 mm grid, speeds change to 1.5, 1.5, 9 and 9 rad/s at step 37 of 80 | 1.24 N and 0.069 N m |

Across 172 wheel samples the largest center pressure and rut differences were below 302 Pa and 1.50 µm. For the first moving hub, Chrono's forward force changed from +179.37 to −200.14 N at the reversal. Small intersection errors are amplified by the unloading stiffness. [Public tests](../../functions/tests/vehicle-soil.test.ts) cover short subsets, an analytical cylinder load, overlap, shear reversal, impulses, steering, rollback and replay.

The native measurements isolate terrain contact with controlled kinematics. They do not establish matching full-vehicle trajectories. Soil uses vertical columns with one history per cell. Subcell samples share that history, so refine the actual grid for rut evolution. The explicit terrain and spin exchange requires a time step small relative to the wheel and soil response. This model omits a deformable tire carcass, detailed tread blocks, moving soil grids, and gyroscopic effects of a changing spin axis.
