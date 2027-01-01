# Deformable soil

`createSoil` builds a finite grid of vertical soil columns. Rectangular pads and the undersides of solid colliders load them in compression and shear. Each column remembers permanent sinkage and its current shear displacement. The model combines Bekker pressure–sinkage, elastic unloading and Janosi–Hanamoto shear mobilization. It uses the same physical quantities as [Chrono's SCM material parameters](https://api.projectchrono.org/classchrono_1_1vehicle_1_1_s_c_m_terrain.html). The numerical treatment of contact is specific to PhysJS.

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

## Collider footprints

Use `colliders: 'all'` to probe the current geometry attached to a body, including new colliders after an edit. A list of distinct handles selects particular parts. Every selected handle must be live and belong to the body. Sensors and disabled colliders are ignored. Select finite shapes only. A static or kinematic tool deforms the soil without receiving a force. For dynamic bodies `applySoil` adds the resultant force and torque about the center of mass. Contact includes point velocity from spin and an optional additional body-local tread `velocity`.

```ts
const loads = [{ body, colliders: 'all' as const }];
const trial = previewSoil(world, soil, loads, dt);
const [reaction] = applySoil(world, soil, loads, dt);
step(world, dt);
```

Use `samplesPerAxis` from 1 to 8 on the soil. The default sends one upward ray through each cell center. Setting 2 gives four equally weighted probes per cell. Each ray keeps the lowest geometric hit across the batch, ignoring contact skins. Triangle patches use projected edge tests to include shared edges. For mixtures of rectangles and sampled surfaces, each sample represents a horizontal square and participates in the same clipping and overlap rule as a pad. History is still one value per cell. Features narrower than the probe spacing can be missed. Use smaller cells for better history resolution.

For collider loads with no explicit `width`, PhysJS groups four-connected loaded samples of each entry. A patch with convex hull area A and perimeter P has effective Bekker width 2A/P. As in Chrono SCM, hull areas below 10⁻⁶ m² omit the cohesive modulus. PhysJS groups penetrating samples, while Chrono can include ray hits above the surface. Specify a positive `width` in metres to override the estimate. `validateSoilLoads` checks body and shape references without probing or changing the bed.

The [rolling ball](../../examples/soil-roller.yaml) uses a 0.25 m sphere and 25 mm cells. Run `node examples/soil-roller.mjs` after building. It restores the terrain and body at 0.2 s, then compares TypeScript and WASM checkpoints at 0.4 s.

## Spatially varying soil

A bed can contain several materials. For a horizontal map set both `materials` and `materialIndices` in `SoilOptions`. Each entry of `materials` overrides any subset of the eight material parameters on the bed. The remaining values come from the bed itself. The eight fields are `bekkerKc`, `bekkerKphi`, `exponent`, `elasticStiffness`, `damping`, `cohesion`, `frictionAngle` and `shearLength`. The fully resolved values must pass the same checks as the base soil.

Use one integer in `materialIndices` for every cell in row-major order with X varying fastest. Zero selects the base soil, 1 selects the first override and so on. For example, this bed is stiffer on the right.

```ts
import { createSoil, soilPressure, soilSample } from '@danielsimonjr/physjs';

const soil = createSoil({
  origin: [-0.5, 0, -0.5], columns: 4, rows: 4, cellSize: 0.25,
  bekkerKc: 0, bekkerKphi: 10000, exponent: 1,
  cohesion: 0, frictionAngle: 0.3, shearLength: 0.01,
  elasticStiffness: 100000, damping: 500,
  materials: [{ bekkerKc: 7500, frictionAngle: 0.5 }],
  materialIndices: Array.from({ length: 16 }, (_, k) => Number(k % 4 >= 2)),
});
const cell = soilSample(soil, 0.25, 0)!;
console.log(soil.materials[cell.materialIndex]);
console.log(soilPressure(soil, 0.05, 0.375, cell.rut, 0, cell.materialIndex));
```

The palette and index map are copied and frozen at creation. `soil.materials[0]` always contains the resolved base properties. For a continuous spatial function, sample the desired parameters at cell centers and store their indices in the map. Without vertical layers the material is uniform through each column and across all of its collider subsamples. The map is fixed in space. Displaced soil changes elevations without transporting material identities.

A footprint can span different materials. Pressure, damping, plastic sinkage and shear use each cell's own properties. All cells on a connected collider patch share its geometric Bekker width, even if only some cells have nonzero `bekkerKc`. For a tracked vehicle the series suspension estimate uses the material at the shoe center. The final force and moment integrate the clipped footprint across all contacted cells.

Run `node examples/soil-split.mjs` after building. The [example scenario](../../examples/soil-split.yaml) places a 1 m square plate at 0.05 m penetration on the bed above. The 4 × 4 probe centers form a 0.75 m square, giving a width of 0.375 m. The two sides develop 500 and 1,500 Pa. The 1,000 N resultant acts at X = 0.125 m and produces a 125 N m roll moment. JSON and YAML scenarios and named soil or tracked controller checkpoints retain the material map with the grid history.

## Vertical material layers

Use `layers` to vary the material down a column. Each boundary has a strictly increasing positive `depth` in metres below that cell's reference elevation and either one `materialIndex` or a row-major `materialIndices` map. All layers share the same palette. The surface defaults to index 0 unless a top-level `materialIndices` map selects a different material. The lower material starts exactly at the boundary and the last layer extends indefinitely.

```ts
import { createSoil, soilMaterialIndex, soilPressureAt, stepSoil } from '@danielsimonjr/physjs';

const bed = createSoil({
  origin: [-1, 0, -1], columns: 1, rows: 1, cellSize: 2,
  bekkerKc: 0, bekkerKphi: 10000, exponent: 1, elasticStiffness: 100000,
  cohesion: 0, frictionAngle: 0, shearLength: 0.01,
  materials: [{ bekkerKphi: 30000, elasticStiffness: 200000 }],
  layers: [{ depth: 0.1, materialIndex: 1 }],
});
console.log(soilMaterialIndex(bed, 0, 0, 0.101)); // 1
console.log(soilPressureAt(bed, 0, 0, 0.101, 1)); // 1030 Pa
stepSoil(bed, [{ center: [0, -0.101, 0], width: 1, length: 1 }], 0.001);
console.log(soilPressureAt(bed, 0, 0, 0.099, 1)); // 730 Pa during unloading
```

`soilMaterialIndex(soil, x, z, depth?)` queries the palette at a nonnegative depth. Omit depth to sample the deformed surface, also available as `soilSample(soil, x, z)?.materialIndex`. A loaded cell uses its deepest sampled sinkage. After release it uses the permanent rut. `soilPressureAt(soil, x, z, depth, width, verticalVelocity = 0)` evaluates the profile using that cell's current rut and leaves history unchanged. Both functions return `undefined` outside the bed. Use `soilPressure` for the homogeneous calibration curve of one palette entry.

### Choosing the response

- `layerResponse: 'integrated'` is the default. Each layer contributes the change in its Bekker pressure curve between the top and bottom of its penetrated interval. This keeps static resistance continuous as the tool reaches a stiffer or softer layer. For an interval from a to b with width w and exponent n the contribution is `(Kc / w + Kphi) (b^n − a^n)`. To calculate trial elastic pressure, sum each unloading stiffness multiplied by the thickness compressed between the old rut and the tool. Static pressure is the lesser of the two totals. When the yield pressure is lower, recover that pressure elastically from the tool upward, crossing boundaries as needed to locate the new rut.
- `layerResponse: 'local'` applies the material at the tool's current depth to the full penetration and elastic displacement. This reproduces a common depth-dependent SCM callback for the measured plate history below. Its pressure can jump across an interface. The integrated law is generally easier to use with a suspension that must find a continuous load balance.

In the code above, 100 mm of topsoil contributes 1,000 Pa and 1 mm of the deeper layer adds 30 Pa. Elastic release recovers 200 Pa in the bottom millimetre and 830 Pa in the next 8.3 mm, leaving a 91.7 mm rut. Retraction to 99 mm leaves 7.3 mm of compression in the upper material and produces 730 Pa.

Damping, cohesion, friction and shear length come from the material touching each sample. Damping can introduce a pressure jump at an interface even with integrated static loading. Each cell retains one rut and one shear displacement across all layers. Boundaries move with the reference elevation when bulldozing changes a cell. This assumes the same stack below any deposited soil and omits mixing, excavation of distinct strata and lateral transfer of material identity.

For layered beds, tilted rectangular pads are clipped at each boundary. Three symmetric points per triangle integrate force and moment exactly when pressure is affine in each piece. Nonlinear pressure and slip still require adequate grid resolution. Each collider ray selects its own layer. Tracked suspension samples the full depth profile at the shoe center during the series spring solve.

Run `node examples/soil-layers.mjs` after building. The [layered scenario](../../examples/soil-layers.yaml) combines two uniform strata and a horizontally split subsoil. A one-square-metre plate at 50 mm depth experiences 700 Pa on the left, 1,300 Pa on the right, 1,000 N total normal force and 75 N m of roll moment. Unloading exposes different materials at 43 and 37 mm permanent sinkage. Named soil and tracked-controller checkpoints preserve the layered definition and the column history.

## Displaced soil and erosion

Enable `bulldozing` in the soil options to form ridges around compressed regions. This example transfers 60% of each new increment of permanent compaction and relaxes slopes toward 30°.

```yaml
bulldozing:
  flowFactor: 0.6
  erosionAngle: 0.5235987755982988
  iterations: 3
  rings: 5
```

Each four-connected pressured region deposits material equally on free neighbors along its perimeter. `flowFactor` is a nonnegative volume ratio. One preserves the displaced volume and values above one model expansion. A completely covered finite bed has nowhere to deposit material. Edges cannot pass material off-grid. The volume calculation uses the cell's maximum permanent sinkage over its entire area, which can overestimate displacement for small tools.

The optional `iterations` defaults to 3, and zero leaves a sharp ridge. `rings` defaults to 10 and counts additional layers of free cells around this perimeter. Each sweep exchanges 7/32 of the excess height across each edge above the slope limit, in equal and opposite increments. This matches the isolated edge effect of two directed transfers of 1/8 of the current excess. Simultaneous transfers preserve symmetry. Neighbor visitation order, loaded cell exclusions and the finite domain differ from Chrono. Smoothing acts while the tool loads the ground.

## Coordinates and history

- `origin` contains minimum X, reference Y and minimum Z in m. `columns` run along X and `rows` along Z. `cellSize` is the side length in m. Optional `heights` are offsets from the reference Y, stored in row-major order with X varying fastest.
- `soilHeight(soil, x, z)` returns the current cell elevation. `soilSample` also returns a finite-difference surface normal, pressure, total sinkage, permanent rut and signed shear displacement in world axes. Both queries return `undefined` outside the grid. The upper X and Z limits are exclusive.
- Reference elevation (`rest`) equals current height plus sinkage and includes any deposited or eroded material. The unloaded elevation equals reference elevation minus rut. A column releases its elastic compression and clears shear displacement when contact ends.
- The contact normal is +Y because the columns act vertically. The sampled terrain normal describes the deformed surface and may differ from the reaction direction.

## Constitutive law

`soilPressure(soil, depth, width, rut = 0, verticalVelocity = 0, materialIndex = 0)` takes positive depth d below the original elevation, current footprint width b and upward velocity vᵧ. All lengths use m and all pressures use Pa. Depths d ≤ rut give zero pressure. For deeper points the equations are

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

The solver clips projected pads to the grid, each cell and the unloaded surface. For a single material through the column, pressure and slip are sampled at each clipped polygon's centroid. Overlapping footprints share the available area. Lower mean elevation in a cell has priority, with input order breaking ties. A cell stores the deepest sampled sinkage and rut together with area-weighted pressure and shear. Refine cells to resolve tilted pads, narrow shoes, terrain gradients and varying slip. Use short time steps relative to both the contact oscillation period and the time to cross one cell.

Each column assumes vertical support. The columns do not simulate overhangs or impose a full 3D soil stress tensor. Save a [named soil checkpoint](SCENARIOS.md#named-soil-beds) to preserve the terrain alongside the rigid world. A world-only snapshot omits terrain history. Calibrate parameters against plate and shear measurements before using it for a physical terrain.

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

Run `cd functions && bun test tests/reference-soil.test.ts`. These uniform plate measurements cover static compression and recovery. The experiments below also exercise damping, shear, width and bulldozing.

## Collider and bulldozing comparisons

The [geometry regression](../../functions/tests/soil-geometry.test.ts) uses [native samples](../../functions/tests/fixtures/scm-geometry.json) from the same build, grid and system as the plate experiment above. Each experiment starts with a fresh bed. PhysJS uses one vertical probe per cell.

| Probe | Center pressure difference | Center permanent sinkage difference | Integrated force difference | Maximum relative force difference |
| --- | ---: | ---: | ---: | ---: |
| Sphere primitive | 3.09 Pa | 2.82 × 10⁻⁸ m | 1,214 N | 52.19% |
| Triangulated spherical cap | 10.51 Pa | 3.79 × 10⁻⁸ m | 0.124 N | 0.0145% |
| Plate with displaced soil | 1.70 Pa | 2.03 × 10⁻⁸ m | 0.425 N | 0.00657% |

These are maximum absolute differences rounded up. For the sphere repeat the ten plate depths with a 0.25 m radius `ChBodyEasySphere`, density 1,000 kg/m³ and center height 0.25 m minus the depth. During unloading to 79.6 mm the analytic sphere produces 883.36 N while the Chrono Bullet sphere reports 1,847.38 N. The models have a significant discrepancy on this primitive. A separate [integral check](../../functions/tests/soil-coupling.test.ts) verifies the ideal sphere against the pressure integrated over concentric rings at 110 mm depth on fresh soil.

### Diagnosing the sphere force error

An independent [PyChrono ray capture](../../functions/tests/fixtures/scm-sphere-rays.json) isolates the geometry. Use the system, sphere and ten commands above, without creating an SCM terrain. After each fixed-body step, call `GetCollisionSystem().RayHit` in `pychrono.core` at horizontal locations (0.02 i, 0.02 j) m for integers −12 through 12. Use the [SCM 10 ray offsets](https://github.com/projectchrono/chrono/blob/10.0.0/src/chrono_vehicle/terrain/SCMTerrain.cpp#L1258-L1259) from 0.4 m below each node to 0.1 m above it. Each node starts at zero elevation. Update its ray reference to the previous accepted hit height when penetration exceeds permanent sinkage. Retain the reference if the node unloads fully. Record all hit depths below zero, including those too shallow to carry pressure. Reflected coordinates gave identical depths. The fixture stores the positive quadrant, includes both axes and marks absent depths with zero.

The [replay test](../../functions/tests/soil-geometry.test.ts) drives the PhysJS soil columns with those measured depths and with ideal sphere depths in two independent runs. Small centered pads avoid accidental overlap. Since Kc is zero, width drops out. Integrate the resulting pressures over 0.0004 m² per probe with reflection weights. Over all ten commands the replay agrees within 10⁻⁷ N with each corresponding engine's force.

| Depth | Bullet rays, loaded nodes | Replayed Bullet force | Ideal sphere, loaded nodes | Ideal force |
| ---: | ---: | ---: | ---: | ---: |
| 80 mm | 277 | 6,872.548 N | 261 | 6,663.242 N |
| 79.75 mm | 173 | 3,645.396 N | 161 | 2,431.459 N |
| 79.6 mm | 129 | 1,847.379 N | 97 | 883.360 N |

The 52.19% relative discrepancy at 79.6 mm originates in the ray intersections for this benchmark. At X = 80 mm on the centerline the Bullet hit depth was 70.4574 mm. The ideal sphere gives 66.4544 mm. Even a 0.1 mm change in elastic compression changes the local trial pressure by 20,000 Pa. Holding the ray references at zero throughout the Bullet replay changes the 79.6 mm result to 1,017.775 N. This control shows the sensitivity to ray placement. PhysJS retains its analytical sphere intersections.

### Triangles and displaced soil

For the spherical cap substitute a static triangle soup with lower surface height −√(0.25² − x² − y²) in local Chrono coordinates. Sample the horizontal coordinates from −0.23 to 0.23 m at 0.02 m spacing. Retain squares whose four corners are inside the disk and split each as for the original plate. The two engines agree more closely on the same triangle geometry.

For the plate set Kc to 50,000 and enable bulldozing with `SetBulldozingParameters(30, 0.6, iterations, 5)`. Use the triangle soup and depths of 5, 10, 20, 19.96, 19.98 and 30 mm. Compare surface heights at X = 0.26 through 0.36 m in steps of 0.02 m on the horizontal centerline. Maximum absolute differences were 0.000076 mm without erosion and 1.50 mm after three sweeps per step. The measurements cover one material and prescribed motion at zero velocity.

## Spatial material comparison with Chrono 10

The [two-material capture](../../functions/tests/fixtures/scm-materials.json) uses the native C++ triangle-soup plate protocol above. At every prescribed position, set the fixed plate's velocity independently to (0.5, 0, −0.01) m/s before the step. This isolates the shear and damping terms while keeping the same horizontal footprint. In PhysJS use a velocity-driven kinematic plate with velocity (0.5, −0.01, 0) and the same commanded positions.

Register `SCMTerrain::SoilParametersCallback` and set its eight outputs according to local X. Select the same values by cell in PhysJS. Use radians in PhysJS for the tabulated angles.

| X region | Kphi | Kc | Exponent | Cohesion | Friction | Shear length | Elastic stiffness | Damping |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| X < 0.01 m | 2,000,000 | 0 | 1.1 | 0 Pa | 30° | 0.01 m | 2 × 10⁸ Pa/m | 30,000 Pa s/m |
| X ≥ 0.01 m | 800,000 | 48,000 | 1 | 1,200 Pa | 18° | 0.004 m | 8 × 10⁷ Pa/m | 6,000 Pa s/m |

The 625 contact nodes form one connected patch, with 325 nodes on the left and 300 on the right. Their center hull gives a width of 0.24 m. Across all ten steps, the maximum absolute difference was 0.703 N in normal load and 0.137 N in horizontal force, rounded up. At X = −0.1 and +0.1 m on the centerline the maximum pressure differences were 3.95 and 1.58 Pa respectively. Permanent sinkage differed by at most 2.03 × 10⁻⁸ m.

## Inter-layer mixing and spoil composition transport

Enable `layerMixing` on `SoilOptions` (`{ shearMixingFactor?, initialDepth?, maxDepth? }`) to track a homogenized active surface zone (`soil.mixDepth`, `soil.composition`) in every column:

- **Vertical entrainment:** When sinkage plus `shearMixingFactor * deltaSlip` deepens a column past `mixDepth[k]`, undisturbed strata across `[mixDepth[k], targetDepth]` are integrated and mixed conservatively into the cell's volume fractions.
- **Horizontal spoil transport:** During `bulldozing` rim deposition and angle-of-repose erosion sweeps, displaced soil carries its source composition and mixes conservatively into receiving berm and neighbor cells while preserving total per-material volume and mirror symmetry.
- **Blended response & readback:** `columnResponse` blends Bekker, unloading stiffness and Mohr–Coulomb parameters across the mixed surface zone and continues through deeper undisturbed strata below `mixDepth[k]`. Query per-cell fractions with `soilComposition(soil, x, z)` or `soilSample(soil, x, z)`; `snapshotScenario` and `restoreScenario` preserve both arrays atomically. See [soil-mixing.test.ts](../../functions/tests/soil-mixing.test.ts).

The two engines use different lever arms for traction. Chrono takes the previous grid elevation, while PhysJS uses the current underside. After mapping axes the largest unadjusted moment difference was 144.15 N m for this sequence of abrupt position changes. Translating the reference shear to the current underside gives `−T_y + (d − d_previous) F_x` for the PhysJS Z moment. The maximum difference after this translation was 0.044 N m.

Run `cd functions && bun test tests/soil-materials.test.ts tests/soil-geometry.test.ts` to replay both experiments and check the split bed, vehicle suspension and scenario restarts.

## Vertical loading comparison with Chrono 10

The [layer capture](../../functions/tests/fixtures/scm-layers.json) uses two fresh instances of the same C++ triangle-soup plate experiment and the prescribed velocity above. The 625 hits give an area of 0.25 m² and a 0.24 m hull width. At each 1 ms step command one depth from this sequence in mm — 5, 15, 25, 35, 49, 51, 70, 90, 89.75, 89.6, 89.85, 91, 110. Read the local hit depth d as the negative Chrono Z coordinate in `SCMTerrain::SoilParametersCallback::Set`.

| Depth (mm) | Kphi | Kc | Exponent | Cohesion | Friction | Shear length | Elastic stiffness | Damping |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| d < 30 | 2,000,000 | 0 | 1.1 | 0 Pa | 30° | 0.01 m | 2 × 10⁸ Pa/m | 30,000 Pa s/m |
| 30 ≤ d < 60 | 2,800,000 | 48,000 | 1 | 1,200 Pa | 18° | 0.004 m | 10⁸ Pa/m | 6,000 Pa s/m |
| 60 ≤ d | 800,000 | 0 | 1 | 600 Pa | 24° | 0.008 m | 8 × 10⁷ Pa/m | 8,000 Pa s/m |

The **local** Chrono run supplied the tabulated constants directly. The **integrated** run used a custom callback to express the accumulated yield pressure using Chrono's single material per hit. For d ≥ 0.03 m set `b = min(d, 0.06) − 0.03`, `Kc = 48000 b / d`, `Kphi = (2e6 × 0.03^1.1 + 2.8e6 b + 8e5 max(0, d − 0.06)) / d` and exponent 1. Retain the tabulated elastic, damping and shear properties. Chrono independently integrated the pressure and traction on its collision grid. At 70 mm the direct callback yielded 14,020 N and the integrated callback yielded 35,083 N.

Across both 13-step histories the maximum absolute discrepancies were 1.84 Pa in center pressure, 2.08 × 10⁻⁸ m in center rut, 0.46 N in vertical reaction and 0.096 N in horizontal reaction. These histories keep the elastic recovery span within one layer during unloading. Chrono stores a previous yield pressure and uses the hit material's elastic stiffness. PhysJS evaluates a yield cap from current penetration and computes cross-interface recovery explicitly in integrated mode. These differences can affect other histories. The [regression tests](../../functions/tests/soil-layers.test.ts) check recovery through a boundary separately against the analytical example above.
