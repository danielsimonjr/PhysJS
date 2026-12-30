# Pressurized shell tires

Attach a deformable toroidal tire to an enabled 3D rim with `createShellTire(world, rim, options)`. The two beads follow the rim. A sparse Reissner shell carries inertia, bends and stretches under pressure, gravity, applied loads and road contact. Use a fixed rim for a load test, a kinematic one for prescribed motion or a dynamic body for a driven spindle. The shell adds its own mass to the assembly. Exclude the carcass from the specified rim mass and inertia.

This component runs independently of the [four-wheel controller](VEHICLE.md). Drive its rim with a hinge motor or body torques. Using another tire force model or a solid tread collider on the same wheel would count road forces twice.

## Drive a tire and restart

[The version 1 scenario](../../examples/shell-tire.json) spins a 20 kg rim on a motorized axle. The shaft starts at 3 rad/s about +X and targets 4 rad/s with a 70 N m torque ceiling. A 100 kg platform slides sideways at 0.15 m/s. Gravity is zero to isolate the tire loads. This example loads JSON, serializes the configuration to YAML and checkpoints the running state halfway through the maneuver.

```ts
import { readFileSync } from 'node:fs';
import {
  applyShellTire, getAngularVelocity, getLinearVelocity, loadScenario,
  restoreScenario, serializeScenario, snapshotScenario, step,
} from '@danielsimonjr/physjs';

const original = loadScenario(readFileSync('examples/shell-tire.json', 'utf8'), 'json');
const yaml = serializeScenario(original.scenario, 'yaml');
let scene = loadScenario(yaml, 'yaml');
const dt = 0.0005;
for (let i = 0; i < 8; ++i) {
  if (i === 4) scene = restoreScenario(snapshotScenario(scene));
  const tire = scene.shellTires.get('tread')!;
  const report = applyShellTire(scene.world, tire, dt);
  step(scene.world, dt);
  console.log(tire.state.time, report.force, report.torque, report.contacts.length);
}
console.log(getAngularVelocity(scene.world, scene.bodies.get('rim')!));
console.log(getLinearVelocity(scene.world, scene.bodies.get('road')!));
```

The 3.54915 kg carcass touches the platform at three samples on the first step. Its force on the rim is approximately [17.88, 188.48, 109.25] N and the torque about the axle is −31.68 N m. At 4 ms the rim turns at 2.99467 rad/s and the platform velocity is [0.148611, −0.012995, −0.008942] m/s.

Each optional `shellTires` entry contains a unique `id`, the `rim` instance ID and `options`. JSON and YAML describe initial conditions. A scenario checkpoint also captures the deformed state. If managing the rigid world directly, save `getShellTireState(tire)` alongside the world snapshot. Restore both, calling `setShellTireState(tire, state)` on the same mesh. The detached arrays store world positions (xyz), material orientations (quaternion wxyz), velocities (linear xyz followed by angular xyz per node) and the elapsed time in seconds. Preserve node order and keep `tire.reference` unchanged.

## Geometry and loading

- `rimRadius` is the bead radius in metres. The semicircular cross section has radius `height` and width twice that value. `segments` is the number of circumferential panels (at least four), `widthSegments` the number from bead to bead (at least two). Use even width counts for a node on the crown. Each quadrilateral has four nodes with three translational and three rotational degrees of freedom each.
- For sector `i` and meridian point `j`, the node index is `i * (widthSegments + 1) + j`. The section runs from −X to +X. The circumferential angle starts on +Z and increases towards +Y. In a +Y up, +Z forward vehicle, forward rolling has **positive world X spin** on both wheels. Rotating one mount by π about Y reverses its local axle. Reverse the signed local shaft command on that mount to preserve world spin.
- Supply `thickness` in metres, `density` in kg/m³, `young` in Pa and `poisson` in (−1, 0.5). The single isotropic layer uses a transverse shear factor of one and drilling factor of 0.01. The pressure load follows the current panel normals. Gauge `pressure` in Pa defaults to zero. Initial geometry is unstressed. Applying pressure at startup produces an inflation transient.
- The default `pressureDistribution: 'consistent'` weights the current pressure traction with the bilinear shape functions. This preserves its first moment on a flat trapezoid. To reproduce the native tire's initial corner forces, select `pressureDistribution: 'equal'`. This setting divides each panel's current resultant equally among the four corners. It preserves the force but can change the moment on tapered panels.
- Once per interval, call `applyShellTire(world, tire, dt, input)` for each tire before advancing the rigid world by the same `dt`. Optional `input.pressure` replaces the pressure for this interval only. Use `loads: [{node, force, torque}]` for additional external world-space loads in N and N m. The torque is optional. Use `terrain: [handle, ...]` to restrict contact to selected bodies or `[]` to disable it. `solver` supplies sparse shell solver options.
- The result reports the shell force and torque on the rim about its entering center, both in world axes, shell kinetic energy in J, solver iterations and residual, plus individual contacts. Loads on dynamic bodies are queued automatically. Failed shell solves leave tire state and pending rigid loads unchanged.

