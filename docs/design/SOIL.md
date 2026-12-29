# Deformable soil

`createSoil` builds a finite grid of vertical soil columns. Rectangular pads load them in compression and shear. Each column remembers permanent sinkage and its current shear displacement. The model combines Bekker pressure–sinkage, elastic unloading and Janosi–Hanamoto shear mobilization. It uses the same physical quantities as [Chrono's SCM material parameters](https://api.projectchrono.org/classchrono_1_1vehicle_1_1_s_c_m_terrain.html). The numerical treatment of contact is specific to PhysJS.

## Load and release a plate

The [example grid](../../examples/soil.json) covers 2 m by 2 m with an initially flat surface at Y = 0. Its illustrative parameters give a pressure of 1,000 Pa at 0.1 m depth under a 0.5 m wide plate. The total reaction on a 1 m long plate is 500 N. Removing it lets the soil recover 0.01 m elastically, leaving a 0.09 m rut.

```ts
import { readFileSync } from 'node:fs';
import { createSoil, stepSoil, soilSample } from '@danielsimonjr/physjs';

const options = JSON.parse(readFileSync('examples/soil.json', 'utf8'));
const soil = createSoil(options);
const plate = { center: [0, -0.1, 0], width: 0.5, length: 1 };
const [contact] = stepSoil(soil, [plate], 0.01);
console.log(contact?.normalForce, soilSample(soil, 0, 0)?.height);
stepSoil(soil, [], 0.01);
console.log(soilSample(soil, 0, 0)?.rut);
```

`stepSoil` advances terrain under prescribed horizontal footprints. Set each bottom `center` and `yaw` explicitly each step. Optional world `velocity` and `angularVelocity` supply material-point slip and damping rates. The solver leaves prescribed poses unchanged. Width spans X and length spans Z before yaw about +Y.

## Couple to a dynamic body

```ts
import { readFileSync } from 'node:fs';
import {
  createWorld, addBody, createSoil, previewSoil, applySoil, step
} from '@danielsimonjr/physjs';

const soil = createSoil(JSON.parse(readFileSync('examples/soil.json', 'utf8')));
const world = createWorld({ dims: 3, gravity: [0, -10, 0] });
const body = addBody(world, {
  type: 'dynamic', position: [0, 0.1, 0], mass: 50, inertia: [5, 5, 5]
});
const pads = [{ body, center: [0, -0.2, 0], width: 0.5, length: 1 }];
const dt = 0.01;
console.log(previewSoil(world, soil, pads, dt)[0]?.force);
applySoil(world, soil, pads, dt);
step(world, dt);
```

`applySoil` transforms each body's local bottom rectangle into the world. Optional local `velocity` adds tread motion to the rigid velocity at every loaded point. A negative local Z belt speed on a stationary, upright chassis mobilizes positive Z traction. Each result reports the loaded projected area, mean pressure, mean sinkage, normal force, world pressure centroid, total force and moment about the body origin. Integrated moments include the distribution of traction, so a spinning pad can have yaw resistance even with zero net horizontal force.

Submit every pad acting on one soil grid **in one batch per step**. This advances the soil clock, releases previously loaded cells absent from this batch and adds loads to dynamic bodies for the matching world step. The terrain advances even for an empty batch. `previewSoil` returns the same predicted loads without changing the soil, world accumulators or clocks. `applyTrackedVehicle` submits its own lower-run footprints when passed a soil grid. Avoid double loading those shoes.

## Coordinates and history

- `origin` contains minimum X, reference Y and minimum Z in m. `columns` run along X and `rows` along Z. `cellSize` is the side length in m. Optional `heights` are offsets from the reference Y, stored in row-major order with X varying fastest.
- `soilHeight(soil, x, z)` returns the current cell elevation. `soilSample` also returns a finite-difference surface normal, pressure, total sinkage, permanent rut and signed shear displacement in world axes. Both queries return `undefined` outside the grid. The upper X and Z limits are exclusive.
- Original elevation equals current height plus sinkage. The unloaded elevation equals original elevation minus rut. A column releases its elastic compression and clears shear displacement when contact ends.
- The contact normal is +Y because the columns act vertically. The sampled terrain normal describes the deformed surface and may differ from the reaction direction.

## Constitutive law

`soilPressure(soil, depth, width, rut = 0, verticalVelocity = 0)` takes positive depth d below the original elevation, current footprint width b and upward velocity vᵧ. All lengths use m and all pressures use Pa. Depths d ≤ rut give zero pressure. For deeper points the equations are

```text
p_yield = (bekkerKc / b + bekkerKphi) d^exponent
p_static = min(p_yield, elasticStiffness (d − rut))
p = max(0, p_static − damping vᵧ)
rut_next = max(rut, d − p_static / elasticStiffness)
```

For exponent n, the units of `bekkerKc` and `bekkerKphi` are Pa m^(1−n) and Pa m^(−n). Choose `elasticStiffness` in Pa/m to match the unloading branch. Optional `damping` in Pa s/m defaults to zero. The dashpot dissipates energy independently of permanent sinkage.

Horizontal material velocity integrated over contact gives signed displacement **j**. The resisting shear stress opposes **j** with magnitude

```text
(cohesion + p tan(frictionAngle)) (1 − exp(−|j| / shearLength))
```

Use cohesion in Pa, friction angle in radians and shear length in m. A stationary pad can retain previously mobilized traction. Reversing motion first unwinds the displacement. A cell carries no traction at zero compressive pressure.

## Discretization and validation

The solver clips projected pads to the grid, each cell and the unloaded surface. Pressure and slip are sampled at each clipped polygon's centroid. Overlapping footprints share the available area. Lower mean elevation in a cell has priority, with input order breaking ties. A cell stores the deepest sampled sinkage and rut together with area-weighted pressure and shear. Refine cells to resolve tilted pads, narrow shoes, terrain gradients and varying slip. Use short time steps relative to both the contact oscillation period and the time to cross one cell.

This model assumes homogeneous soil and vertical support. It omits lateral soil transport, berm formation, erosion, arbitrary collider contact and material mixing. Its history belongs to the soil grid and is separate from rigid-world snapshots. Calibrate parameters against plate and shear measurements before using it for a physical terrain.

Run `cd functions && bun test tests/soil.test.ts` to check nonlinear width scaling, elastic recovery, persistent ruts, shear saturation and reversal, overlap, partial cells, inclined-load convergence, torque and rigid-body momentum.

## Measured comparison with Chrono 10

[Captured samples](../../functions/tests/fixtures/scm-plate.json) and a [regression test](../../functions/tests/reference-soil.test.ts) cover a prescribed 0.5 m square plate. The material constants come from the [Chrono 10 HMMWV SCM benchmark](https://github.com/projectchrono/chrono/blob/10.0.0/src/tests/benchmark_tests/vehicle/btest_VEH_hmmwvSCM.cpp#L136-L144). This plate experiment isolates compression, elastic unloading, reloading and renewed plastic flow. No external engine is needed to run the regression.

### Protocol

The capture used the native C++ libraries and headers in the Linux x86-64 Project Chrono 10.0.0 package `py312h98ab86c_1198`. The fixture identifies the archive by SHA-256. Use GCC 14.2, C++17, Eigen 3.4.0 and one OpenMP thread. Start a fresh `ChSystemSMC` for each collision representation. Use Bullet collision, zero gravity, suggested envelope zero, suggested margin 0.001 m and a default `ChContactMaterialSMC`. Set one Chrono thread. Disable terrain visualization and bulldozing, enable SCM co-simulation mode and initialize a 2 m square flat patch with 0.02 m grid spacing. Chrono uses +Z up here. PhysJS maps elevation to +Y and places 101 by 101 cell centers from −1 to +1 m on each horizontal axis.

Use `SetSoilParameters(2e6, 0, 1.1, 0, 30, 0.01, 2e8, 3e4)` in Chrono. Convert the 30° friction angle to radians in PhysJS. Set the fixed plate's initial center to (0, 0, 0.06) m in Chrono. Before each 0.001 s step, set its center elevation to 0.05 m minus the commanded depth. Leave its velocity zero, so the damping term vanishes. Use the same terrain throughout the ten depths, in mm, of 5, 10, 20, 40, 80, 79.75, 79.6, 79.85, 81 and 100. Read `GetNodeInfo` at the origin, `GetContactForceBody` and `GetNumRayHits` immediately after each step. PhysJS sets the footprint bottom to the negative commanded depth and samples the same center location.

The two mesh cases use local corners A = (−0.25, −0.25), B = (−0.25, 0.25), C = (0.25, 0.25), D = (0.25, −0.25) m, all at local Z = −0.05 m. Add triangles ABC and ACD to a `ChTriangleMeshSoup` or `ChTriangleMeshConnected`. Attach a `ChCollisionShapeTriangleMesh` with static geometry enabled, convex hull disabled and zero swept radius. The box case uses `ChBodyEasyBox` of size 0.5 × 0.5 × 0.1 m and density 1,000 kg/m³ with collision enabled and visualization disabled.

### Results

The table shows maximum absolute differences over the ten prescribed depths, rounded up. Relative force error uses each Chrono force as its denominator.

| Chrono collision geometry | Center pressure (Pa) | Permanent center sinkage (m) | Total normal force (N) | Relative force error |
| --- | ---: | ---: | ---: | ---: |
| Triangle soup | 3.95 | 2.03e−8 | 0.987 | 0.00419% |
| Connected mesh | 3.81 | 1.63e−8 | 9,550 | 68.2% |
| Box | 5.43 | 2.03e−8 | 6,446 | 20.5% |

The triangle soup produced uniform elevations at all 625 loaded nodes. Repeating that native run gave identical samples. With the connected mesh at a commanded 5 mm depth, Chrono returned roughly 5 mm sinkage at the center but up to 14.88 mm elsewhere. The box registered between 625 and 725 ray hits over the cycle. PhysJS clips the ideal rectangle directly. These geometric differences make the integrated load sensitive to the Chrono collision representation even though all three runs gave similar center pressure. The test checks center quantities in all three cases and total normal force only for the uniformly loaded triangle soup.

Run `cd functions && bun test tests/reference-soil.test.ts`. These measurements do not establish agreement for moving treads, nonzero damping, cohesion-dependent width effects, shear reversal or bulldozing.
