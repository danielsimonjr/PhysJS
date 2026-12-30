# Gears, open belts and elastic ropes

The [three-shaft example](../../examples/transmission.yaml) couples an input flywheel to an intermediate wheel by a belt and drives an output gear in reverse. Load it with `loadScenario(text, 'yaml')` or use the same fields in a JSON scenario. The example uses rigid joints. For separate reduced-coordinate mechanisms use [scene gears and belts](MULTIBODY.md#belts-and-gears) or [elastic scene ropes](MULTIBODY.md#elastic-ropes) with the same pitch geometry and tension law. Use revolute joints in 2D or hinges in 3D to mount the shafts. Without these bearings, belt and gear forces can move the shaft centres.

```ts
const belt = addJoint(world, {
  type: 'pulley',
  bodyA: input,
  bodyB: middle,
  anchorA: [0, 0],
  anchorB: [3, 0],
  radiusA: 0.5,
  radiusB: 1,
});
addJoint(world, {
  type: 'gear',
  bodyA: middle,
  bodyB: output,
  anchorA: [3, 0],
  anchorB: [6, 0],
  ratio: 2,
});
step(world, 1 / 240);
const line = getTransmissionState(world, belt);
const load = getJointReaction(world, belt);
```

## Geometry and forces

Place both shaft centres in the same plane perpendicular to their common world `axis` (default +Z, omit the field in 2D). The anchors and axes follow the two bodies. The solver matches the projected surface velocities at `pointA` and `pointB` along the common tangent `direction`. The readback includes these world vectors, the two signed speeds in m/s and `slip = speedB - speedA`. Positive and negative slip indicate which point moves faster in the given direction.

- `pulley` requires two positive pitch radii in metres. It uses the exterior tangent on the side of the axis crossed with the centre separation. With stationary centres the angular speed of B is the speed of A times `radiusA / radiusB`.
- `gear` requires a positive pitch radius `ratio` of A to B. The pitch circles meet on the line between the two centres. Their radii sum to the current centre distance. With stationary centres the angular speed of B is minus the speed of A times `ratio`.
- The reaction on B includes the line force and its torque about the shaft centre. The usual `breakForce` and `breakTorque` checks apply. The constraint uses velocities, including translation and off-centre moments. An initial speed mismatch dissipates energy as the shafts synchronize.

The initial geometry must support a tangent. A collapsed span, a nested pulley pair without an exterior tangent, or a loss of shaft alignment disengages the constraint until valid geometry returns. The readback then returns `undefined`. The alignment tolerance is 1 microradian for shaft direction and one millionth of the centre span for axial offset. The model omits angular phase correction, tooth engagement, backlash, pressure angles, belt stretch and slip limits. It represents a single belt run and permits signed force. It does not model two independently tensioned spans.

## Planetary gears and open differentials

The [axle example](../../examples/planetary.yaml) uses three rotary joints. The two outputs can turn at different speeds while their average follows the carrier. Apply a load to one output to see the speed split change.

```ts
import { readFileSync } from 'node:fs';
import { applyTorque, getPlanetaryState, loadScenario, step } from '@danielsimonjr/physjs';

const { world, bodies } = loadScenario(readFileSync('examples/planetary.yaml', 'utf8'), 'yaml');
for (let i = 0; i < 60; i++) {
  applyTorque(world, bodies.get('carrier')!, [12]);
  if (i >= 30) applyTorque(world, bodies.get('left')!, [-4]);
  step(world, 1 / 240);
}
const axle = getPlanetaryState(world, 'axle');
console.log(axle.speeds);  // approximately [0.45, 0.55, 0.35] rad/s
console.log(axle.torques); // approximately [-9.6, 4.8, 4.8] N m
```

In a [named scenario](SCENARIOS.md) use joint IDs for `ports`. For a live world, call `addPlanetary(world, { id, ports, ratios })` with the handles of three existing revolute or hinge joints. Create each with `continuousAngle: true`. The scenario loader enables winding automatically. Use [link IDs on a reduced mechanism](MULTIBODY.md#planetary-gears). The port order is carrier, first wheel and second wheel. A port speed is the signed angular speed of its joint, relative to its own parent. Choose consistent axes, accounting for reversed mounts. At most one port may be `{ fixed: true }`, a stationary shaft that still reports its reaction.

- `ratios` defaults to [−2, 1, 1]. Each entry must be finite and nonzero. The three coefficients must sum to zero within a relative tolerance of 10⁻¹² to admit uniform rotation.
- Instead of `ratios`, set `ordinaryRatio` to the speed of wheel 2 divided by that of wheel 1 when the carrier is fixed. For a ratio t, the coefficients are [1 − t, t, −1]. For example, `ports: [carrier, sun, { fixed: true }]` and `ordinaryRatio: -0.25` give a fixed-ring reducer with a carrier speed one fifth of the sun speed.
- The default ideal constraint enforces r₁ω₁ + r₂ω₂ + r₃ω₃ = 0. The three reaction torques are proportional to the coefficients. Their instantaneous power sums to zero for compatible speeds. Starting with inconsistent speeds can dissipate kinetic energy on the first solve.
- The initial weighted angle sets the assembly phase. The rigid solver uses `solver.jointBaumgarte` for position recovery. Set `avoidPhaseDrift: false` to constrain speeds alone. To resolve full turns, keep rigid hinge travel below π rad per substep.
- `getPlanetaryState(world, id)` returns port `positions`, `speeds`, signed angular `impulses` and `torques` in port order. Its `phase`, `error` and `speed` use the original weighted equation. Use `getJointReaction(world, joint, 'planetary')` for a bearing's net planetary reaction in world axes. Rigid reactions describe the latest solver substep.
- Disabling a participating body suspends the constraint and clears its reactions. Removing a bearing removes the constraint. Use `removePlanetary(world, id)` to release the shafts while retaining their bearings. A scenario checkpoint preserves phase, winding and reactions.

Assign inertia to the shafts. The default ideal model adds no inertia or internal loss. Use the [optional tooth model](#tooth-compliance-damping-and-backlash) for compliance and clearance. For limited slip, connect a [clutch](#shaft-clutches-and-brakes) between the two output shafts. In a rigid world, competing drives, contacts or extreme inertia ratios may require extra sweeps. The vehicle wheel controller retains its existing torque distribution.

### Independent planetary measurements

[Recorded data](../../functions/tests/fixtures/chrono-planetary.json) use Chrono 10.0.0, `ChSystemSMC`, `SPARSE_QR` and `ChShaftsPlanetary` with phase tracking. Set the three shaft inertias to 2, 1 and 3 kg m² respectively. Start at zero angles and speeds except for the stated initial spin. Sample positions, speeds and all three signed torques at steps 1, 30, 60 and 90 at 240 Hz.

| Case | Input | Measured result |
| --- | --- | --- |
| Differential | `SetTransmissionRatios(-2, 1, 1)`. Apply [12, 0, 0], then [12, −4, 0], then [0, 0, −6] N m for 30 steps each | Speeds change from [0.30, 0.45, 0.15] at step 30 to [0.45, 0.55, 0.35] at step 60 and [0.375, 0.625, 0.125] rad/s at step 90 |
| Fixed ring | `SetTransmissionRatioOrdinary(-0.25)`. Fix port 3 and apply 10 N m at port 2 | At step 90 the carrier turns at 0.694444 rad/s. The ring reaction is −2.962963 N m |
| Initial spin | Differential starting at [0, 2, 0] rad/s with no applied load | First step gives [0.6, 1.4, −0.2] rad/s and [288, −144, −144] N m |

Maximum absolute differences in the [regression tests](../../functions/tests/planetary.test.ts) over these 12 samples were 3.22e−15 rad, 2.09e−14 rad/s and 2.22e−12 N m on both rigid steppers. The reduced solver differed by at most 3.11e−15 rad, 2.31e−14 rad/s and 2.79e−12 N m. These measurements cover isolated coaxial shaft dynamics. The tests separately exercise a six-body worker solve and an offset wheel impact.

### Tooth compliance, damping and backlash

The [compliant reducer](../../examples/planetary-mesh.yaml) holds the carrier fixed. The input and output wheels have inertias of 1 and 3 kg m². Apply +12 N m to the input for one step at 240 Hz. The output receives −0.220183 N m and the teeth carry about 1.46789 N of tangential force.

```yaml
planetaries:
  - id: reduction
    ports: [{ fixed: true }, a, b]
    ordinaryRatio: -0.5
    mesh: { stiffness: 240, damping: 8, pitchRadius: 0.15 }
```

Use the same `mesh` settings with a free carrier or a [reduced mechanism](MULTIBODY.md#planetary-gears). Omit `mesh` to retain the ideal transmission. A mesh requires phase tracking. Its displacement x is the weighted angle error divided by the **third** coefficient, in radians at the second wheel. Multiplying all three ratios by a common factor leaves tooth forces unchanged. With a stationary carrier and ordinary ratio t, x is the change in output angle minus t times the change in input angle. Positive x loads the output in the negative direction. Every tooth torque acts on all three ports in proportion to their coefficients, including the housing when grounded.

- `stiffness` k is positive in N m/rad. Optional `damping` c is nonnegative in N m s/rad and defaults to zero. With no clearance, the output torque is −k x − c ẋ. Ordinary steps evaluate both terms at the end of the step using backward Euler. A large step introduces additional numerical damping even when c is zero.
- `backlash` b is the nonnegative clearance **on each side** in radians. Set `mesh: { backlash: 0.025 }` for hard, inelastic stops with 0.05 rad of total free travel. Hard stops require positive clearance and no damping. The ordinary step bounds travel over the current interval. For accurate contact timing, subdivide the motion or use acceleration-aware reduced scene stepping.
- Combine positive stiffness and backlash to give each flank a spring with its own compressive impulse bound. The signed deflection z is zero inside the gap and x − sign(x) b outside. On take-up, the solver charges damping only for the distance traveled beyond the contacting flank. When unloading, the torque clips to zero before it would pull on a separating tooth. The solver can engage the opposite flank on reversal. Use short steps to resolve multiple impacts and reversals.
- Optional positive `pitchRadius` in metres gives the signed tangential force on the mating tooth, −T₃ / radius, using the applied output tooth torque. Changing this radius only affects the force conversion.

`getPlanetaryState(world, id).mesh` and `multibodyPlanetaryState(model, id).mesh` report `displacement`, `speed`, `deflection`, `elasticEnergy` (½ k z² in J), `dampingPower` (W) and optional `tangentialForce` (N). Energy and power describe the current angle and speed. Power is c ẋ² for a bilateral spring. It vanishes in free travel and accounts for the clipped unloading torque on a unilateral flank. The instantaneous power excludes hard impact loss and numerical dissipation. For partial-step engagement, subdivisions or a disabled bearing it can differ from the mean applied power. Read the signed impulse and torque arrays for the actual step reaction.

This model represents one equivalent torsional mesh. Damping dissipates energy during relative tooth motion. Use [bearing drag](#bearing-drag-and-multiple-meshes) to model speed-dependent losses during synchronized motion.

### Independent tooth measurements

The [compliance captures](../../functions/tests/fixtures/chrono-tooth-gear.csv) use Chrono 10.0.0 `ChShaftsGear` with `SetCompliant(true, k, c)`, `ChSystemSMC`, sparse QR and fully implicit Euler. Use the example inertias and pitch radius. Start at zero angles and speeds. Set each load before `Update()` and `DoStepDynamics(1./240)`. Apply +12 N m at the input for steps 1–60, −10 N m at the output for steps 61–120 and no load for steps 121–180. Sample steps 1, 2, 3, 30, 60, 61, 90, 120, 121, 150 and 180. Mode 0 uses the example settings. Each other mode changes one condition from mode 0.

| Mode | Change |
| ---: | --- |
| 1 | Undamped teeth |
| 2 | Ordinary ratio +0.25 |
| 3 | Stiffness 10,000 N m/rad |
| 4 | Initial input and output angles 0.5 and −0.75 rad, speeds 2 and −0.5 rad/s |

For these compliant rows Chrono's `GetReaction1()` and `GetReaction2()` expose constraint multipliers. In mode 0 at step 2 the output multiplier is −0.214946 N m. The physical output torque inferred from inertia times the speed change per second is −0.459595 N m. This agrees with −0.15 times `GetContactForceTangential(0.15)`. The CSV retains both readings. The [tests](../../functions/tests/planetary-mesh.test.ts) compare torques inferred from each speed change after subtracting the external load. Peak absolute differences across 55 samples were as follows.

| Solver | Shaft angle (rad) | Speed (rad/s) | Gear torque (N m) | Tangential force (N) |
| --- | ---: | ---: | ---: | ---: |
| Rigid TS and Wasm | 8.00e−15 | 1.69e−14 | 1.87e−12 | 1.43e−11 |
| Reduced | 4.45e−15 | 1.51e−14 | 1.41e−12 | 1.12e−11 |

Chrono's gear class lacks a backlash option. The [clearance check](../../functions/tests/fixtures/chrono-tooth-gap.csv) uses an equivalent `ChLinkLockPrismatic` between 4 and 3 kg masses in a gravity-free `ChSystemNSC`, with Z limits ±0.025 m. At unit radius the input coordinate is −0.5 times the input angle, so the reflected mass is 1 / (−0.5)² = 4 kg. Use PSOR with at most 300 iterations, relaxation 1 and tolerance 10⁻¹³. From zero displacement, set the input speed to 1 m/s before step 1 and −10/7 m/s before step 21. At 240 Hz the output receives +12/7 and −24/7 N s on steps 7 and 27. Across 40 steps the largest differences over all three PhysJS solvers were below 9e−16 m, 1.6e−14 m/s and 4.6e−14 N s in these equivalent coordinates. The check covers impacts aligned with step boundaries. Separate analytical tests cover partial-step engagement and damping in a free differential.

### Bearing drag and multiple meshes

The [shaft network example](../../examples/shaft-network.yaml) binds three devices to five rotary joints. Reuse the same named descriptors [across independent reduced mechanisms](MULTIBODY.md#shaft-networks-across-mechanisms) or include them in one model. To drive the rigid example, apply +24 N m to `input` and −3 N m to `wheelR` before every 1/240 s step. This reproduces the first 0.1 s of the loaded example. For a portable reduced assembly and split-run measurements see [coordinated checkpoints](MULTIBODY.md#coordinated-checkpoints).

Add `bearingDamping: [0.35, 0.15]` directly on a planetary. The two nonnegative viscous coefficients bᵢ have units of N m s/rad. Each wheel receives −bᵢ (ωᵢ − ωcarrier) and the carrier receives the opposite torque. Grounding a port holds its speed at zero and retains the reaction. Bearing drag persists in the tooth gap and during synchronous gearing, and vanishes in common rotation. If two devices share a shaft, their drag contributions add. Count each physical bearing once. Omit the field for lossless bearings.

The ordinary step evaluates drag at the solved end speed. Smooth acceleration-aware reduced slices use mean speeds. The optional state `bearings` contains signed `impulses`, `torques` and instantaneous loss `power` equal to Σ bᵢ (ωᵢ − ωcarrier)². The main reaction arrays include both tooth and bearing loads. Subtract the bearing arrays for the tooth component. The mesh's `tangentialForce` already uses only the tooth contribution. Disabling any participating rigid body suspends the entire device and clears its bearing reactions. The model omits Coulomb drag, load-dependent tooth friction, wear, thermal coupling and detailed tooth geometry.

#### Independent five-shaft measurements

The [native capture](../../functions/tests/fixtures/chrono-shaft-network.csv) uses Chrono 10.0.0, `ChSystemSMC`, sparse LU and implicit Euler. The shafts A, B, C, L and R have inertias 0.18, 0.12, 0.20, 0.14 and 0.26 kg m² and start at rest. In each run a `ChShaftsPlanetary` imposes −2ωC + ωL + ωR = 0.

- Mode 0 uses two compliant `ChShaftsGear` devices, A→B with ratio −0.5, stiffness 560 N m/rad and damping 2.5 N m s/rad, then B→C with ratio 0.75, stiffness 850 and damping 3 in the same units.
- Mode 1 adds the six viscous bearings in the example via `ChShaftsTorsionSpringDamper` with zero stiffness. The first four act against a 10⁸ kg m² support approximating ground. The last two act between each output and C.
- Mode 2 retains those bearings and replaces the first gear with a **custom** `ChShaftsLoad` on a reversed input coordinate. Its ratio is −1, with a 560 N m/rad spring outside ±0.015 rad and no tooth damping. Chrono integrates the custom force. This is a composed backlash control.

Input torque changes from +24 to −42 N m at 0.10 s and to +12 at 0.25 s. L receives +8 N m from 0.15 to 0.30 s. R switches from −3 to +4 N m at 0.20 s. Runs last 0.4 s at 240, 480, 960 and 1,920 Hz. The 228 samples include every 25 ms, step one and the first steps after both input reversals. Net device torque is inertia times the speed increment divided by the step minus applied torque. The final three columns are native differential reactions before bearing drag.

Maximum absolute differences over all rates and both rigid steppers and the five-tree shared step, with 40 rigid solver iterations, were bounded as follows.

| Mode | Angle (rad) | Speed (rad/s) | Net device torque (N m) | Differential reaction (N m) |
| --- | ---: | ---: | ---: | ---: |
| 0 | 1.2e−14 | 4.1e−13 | 1.8e−10 | 1.8e−10 |
| 1 | 5.5e−10 | 2.8e−9 | 2.2e−8 | 2.1e−8 |
| 2 | 1.4e−9 | 7.3e−9 | 2.2e−8 | 2.3e−8 |

Agreement at equal steps does not quantify time discretization error. In mode 2, comparing the shared solver against its own 1,920 Hz trajectory at the common 25 ms samples, peak speed differences fell from 1.43 to 0.785 to 0.295 rad/s at 240, 480 and 960 Hz. Peak net torque differences were 16.1, 8.61 and 6.44 N m. Resolve reversals with smaller steps when impact loads matter.

The [regressions](../../functions/tests/shaft-network.test.ts) replay the 240 Hz samples, check a wheel impact and independently account for work on each step. For these controls, end-speed input work equals the gain in kinetic and tooth energy, bearing and mesh heat, and the numerical dissipation of implicit Euler. The latter is ½ Σ I (Δω)² plus Σ k [z₁ Δx − ½ (z₁² − z₀²)] for tooth displacement x and signed compression z. This expression also covers crossing a free gap. The largest absolute work residual in the twelve five-tree trajectories was below 1.6 × 10⁻¹³ J per step.

## Shaft clutches and brakes

For ratio selection and finite-torque synchronization between gears see the [stepped shaft gearbox](POWERTRAIN.md#stepped-shaft-gearboxes).

The [limited-slip differential example](../../examples/clutch.yaml) adds a clutch between the two outputs. With the pack released, a 12 N m carrier input accelerates the lighter shaft faster. As the pack engages, it transfers torque from the faster shaft to the slower one. Once they synchronize it supplies just the torque required to keep their speeds equal.

```ts
import { readFileSync } from 'node:fs';
import { applyTorque, getClutchState, loadScenario, setClutch, step } from '@danielsimonjr/physjs';

const { world, bodies } = loadScenario(readFileSync('examples/clutch.yaml', 'utf8'), 'yaml');
for (let k = 1; k <= 150; k++) {
  if (k === 31) setClutch(world, 'pack', { modulation: 0.5 });
  if (k === 61) setClutch(world, 'pack', { modulation: 1 });
  applyTorque(world, bodies.get('carrier')!, [12]);
  step(world, 1 / 240);
}
const pack = getClutchState(world, 'pack');
console.log(pack.speeds, pack.torques); // approximately [1.25, 1.25] rad/s and [−2, 2] N m
```

Name two distinct rotary joints in `ports` in a JSON or YAML scenario. For live setup use `addClutch(world, { id, ports, torqueLimit, modulation })` with existing continuous-angle revolute or hinge handles. A scenario enables winding automatically. [Reduced mechanisms](MULTIBODY.md#shaft-clutches) take link IDs. Each port measures rotation relative to its own support, so orient both axes for the same positive rotation. Replace either port by `{ fixed: true }` to brake the other and read the stationary support torque.

- `torqueLimit` accepts a finite nonnegative magnitude or a signed pair [minimum, maximum] in N m containing zero. It bounds the torque on **port 1**. Port 2 receives the opposite torque. With [0, 10] port 1 can overrun port 2 freely. When port 2 leads, it can drive port 1 with up to 10 N m.
- `modulation` defaults to 1. Finite values clamp to [0, 1]. The solver bounds the **total** impulse over a slice of duration h by h × modulation × each torque limit, with an additional capacity factor when thermal feedback is enabled. The impulse opposes relative speed until the ports synchronize or the bound is reached. A locked clutch can carry a nonzero load. It has no stored phase target or spring energy. Releasing and re-engaging after relative rotation preserves the new angular offset.
- `getClutchState(world, id)` reports `positions`, `speeds`, `impulses`, `torques` in port order, unscaled `limits`, and `modulation`. Both `slipAngle` and `slipSpeed` subtract port 2 from port 1, including any initial angle offset. Keep rigid travel under π rad per substep for accurate turn counting. `status` describes the current motion. At zero capacity it is `released`. With capacity it is `locked` within 10⁻¹⁰ rad/s, `overrunning` in a free direction or `slipping` under load. Disabling a participating body suspends the pack and reports `disabled`.
- Rigid reactions describe the latest solver substep. `getJointReaction(world, handle, 'clutch')` gives the net clutch couple at a bearing in world axes. The separate `'planetary'` channel gives the differential load. A full scenario checkpoint preserves settings, winding and reactions. A change to `torqueLimit` or `modulation` clears the old clutch reaction and wakes both branches. Setting modulation to zero disconnects the pack from solver islands. `removeClutch(world, id)` frees the shafts. Removing either bearing also removes its clutch.

The dry clutch uses equal static and sliding torque limits in each direction. Enable [heat, fade and wear](#clutch-heat-fade-and-wear) to let slip work change those limits. The model omits speed-dependent friction, plate inertia and engagement hydraulics. Assign inertia to the shafts themselves. The clutch controls physical joints independently of the raycast vehicle controller. Rigid constraints converge iteratively. Increase `solver.iterations` for interacting stops, high inertia ratios or several packs on one train. Redundant locked couplings can have nonunique individual reactions.

### Independent clutch measurements

The [40 samples](../../functions/tests/fixtures/chrono-clutch.json) use Chrono 10.0.0 `ChSystemNSC`, `ChShaftsClutch` and `ChSolverPSOR` with 300 maximum iterations, tolerance 10⁻¹³ and relaxation 1. `DoStepDynamics(1 / 240)` advances 150 steps. Read angles, speeds, both signed reactions, slippage, slippage rate and any carrier reaction at steps 1, 30, 45, 60, 90, 110, 120 and 150. The shafts have inertias 1 and 3 kg m² and start at rest at angle zero unless specified. Loads act on port 1 unless specified. Modulation starts at 1 unless specified.

| Case | Inputs | Measured response |
| --- | --- | --- |
| Release | Limit 9 N m. Initial angles [0.4, −0.1] rad and speeds [2, −1] rad/s. Half capacity through step 30. Release and apply 6 N m for steps 91–110. Re-engage at 111. Apply 3 N m after 120 | Slip rises from zero at 90 to 0.5 rad/s at 110, vanishes at 120 and stays zero with −2.25 N m at 150 |
| Asymmetric | Limits [−4, 12] N m. Apply 12 N m for 30 steps, −24 for 30, then zero | Reaction reverses from −4 N m at step 30 to 12 at 45 |
| One-way | Limits [0, 10] N m. Apply 8 N m for 30 steps, −12 for 30, then 4 | Overruns at step 30, locks with 9 N m at 60 and overruns again at 90 |
| Brake | Ground port 2. Limit 8 N m. Start at 2 rad/s, apply −4 N m after step 60 | Stops at step 60 and holds with 4 N m |
| Differential | Add `ChShaftsPlanetary` with [−2, 1, 1], 2 kg m² carrier and 12 N m carrier torque. Limit 4 N m. Modulation 0 through 30, 0.5 through 60, then 1 | Slip is 0.30 rad/s at steps 30 and 60, then zero at 90. The reaction settles from −4 N m to −2 N m |

The [tests](../../functions/tests/clutch.test.ts) use 32 rigid solver iterations. Peak absolute differences from the native shaft captures were as follows.

| Solver | Angle (rad) | Speed (rad/s) | Clutch torque (N m) | Carrier reaction (N m) |
| --- | ---: | ---: | ---: | ---: |
| TypeScript and WASM | 2.39e−15 | 6.22e−15 | 1.32e−12 | 5.84e−12 |
| Reduced | 2.34e−15 | 5.11e−15 | 1.08e−12 | 4.06e−12 |

These measurements cover isolated shaft trajectories. Separate analytical tests cover contact, stops and momentum exchange with moving supports.

### Clutch heat, fade and wear

The [brake example](../../examples/thermal-clutch.yaml) starts a 1 kg m² shaft at 40 rad/s. As the brake slips, the pack heats up and its torque limit falls. Release it after 0.5 s to observe cooling. Re-engagement after another second shows which part of the loss is permanent.

```ts
import { readFileSync } from 'node:fs';
import { getClutchState, loadScenario, setClutch, step } from '@danielsimonjr/physjs';

const { world } = loadScenario(readFileSync('examples/thermal-clutch.yaml', 'utf8'), 'yaml');
for (let n = 1; n <= 300; n++) {
  if (n === 61) setClutch(world, 'pack', { modulation: 0 });
  if (n === 181) setClutch(world, 'pack', { modulation: 1 });
  step(world, 1 / 120);
  if (n % 60 === 0) console.log(n, getClutchState(world, 'pack').thermal);
}
```

Add `thermal` to the descriptor of a rigid or [reduced clutch](MULTIBODY.md#shaft-clutches), including in a named JSON or YAML scenario. Omit it to retain constant dry friction and the existing state shape.

| Field | Meaning and default |
| --- | --- |
| `heatCapacity` | Required positive heat capacity C of the whole pack in J/K |
| `ambientTemperature`, `initialTemperature` | Reservoir and initial pack temperatures in °C, each at least −273.15. Defaults are 20 and the chosen ambient temperature |
| `cooling` | Nonnegative heat loss coefficient G in W/K, zero for an insulated pack |
| `fade` | Optional `{ start, end, minimumFactor }`. The reversible factor falls linearly from 1 at `start` °C to `minimumFactor` in [0,1] at `end` °C. Require `start < end`. Outside the interval it stays at the nearest endpoint value |
| `wearEnergy`, `initialWear` | Optional positive joules per unit of wear and initial worn fraction in [0,1], default zero. Omit `wearEnergy` to freeze wear |

Each accepted solver slice uses the starting temperature and wear. Multiply both signed torque bounds by modulation × fade × (1 − wear). After the solve let J be the signed angular impulse on the first shaft. With slip speeds s₀ and s₁ at the beginning and end of the slice, the generated heat is `Q = max(0, −J (s₀ + s₁) / 2)` joules. This gives the exact kinetic energy loss of two otherwise free shafts with constant inertias, including a final partial impulse at lock. A static holding torque produces no heat.

Use `E = C (T − ambientTemperature)` as the stored energy. During a slice of length h, integrate Newton cooling with uniform input Q/h. For x = G h / C, the new energy is `E exp(−x) + Q (1 − exp(−x)) / x`. At G = 0 it is E + Q. Wear increases by Q / wearEnergy up to one. Heat rejection, release and modulation changes preserve wear.

- `getClutchState(...).thermal` reports `temperature`, `wear`, `capacityFactor` before modulation and `availableLimits` including modulation. These describe the **next** solve. `torques` and `impulses` report the completed solve. A fully faded pack can recover by cooling. A fully worn pack remains released.
- `generatedHeat` and `rejectedHeat` accumulate joules since creation. Rejected heat is negative for net heating by the reservoir. The change in `storedEnergy` equals generated heat minus rejected heat. Released and disabled packs continue exchanging heat with the reservoir. Disabled bearings report zero available torque.
- Checkpoints retain all heat and wear. A portable scenario recreates the initial conditions. With a thermal clutch, ordinary rigid TS and Wasm steps make a private copy of the world so a failed pack update rolls back shaft motion and earlier pack updates together. This adds time and temporary storage proportional to world size. Step reports run after publication. Local substeps recompute capacity on each active slice. Setting modulation to zero disconnects the pack from island scheduling. Modulated packs at zero thermal capacity stay grouped so cooling can restore torque during the step.

These are lumped parameters. The pack has one temperature and a prescribed wear law. There is no distribution among plates, oil or housing, and no material calibration. Loads, repeated impacts and direction changes within a slice make midpoint work approximate. Reduce the step to resolve rapid heating, reversals and wear-out. Capacity changes take effect on the next slice.

### Clutch thermal measurements

The [51 samples](../../functions/tests/fixtures/chrono-clutch-thermal.csv) use native Chrono 10.0.0 `ChShaftsClutch` for the shaft mechanics. A separate reference calculation supplies temperature-dependent limits. Chrono's clutch has no native temperature or wear state. The C++ probe measures heat from loss of kinetic energy and integrates the heat equation in long double with 32 fourth-order Runge–Kutta subdivisions per mechanical step. An independent analytical calculation of the bounded locking impulse and exact cooling agrees with the probe within 1.07e−13 K and 1.74e−12 J.

Use `ChSystemNSC` and PSOR with 300 maximum iterations, relaxation 1 and tolerance 10⁻¹³. Start at angle zero with shaft inertias 1 and 3 kg m². The second shaft is fixed in the brake case. Use a 20 °C reservoir and no external torques. Apply the faded and worn torque limits before each step at 120 Hz. Capture steps 1, 2, 44, 45, 46, 61, 181 and every multiple of 30 through 300.

| Mode | Parameters | Result |
| ---: | --- | --- |
| 0 | Speeds 12 and 0 rad/s, limit 24 N m, 12 J/K, insulated, no fade or wear | At step 45 both shafts reach 3 rad/s. Slip generated 54 J and the temperature reached 24.5 °C |
| 1 | Example above, limit 80 N m, 20 J/K, 40 W/K, fade 23–29 °C to 0.2, wear life 1600 J | At step 60 the pack reached 29.602 °C. After release through step 180 it cooled to 21.299 °C. Wear remained 0.22731 and the capacity factor recovered from 0.15454 to 0.77269 |
| 2 | Speeds −20 and 12 rad/s, bounds [−14, 32] N m, 24 J/K, 10 W/K, initially 50 °C, fade 25–35 °C to 0.25, wear life 180 J, initial wear 0.1 | The first torque was +7.2 N m. At step 300 cumulative heat was 154.284 J, wear 0.95713 and torque +0.48101 N m |

Across the [rigid TS, Wasm and reduced tests](../../functions/tests/clutch-thermal.test.ts), peak absolute differences from the probe were below 2.14e−13 rad, 1.36e−13 rad/s, 7.20e−13 N m, 9.24e−14 K, 2.05e−12 J and 9.66e−15 in worn fraction. The parameters illustrate model behavior. These checks do not establish performance of a particular production clutch.

## Hydrodynamic torque converters

Use a [shaft engine](POWERTRAIN.md#combustion-engines-on-physical-shafts) on the pump and stator bearings to drive the converter through cranking, idle regulation, engine braking and shutdown.

The [torque converter example](../../examples/torque-converter.yaml) transfers power between an impeller (pump) and a turbine. A grounded stator takes the extra reaction when the fluid multiplies torque. A parallel dry clutch connects the two moving shafts for lockup.

```ts
import { readFileSync } from 'node:fs';
import {
  applyTorque, getClutchState, getTorqueConverterState, loadScenario, setClutch, step,
} from '@danielsimonjr/physjs';

const { world, bodies } = loadScenario(readFileSync('examples/torque-converter.yaml', 'utf8'), 'yaml');
for (let k = 1; k <= 120; k++) {
  if (k === 21) setClutch(world, 'lockup', { modulation: 1 });
  applyTorque(world, bodies.get('pump')!, [120]);
  applyTorque(world, bodies.get('output')!, [-30]);
  step(world, 1 / 240);
}
const fluid = getTorqueConverterState(world, 'fluid');
const lockup = getClutchState(world, 'lockup');
console.log(fluid.speeds, fluid.torques, lockup.torques);
```

At step 120 the two moving shafts turn at about 77.1622 rad/s. The fluid applies −12.2618 N m to the pump and the clutch applies −77.7382 N m. The turbine receives their sum with opposite sign.

Use `torqueConverters` in a [scenario](SCENARIOS.md) or [reduced mechanism](MULTIBODY.md#torque-converters). Each descriptor has a unique `id` and three `ports` in **pump, turbine, stator** order. Use distinct rotary joint IDs in a scenario, rotary link IDs in a mechanism and live continuous-angle revolute or hinge handles with `addTorqueConverter(world, descriptor)`. Use `{ fixed: true }` for at most one stationary port. Each moving port acts between both bodies of its own bearing. Orient the axes for the same positive rotation.

### Capacity, multiplication and losses

Specify two independent arrays of [speed ratio, value] pairs. Each must start at ratio 0 and end at 1, with strictly increasing abscissas and finite positive values. PhysJS interpolates linearly.

- `capacityFactor` gives K in (rad/s)/√(N m). The pump torque magnitude is (speed / K)².
- `torqueRatio` gives T, the turbine torque divided by the pump load. T must be 1 at ratio 1. PhysJS rejects maps where r × T(r) exceeds 1 anywhere, including between sample points.
- `speedReference` defaults to `'pump'`, matching Chrono 10's use of the impeller shaft speed in the capacity formula. Select `'stator'` to use the pump speed relative to the stator. This option leaves map torque unchanged when a common angular speed is added to all three shafts.

Let u and v be the impeller and turbine speeds after subtracting stator speed. For positive u the reported speed ratio r is v/u and slippage is 1 − r. During forward flow use both curves at max(0, r). At stall the sample curves give K = 10 and T = 2. For an impeller running at 100 rad/s, a stationary turbine and grounded stator, the three signed map torques are [−100, 200, −100] N m and the absorbed power is 10 kW.

Above ratio 1 the turbine drives the pump. Look up K at max(0, 2 − r), set T to 1 and reverse both shaft torques. The stator receives zero. Negative u sets `wrongImpellerDirection` and suppresses torque. For |u| below 10⁻⁹ rad/s PhysJS reports zero speed ratio and suppresses fluid torque, including when impeller and stator rotate together. This last safeguard departs from the native moving-stator case, which can still generate torque at zero relative pump speed.

Use `evaluateTorqueConverter({ capacityFactor, torqueRatio, speedReference }, speeds)` for a bench calculation. It returns `speedRatio`, `slippage`, `reverseFlow`, `wrongImpellerDirection`, the interpolated coefficients, `flowTorques` and `powerLoss`. The latter is minus the dot product of torques and port speeds, in watts. This is instantaneous dissipated power. When `thermal` is configured this bench calculation samples the initial oil temperature without advancing it.

### Coupled solve and readback

For a signed pump load Q, the three torques are Q × [−1, T, 1 − T]. The solver samples the map before each velocity update. It uses one row with those coefficients and a signed impulse between zero and Q times the substep duration. The row shares its effective inertia and impulses with stops, clutches, gears and contacts. If taking the entire map load would reverse the row's relative velocity, the solver can reduce the load up to zero. This prevents excess energy at coarse steps or near synchronization. The frozen coefficients still approximate a changing flow. Use smaller steps to resolve fast transitions. Redundant lockup constraints can have nonunique individual reactions.

`getTorqueConverterState(world, id)` adds `positions`, `speeds`, `enabled`, `impulses` and `torques` to the current map. Read `torques` for applied mean torques over the last rigid solver substep. Read `flowTorques` for the instantaneous lookup at the current speeds. They generally differ during acceleration. Use `getJointReaction(world, handle, 'torqueConverter')` for the total fluid couple on that bearing in world axes. A paused body disables its converter and clears applied reactions. The instantaneous map remains available for inspection. Removing a bearing also removes its converters. `removeTorqueConverter(world, id)` detaches only the selected device. Scenario checkpoints retain maps, angles, velocities and applied reactions.

The model represents a steady-state characteristic map between existing shafts. Assign inertia to the shafts and use a separate clutch for lockup. The optional temperature calibration below modifies the capacity map. The model omits internal fluid inertia, a viscosity law, cavitation and valve dynamics.

### Independent converter measurements

The [tests](../../functions/tests/torque-converter.test.ts) cover [22 operating points](../../functions/tests/fixtures/chrono-converter-map.csv) and [45 motion samples](../../functions/tests/fixtures/chrono-converter-motion.csv) from Chrono 10.0.0 `ChShaftsTorqueConverter`. The probe uses the example curves as `ChFunctionInterp`, `ChSystemNSC`, PSOR with 300 maximum iterations, tolerance 10⁻¹³, relaxation 1 and 120 steps at 240 Hz. Pump, turbine and stator inertias are 1, 2 and 4 kg m². The angles start at zero. The stator is grounded except in the moving-stator run.

| Run | Initial shaft speeds (rad/s) | Pump and turbine loads (N m) | Observed at step 120 |
| --- | --- | --- | --- |
| Launch | 100, 0, 0 | 16, −6 | Turbine reaches 27.4758 rad/s |
| Overrun | 60, 120, 0 | −10, −8 | Pump reaches 72.9972 rad/s with zero stator torque |
| Counter-rotation | 80, −20, 0 | 0, 0 | Turbine reverses and reaches +2.8120 rad/s |
| Moving stator | 120, 35, 20 | 0, 0 | Stator slows to 15.3187 rad/s, total angular momentum remains 270 N m s |
| Lockup | 100, 40, 0 | 120, −30 | Parallel `ChShaftsClutch` limited to 180 N m engages from step 21. Both shafts reach 77.1622 rad/s |

Sample after steps 1, 10, 20, 21, 40, 60, 80, 100 and 120. The native getter supplies end-of-step map torques. The probe obtains applied fluid torques from inertia times shaft acceleration over the step, subtracting external and clutch torques. Across all motion samples, both rigid steppers with 32 solver iterations and the reduced solver differed by at most 1.28e−13 rad in angle, 3.70e−13 rad/s in speed, 7.82e−13 N m in map torque and 3.26e−12 N m in applied torque. These figures cover the measured curves and time step. The passive impulse bound can change the answer when the native explicit load would overshoot. Separate tests exercise the energy bound, a stalled turbine bearing against a wall, a blocked differential output and torque reactions on six moving rigid bodies.

### Converter oil temperature

Use [converter-oil.yaml](../../examples/converter-oil.yaml) with the loop above to see how slip heats the fluid before lockup. The `thermal` block applies to standalone rigid converters, reduced mechanisms, shared shaft networks and the wheeled `shaftDrive.converter`. Omit it to keep the original map and state layout.

```yaml
thermal:
  heatCapacity: 240
  ambientTemperature: 22
  initialTemperature: 50
  cooling: 18
  capacityScale: [[20, 0.96], [50, 1], [95, 1.09]]
```

The positive `heatCapacity` is in J/K. `ambientTemperature` defaults to 20 °C and `initialTemperature` defaults to ambient. `cooling` is the cooler's conductance in W/K, default zero. Optional `capacityScale` pairs temperatures in °C with positive multipliers of **K**. Provide at least two increasing temperatures. Linear interpolation holds the nearest value outside the range. Omitting the curve keeps the multiplier at one. At 95 °C this example multiplies K by 1.09, so the pump torque magnitude at fixed speeds falls to 1/1.09² of its reference value. Torque multiplication follows the existing ratio curve.

Each accepted slice samples the oil at its start. With signed shaft impulses J and entering and final speeds ω₀ and ω₁, fluid work is max(0, −J · (ω₀ + ω₁) / 2). The three components include a moving stator. Using applied impulses includes the finite-step reduction at synchronism. A locked bypass can transmit power without generating fluid work. Lockup clutch slip is separate. For an isolated set of shafts the work equals lost rotational energy. External loads or reversals inside the slice make it a midpoint estimate. Use short steps when changes in speed or temperature are rapid.

`getTorqueConverterState(...).thermal` and its reduced equivalents report temperature, `capacityScale`, and four energies in joules. `generatedHeat` accumulates fluid work. `rejectedHeat` records net heat to ambient. `gearboxHeat` measures the signed transfer to [circulating gearbox packs](VEHICLE.md#oil-circulation-between-converter-and-gear-packs) and is otherwise zero. The change in `storedEnergy` relative to ambient equals generated heat less both transfers. The isolated reservoir uses exact Newton cooling under uniform power over a slice. A disconnected converter continues to cool. Rigid TypeScript and Wasm steps use a private world copy for rollback when oil feedback is present. Checkpoints preserve all four energies.

#### Independent converter oil measurements

[Reference samples](../../functions/tests/fixtures/chrono-converter-oil.csv) and [tests](../../functions/tests/converter-oil.test.ts) repeat the five converter trajectories with the settings above. In Chrono 10.0.0, a host updates the native `ChShaftsTorqueConverter` capacity curve before each frame. It recovers fluid torque from measured shaft acceleration after removing the applied torque and clutch reaction. It integrates the heat equation in long double using eight fourth-order Runge–Kutta subdivisions per mechanical step. Chrono supplies the shaft mechanics. The oil calibration and thermal dynamics are external controls.

| Run, 0.5 s at 240 Hz | Fluid work | Heat to ambient | End temperature |
| --- | ---: | ---: | ---: |
| Launch | 2005.90 J | 296.02 J | 57.1245 °C |
| Overrun | 860.40 J | 264.54 J | 52.4828 °C |
| Counter-rotation | 1944.66 J | 292.14 J | 56.8855 °C |
| Moving stator | 1305.55 J | 282.61 J | 54.2623 °C |
| Lockup | 483.88 J | 261.77 J | 50.9254 °C |

Over all 600 samples in each of the rigid TypeScript, Wasm and reduced runs, peak differences were under 3.27 × 10⁻¹³ rad/s in speed, 4.10 × 10⁻¹² N m in torque, 1.91 × 10⁻¹¹ J in fluid work and 1.36 × 10⁻¹³ °C in oil temperature.

## Tension-only compliance

A rigid `rope` gains elasticity when given positive `stiffness` in N/m. Optional nonnegative `damping` in N s/m applies only to changes in extension. Omit both for a hard maximum length.

```ts
addJoint(world, {
  type: 'rope',
  bodyA: frame,
  bodyB: loadBody,
  anchorA: [0, 0],
  anchorB: [1.2, 0],
  maxLength: 1,
  stiffness: 100,
  damping: 3,
});
```

For extension `e = max(0, distance - maxLength)`, the implicit tension is `max(0, k * eNext + c * (eNext - e) / dt)`. A slack cable can start pulling within a step. Shortening can release tension and the cable never pushes. The solver linearizes the direction at the beginning of the step. Use smaller steps for rapid transverse motion. This two-anchor model omits cable mass, wrapping, sag and bending.

## Chrono measurements

[Recorded results](../../functions/tests/fixtures/chrono-transmission.json) use Project Chrono 10.0.0 `ChSystemNSC` with `ChLinkLockPulley` or `ChLinkLockGear`, phase enforcement off, zero gear pressure angle and maximum penetration recovery speed zero. Gravity, collision and sleep are off. The two body origins are 3 m apart along X, with shafts along Z. Masses are 2 and 4 kg, isotropic inertias are 3 and 1 kg m² and initial spins are 5 and 0 rad/s. Pulley B has radius 1 m. The step is 1/240 s.

| Ratio | Mounted input (rad/s) | Mounted belt output (rad/s) | Mounted gear output (rad/s) |
| ---: | ---: | ---: | ---: |
| 0.5 | 4.615384615 | 2.307692308 | −2.307692308 |
| 1 | 3.750000000 | 3.750000000 | −3.750000000 |
| 2 | 2.142857143 | 4.285714286 | −4.285714286 |

[Tests](../../functions/tests/transmission.test.ts) check speed at frame 60 for revolute mounts and the first impulse for free centres. Chrono first changed the velocities on frame 2. PhysJS responds on frame 1. The free tests also compare X and Y velocity of A. The sampled components match within 5 × 10⁻⁹ in SI units on both steppers. Recovery settings matter. With Chrono's default recovery speed, equal mounted pulleys gave 3.6 and 4.2 rad/s at frame 60. PhysJS enforces equal line speeds.

For the elastic rope, the tensioned segment of a Chrono `ChLinkTSDA` trajectory starts with a stationary 2 kg mass at 1.2 m, rest length 1 m, stiffness 100 N/m and damping 3 N s/m. At 0.1 s and 960 Hz Chrono gave 1.153862367 m and −0.853737029 m/s. PhysJS uses backward Euler and agrees within 0.25 mm and 0.004 m/s. Tests check convergence from 120 to 960 Hz. Separate analytical tests check release and slack take-up.