## Tread and road

Omit `options.contact` for a free shell. With the default `'node'` distribution, each non-bead row carries spherical samples with `radius` defaulting to half the shell thickness. Each sample queries the closest surface, skipping the rim and sensors. The default of one sample per panel evaluates the nodes only. Raise `samples` for smoother rolling between sparse nodes. The extra points follow the curved reference arc with end-node displacements and rotations. The force and moment distribution uses the transpose of that velocity interpolation, retaining the point wrench and its power.

Let `d` be the pad radius minus signed distance to the surface and `vn` the relative separating speed. At positive depth the normal force is `max(0, stiffness*d - damping*vn) / samples`. Stiffness (N/m) and damping (N s/m) are **per free node**. Revisit them when changing mesh density. The friction coefficient is the lower of the pad and surface values. The tangential force opposes local slip with magnitude `μ Fn tanh(|slip| / slipSpeed)`, including the collider's surface velocity. The platform receives the opposite force at the same point. Each report identifies the sample by `node`, `nextNode` and `fraction` and includes the body, collider, contact point, normal, depth, normal force, total force on the tire, tangential slip velocity and nonnegative `slipPower` in W.

In `applyShellTire`, the shell solve uses an inertial frame aligned to the rim at the beginning of the interval. It predicts bead positions using rigid velocity or the kinematic target. The reaction equals the external wrench on the carcass minus its change of linear and angular momentum divided by the step duration. The angular balance includes nodal rotation and orbital momentum. The gas pressure closes internally through the rim. The world then advances using those reactions. This split coupling has a one-step lag for changes of rim velocity. The predicted angular increment must be below π. Use much smaller increments in practice. Reduce the step and check sensitivity to contact stiffness, sample count, mesh density and rim mass, especially with light rims or stiff pads.

## Couple a free spindle to the tire

Use `stepShellTires` when wheel inertia, a motor or a suspension can change the spindle velocity substantially within one step. It advances the listed tires **and the whole rigid world once**. Do not also call `applyShellTire` or `step` in the same interval. Keep `applyShellTire` for prescribed spindles or a lower-cost one-pass coupling.

[The free spindle example](../../examples/shell-spindle.json) starts a 2 kg rim at 0.85 m/s and 2 rad/s on a stationary road. A 260 N axle load pushes down. The motor supplies 260 N m for the first half of the run and then brakes with −170 N m. The shaft and the tread can change speed independently.

```ts
import { readFileSync } from 'node:fs';
import {
  applyForce, getAngularVelocity, loadScenario, stepShellTires,
} from '@danielsimonjr/physjs';

const scene = loadScenario(readFileSync('examples/shell-spindle.json', 'utf8'), 'json');
const tire = scene.shellTires.get('tread')!;
for (let i = 0; i < 8; ++i) {
  applyForce(scene.world, tire.rim, [0, -260, 0]);
  const driveTorque = i < 4 ? 260 : -170;
  const result = stepShellTires(scene.world, 0.0005, [{ tire, driveTorque }]);
  const report = result.reports[0]!;
  const traction = report.contacts.reduce((sum, c) => sum + c.force[2]!, 0);
  console.log(getAngularVelocity(scene.world, tire.rim)[0], traction, report.driveWork, result.residual);
}
```

- Include all interacting dynamic tires in the same array. Each `{tire, input?, driveTorque?, stator?}` uses an enabled dynamic rim. The optional `input` accepts the same loads, pressure, terrain selection and sparse solver settings as `applyShellTire`. Supply a signed torque about the rim's initial local +X for this interval. A dynamic `stator` receives the opposite torque. Omit it for an external drive. Set `driveTorque` to zero to let the tire coast. Reverse its sign for an oppositely mounted wheel. A negative command can reverse motion if held through zero speed.
- The result has one entry per tire in input order with the usual tire report, the applied drive torque and the estimated drive work in joules. The estimate multiplies torque by the step duration and the average endpoint angular velocity relative to the stator, projected on the entering axle. For a position-driven stator, both endpoint speeds use the prescribed angular velocity from its target. The shell reaction torque is reported separately. Energy changes also reflect external loads, slip, the normal damper and numerical damping.
- The solver matches all three translations and three rotation increments per rim. Each trial prescribes bead motion, solves the sparse shells and advances a private rigid world with the computed reactions and original forces. The rigid solution includes joints, motors, gravity and body contacts. An inverse Broyden update uses differences between trials to correct the prescribed movements. Slip and pressure-pad forces are evaluated at the beginning of the interval and remain fixed during these trials.
- `reports[i].error` is the translation discrepancy plus the rotation-vector discrepancy multiplied by the bead's distance from the rim center. This bounds the displacement mismatch of a rigid bead point. `residual` is the largest error across the batch in metres. The last argument accepts `{tolerance, maxIterations, advance}`, defaulting to 1 nm, 16 iterations and the TypeScript stepper. Pass `createWasmStepper()` for rigid Wasm integration. Each trial repeats the rigid advance. A custom advance must be synchronous, advance exactly one interval and avoid external side effects.
- Only the converged state is published. An invalid drive, failed shell or failed rigid solve, or exceeding the iteration limit leaves all original state and pending forces available for retry. Use `snapshotScenario` between accepted steps. No iteration history persists across steps. The extra shell solves and world copies cost considerably more than a single `applyShellTire`. For fast contact transitions or sharp drive changes, check convergence with a smaller time step. The coupled method requires spin increments below π.

## Integrating the contact area

The default `contact.distribution: 'node'` uses the per-node pad model above. Choose `'area'` when the contact coefficients describe a distributed foundation. Supply stiffness in N/m³ and damping in N s/m³. The normal force at each active sample equals

```text
area * max(0, stiffness * depth - damping * separatingSpeed)
```

`samples` sets the circumferential count per panel, `widthSamples` the count across each panel. Both default to one. Each sample lies at the midpoint of its two angular intervals. For section radius h, bead radius R, circumferential step Δθ and section angle range [φ₀, φ₁], its exact undeformed toroidal area is

```text
h Δθ [ R (φ₁ − φ₀) + h (sin φ₁ − sin φ₀) ]
```

The tread follows the four panel corners. It bilinearly interpolates their positions with rotated offsets from the reference panel to the smoothly curved surface. Velocities use the same interpolation with the rotational contribution. The transpose distributes forces and moments back to the four nodes, including bead nodes when appropriate. A contact identifies the first row by `node` and `nextNode`. The second row uses those indices plus one. The record gives both fractions, `fraction` and `widthFraction`, and reference `area` in m². Summing active sample areas estimates the loaded footprint. Large straining of the tread changes the actual area, which this model does not track.

### Initial support convergence

The example compresses the tire by 4 mm at the bottom of the crown. For an independent check set damping to zero and integrate the normal pressure over the smooth surface. The plane, offset by the 6 mm pad radius, is d = 0.316 m from the center. At each width angle φ the local radius is r = R + h cos φ. Where r > d, the half-contact angle is α = acos(d/r). The normal support per radian across the width is `2 h k r (r sin α − d α)` for stiffness k. The integrated support is **295.75715 N**. These are initial loads on the undeformed wheel.

| Total circumferential × transverse samples | Load (N) | Absolute relative error |
| --- | ---: | ---: |
| 32 × 8 | 57.871 | 80.43% |
| 64 × 16 | 269.153 | 9.00% |
| 128 × 32 | 293.686 | 0.70% |

At the same 64 × 16 sample grid, 8 × 2 and 16 × 4 structural panels reproduce the same initial load. Refine the contact grid separately from the shell. A small footprint can fall between samples and convergence need not be monotonic. Structural refinement can also alter the load as the shell deforms.

### Free spindle measurements

[The 40 native frames](../../functions/tests/fixtures/chrono-shell-spindle.csv) use Chrono 10.0.0 `ReissnerToroidalTire` with `CreateRimConnections` fixing both bead rings directly to a moving rigid body. The 2 kg spindle has principal inertia [0.12, 0.07, 0.07] kg m² in PhysJS axes. The tire uses the geometry and material of the fixed-rim tests below. The native probe uses sparse LU and implicit Euler. Gravity, pressure and structural damping are zero. The drive runs for 4 ms with the same torque reversal as in the example. The isolated spindle starts at rest. The loaded runs use the example's speed, axle load and stationary road. The PhysJS coupling tolerance was 2 × 10⁻¹⁰ m.

Both solvers use a common external contact law with a 64 × 16 sample grid, 6 mm pad radius, 30 MN/m³ stiffness, 22 kN s/m³ damping, friction 0.7 and 0.3 m/s transition speed. This isolates the dynamics of the tire, spindle and bead attachments. Chrono's built-in collision response is outside this comparison. The table gives upper bounds on peak absolute component errors across all frames of each run. Crown positions track the material point initially at the bottom of the tire.

| Mesh and load | Step (ms) | Spin error (rad/s) | Traction error (N) | Support error (N) | Crown position error (µm) |
| --- | ---: | ---: | ---: | ---: | ---: |
| 8 × 2 isolated | 0.5 | 0.00000129 | — | — | 0.00084 |
| 8 × 2 road | 0.5 | 0.001032 | 0.1503 | 0.00365 | 0.622 |
| 8 × 2 road | 0.25 | 0.000511 | 0.0759 | 0.00183 | 0.280 |
| 16 × 4 road | 0.5 | 0.000851 | 0.1188 | 0.00278 | 0.497 |

The [public regression](../../functions/tests/shell-spindle.test.ts) repeats the eight 0.5 ms steps of the 8 × 2 road case. Longitudinal load starts at −112.26 N. The tire develops positive traction by the third sample and retains over 100 N of forward traction on the first braking step. At 4 ms the spin is 2.41077 rad/s in PhysJS and 2.41181 rad/s in Chrono. Across the four runs, measured PhysJS bead positions stayed within 4 × 10⁻¹² m of their rim targets.

Agreement at one discretization does not establish time-step or mesh convergence. Halving the interval on the 8 × 2 mesh changed the final traction sample from +14.27 to −8.01 N in PhysJS and from +14.42 to −7.93 N in Chrono. Refining the structural mesh to 16 × 4 at 0.5 ms changed final PhysJS support from 275.43 to 263.53 N. The forces are sampled at the start of each interval, so the last sample time also changes with step size. Check sensitivity over the desired range of speeds, loads and meshes before drawing conclusions about steady rolling.

## Native measurements and limits

[Regression tests](../../functions/tests/shell-tire-chrono.test.ts) compare the [56 native states](../../functions/tests/fixtures/chrono-shell-tire-lu.csv) with Chrono 10.0.0 `ReissnerToroidalTire`. The native probe fixes both bead rings, uses sparse LU and implicit Euler, and advances eight 0.5 ms steps with zero gravity and no structural damping. Both models use a 0.2 m bead radius, 0.12 m section, 12 mm thickness, 500 kg/m³ density, 90 MPa Young's modulus and 0.3 Poisson ratio. The native axes (forward, lateral, up) map to PhysJS (+Z, +X, +Y).

The pulse applies 300 N upward to the bottom crown for 2 ms and then releases it. Inflation applies 12 kPa from rest. The road case uses a 100 kg plate moving forward at 0.5 m/s and laterally at −0.25 m/s with an initial pad penetration of 4 mm. Both implementations use the same prescribed contact law at the crown with one sample per panel, 75 kN/m stiffness, 55 N s/m damping, 0.7 friction and 0.3 m/s transition speed. This comparison tests the native shell dynamics under a shared loading law. Chrono's own collision response and the interpolated arcs are outside that measurement.

### Effect of solver conditioning

The [original sparse QR capture](../../functions/tests/fixtures/chrono-shell-tire.csv) gave pulse peaks of 185.05, 219.73 and 287.06 µm. The previous PhysJS peaks were 184.27, 316.37 and 469.81 µm. On the two finer meshes that suggested errors of 44% and 64%. A [controlled QR sweep](../../functions/tests/fixtures/chrono-shell-tire-qr.csv) found that the nearly nonrotating plate changed the native tire trajectory even with **no connection or contact between them**.

| Native solve for the 8 × 4 pulse | Peak displacement (µm) | First shoulder angular velocity about native X (rad/s) |
| --- | ---: | ---: |
| Sparse QR without plate | 330.48930 | 2.65109 |
| Sparse QR with plate inertia 100 kg m² | 330.48930 | 2.65109 |
| Sparse QR with plate inertia 10¹⁰ kg m² | 219.72688 | 0 |

The extreme inertia suppresses the measured shoulder rotation throughout the QR pulse. Sparse LU with the original 10¹⁰ kg m² inertia recovers the QR trajectory measured without the plate. This control isolates a numerical sensitivity of the reference solve. The comparison below retains the original physical inputs and uses sparse LU. The plate moves freely in translation and has negligible tilt.

### Physical discretization

On tapered panels, the tire ties transverse shear in physical material axes at the edge midpoints. It assigns one Gauss mass to each corner and transports a full rotary inertia tensor with each material node. The [Reissner integration guide](REISSNER_SHELLS.md#tapered-panels-and-rotary-inertia) gives the equations. On ten native panels, the analytic cell mass and transverse stiffness calculations agreed with the measured native matrices to normalized differences below 3 × 10⁻¹⁵. The section properties and pad coefficients are unchanged.

The peaks measure absolute vertical displacements at the crown. Error columns give upper bounds on the largest absolute component differences over all eight samples.

| Mesh | Load | PhysJS peak (µm) | Chrono LU peak (µm) | Crown position error (µm) | Road force error (N) | Plate speed component error (m/s) |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| 8 × 2 | Pulse | 191.38243 | 191.38243 | 0.000001 | — | — |
| 8 × 2 | Road | 179.21530 | 179.21529 | 0.000017 | 0.000013 | 6.31 × 10⁻¹¹ |
| 8 × 2 | Inflation, consistent | 138.90370 | 128.87686 | 10.027 | — | — |
| 8 × 2 | Inflation, equal | 128.97147 | 128.87686 | 0.095 | — | — |
| 8 × 4 | Pulse | 330.48936 | 330.48930 | 0.000077 | — | — |
| 8 × 4 | Road | 297.71594 | 297.71599 | 0.000203 | 0.000081 | 5.65 × 10⁻¹⁰ |
| 8 × 4 | Inflation, consistent | 231.98498 | 228.66596 | 3.320 | — | — |
| 8 × 4 | Inflation, equal | 228.95805 | 228.66596 | 0.293 | — | — |
| 16 × 4 | Pulse | 485.29199 | 485.29186 | 0.000151 | — | — |

The native tire's pressure loader uses 2 × 2 quadrature. Direct evaluation at rest gave the same force magnitude on each corner of each tapered panel, even when changing the integration order to 1 × 1 or 3 × 3. For the first 8 × 2 panel at 12 kPa, each corner received 97.53221 N. Sharing the panel force equally reduces the inflation displacement differences, though a residual remains as the geometry evolves.

The pulse and road comparisons validate only these discrete models on the same mesh. The concentrated crown load produces different peak deflections as the mesh changes. A mesh convergence study for a physical wheel should distribute loads over a fixed contact area, refine both directions and check the time step independently.

The model excludes carcass self-contact, tread separation, continuous pad collision detection, static friction memory, gas thermodynamics, ply-specific rubber properties and ANCF tires. These short transients do not establish steady rolling or full-vehicle accuracy.
