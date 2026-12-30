# Mapped engines and automatic transmissions

The [mapped engine example](../../examples/vehicle-powertrain.json) adds engine braking, automatic forward gears and a torque-limited clutch to the [four-wheel controller](VEHICLE.md). The [road scenario](../../examples/vehicle-automatic.yaml) uses the same maps with a 4:1 final drive and 1800 N m service brakes. Existing configurations without `automatic` retain manual selection, the idle floor and the full-throttle curve with fuel cutoff.

```ts
import { readFileSync } from 'node:fs';
import {
  applyVehicle, getPosition, loadScenario, snapshotScenario, step,
} from '@danielsimonjr/physjs';

const source = readFileSync('examples/vehicle-automatic.yaml', 'utf8');
const scene = loadScenario(source, 'yaml');
const controller = scene.controllers.get('road');
if (controller?.type !== 'wheeled') throw new Error('Missing road car');
const car = controller.vehicle;
let saved: Uint8Array | undefined;
for (let i = 0; i < 1000; i++) {
  const input = {
    gear: 'auto' as const, steering: 0,
    throttle: i < 700 ? 1 : 0, brake: i < 700 ? 0 : 0.75,
  };
  const report = applyVehicle(scene.world, car, input, 0.005);
  step(scene.world, 0.005);
  if (report.powertrain!.shifted) {
    saved = snapshotScenario(scene);
    console.log(i, report.powertrain!.gear, report.rpm);
  }
}
console.log(getPosition(scene.world, car.chassis));
```

In the 5 s example the vehicle upshifted from first to second at 1.350 s, reached 12.070 m/s and travelled 36.984 m. Applying the brakes at 3.5 s reduced speed to 6.478 m/s at the end. A Wasm replay from the first shift reproduced each subsequent TypeScript world checksum and wheel state. These are PhysJS road measurements. The independent Chrono tests below use a dynamometer.

## Configure the engine and gearbox

Select an inertial tyre and supply `wheelInertia` in kg m². As in the four-wheel controller, `gears` holds positive forward reductions and `reverseRatio` gives the magnitude of reverse. Multiply by `finalDrive` to get engine speed divided by mean driven wheel speed. Chrono's simple gearbox uses the reciprocal convention.

| Setting | Meaning |
| --- | --- |
| `torqueCurve` | Full-throttle pairs of engine rpm and signed N m. |
| `automatic.closedThrottle` | Zero-throttle pairs in the same units, normally negative for engine braking. |
| `automatic.maxRpm` | Upper map speed. Defaults to the last full-throttle knot. |
| `automatic.shiftBands` | One [downshift rpm, upshift rpm] pair for each forward gear. |
| `automatic.shiftTime` | Torque interruption between engaged ratios in seconds, default 0. |
| `automatic.clutchTorque` | Optional positive capacity in N m. This selects the inertial engine model. |
| `drivetrainInertia` | Positive flywheel inertia in kg m² for the physical clutch. Omit for the simple map. |
| `automatic.initialSpeed` | Physical flywheel speed in rad/s at creation, default 0. |

Each curve requires at least two strictly increasing, nonnegative rpm values. The two maps may have different knots. Sample the engine speed clamped to [0, maxRpm], interpolate each map linearly and hold the nearest endpoint outside the knots. Blend the two torques by `throttle` in [0,1]. Negative output can overrun and brake the wheels. A speed cap bounds the map lookup only. Supply a negative high-speed torque to limit rotor speed under sustained throttle.

Use `gear: 'auto'` for forward automatic selection. Starting in first, the previous gearbox input speed selects one upshift above the upper band or one downshift below the lower band. At an exact threshold the gear stays unchanged. Choose bands with hysteresis after applying the change in ratio. A numeric gear holds that selection, including −1 for reverse and 0 for neutral. Selecting automatic from either starts in first. The gear changes at the beginning of an interruption. Further automatic shifts wait until the timer expires. A new manual request can override the selection. Neutral releases immediately.

The report's `powertrain` includes `gear`, `shifted`, `ratio`, effective `engagement`, sampled `rpm`, signed `engineTorque`, `inputTorque` reaching the gearbox and `outputTorque` at the driven wheels before the axle split. Torque units are N m. A final partial interval scales engagement by the fraction of the step remaining after the interruption. For example a 42.5 ms shift at 200 Hz yields eight fully open intervals followed by one half-capacity interval.

## How torque reaches the wheels

**Simple mapped assembly.** Without `clutchTorque`, the engine and transmission exchange their previous outputs once per tick as measured in Chrono 10. The engine samples the last gearbox speed. The transmission uses the last engine torque. Both initial values are zero. The gearbox takes the absolute output speed and applies the signed reduction, giving a negative shaft sample in reverse. The engine clamps that sample to zero. This reproduces the measured simple-map reverse convention. PhysJS sets neutral torque and shaft speed to exactly zero. Gear efficiency scales the transmitted torque in the simple model.

**Physical engine and clutch.** Set a positive `clutchTorque`, `drivetrainInertia` and `efficiency`. Supply a `clutch` command in [0,1] for the fraction of available pressure, with 1 fully applied by default. The engine samples the current flywheel and applies torque even with the clutch open. Both rotor and output speeds are signed, including when rolling backwards. The flywheel is transverse along local +X. Its angular momentum change reacts on the chassis in addition to the wheel spin reactions. The vehicle does not also add the flywheel inertia to each wheel.

For a torque fraction `sᵢ` at wheel i and equal spin inertia `I`, the output speed is `ω = Σ sᵢ ωᵢ` and the equivalent driven inertia is `Jₒ = I / Σ sᵢ²`. Apply engine torque first to obtain the free rotor speed `u = ωₑ + Δt Tₑ / Jₑ`. For signed reduction R and unit efficiency the clutch projects the speed difference with

```text
d = u − R ω
K = 1 / Jₑ + R² / Jₒ
p = clamp(d / K, −capacity × engagement × Δt, capacity × engagement × Δt)
ωₑ' = u − p / Jₑ
Toutput = R p / Δt
slipWork = p (d − K p / 2)
```

The reported `slipWork` includes the impulse that completes a lock. It accumulates as `state.clutchHeat` in joules. With efficiency below unity, scale the output torque and the reflected term of K by efficiency under drive and its reciprocal under back-drive. The sign follows mean shaft work during the impulse. If the step spans a reversal with no consistent direction, use a lossless gear impulse for that step. `gearLoss` reports this separate dissipation in joules. The measured loss and slip work close the free rotor and driven-inertia energy balance before tyre contact.

The projected impulse accounts for free shaft inertia. The wheel solve applies road torque, rolling drag and service brakes afterwards, so these loads influence clutch slip at the next sample. A fully applied clutch can slip under overload. A loaded wheel may differ from exact synchronization by a finite step. Reduce the step near rapid transitions. The reduced engine omits gyroscopic precession, idle regulation, governor dynamics, hydraulic shift logic, a torque converter and thermal fade. The standalone [shaft components](TRANSMISSIONS.md) support more detailed mechanisms.

## Checkpoint and standalone use

`getVehicleState` and `setVehicleState` include selected gear, time remaining in the shift, previous shaft speed and torque, and optional physical rotor speed and accumulated clutch heat. Save these with the world or use `snapshotScenario` and `restoreScenario`. A failed load or invalid state leaves the wheel and powertrain histories untouched.

For another load, create a detached controller with `createMappedPowertrain({ torqueCurve, gears, reverseRatio, finalDrive, efficiency, automatic, drivetrainInertia, outputInertia })`. Supply both inertias only with the physical clutch. Measure speed in rad/s at the load after the final reduction. For example, a [tracked drive](TRACKS.md#differential-drive-and-individual-brakes) exposes this speed at its carrier.

```ts
const speed = getTrackDriveState(world, drive).differential.speeds[0]!;
const result = previewPowertrain(engine, { speed, gear: 'auto', throttle: 0.8 }, dt);
applyTrackDrive(world, drive, { torque: result.outputTorque, lock: 0.3 });
step(world, dt);
setPowertrainState(engine, result.state);
```

`previewPowertrain` returns a proposed state without advancing. `advancePowertrain` commits immediately. Save `engine.state` with the load checkpoint. A standalone controller returns generalized torque only. Its caller supplies any engine mount reaction and an equivalent output inertia for the physical clutch.

## Independent measurements

The [map samples](../../functions/tests/fixtures/chrono-powertrain-map.csv) come from Chrono 10.0.0 `ChEngineSimpleMap`, `ChAutomaticTransmissionSimpleMap` and `ChPowertrainAssembly`. Across 56 prescribed speed samples, including exact thresholds, reverse, neutral, overrun and manual holds, the maximum absolute error in the sampled speed and torque channels was below 6 × 10⁻¹⁴ in SI units. Chrono's near-zero neutral values were below 10⁻¹⁸.

The [drive histories](../../functions/tests/fixtures/chrono-powertrain-drive.csv) use a 1.2 kg m² output shaft. The PhysJS comparison drives four equal airborne wheels of 0.3 kg m² each. The first case uses the native simple assembly directly, then a 75 N m opposing load. The second uses a separate 0.2 kg m² flywheel and a 190 N m `ChShaftsClutch`. The probe reflects the output inertia through the selected ratio and commands a 42.5 ms release externally. This timed clutch is an experiment assembled from native components. Chrono's simple automatic transmission alone has no such clutch.

| Case at 200 Hz | Samples | Shift step indices, starting at 0 | Peak output speed error | Peak output torque error |
| --- | ---: | --- | ---: | ---: |
| Simple assembly, 620 steps | 43 | 33, 100, 451, 585 | 8.3 × 10⁻¹³ rad/s | 2.0 × 10⁻¹³ N m |
| Flywheel and clutch, 1720 steps | 99 | 84, 166, 1411 | 2.1 × 10⁻¹² rad/s | 4.1 × 10⁻¹² N m |

The physical case accumulated 10634.94 J of modeled slip work. [Regression tests](../../functions/tests/vehicle-powertrain.test.ts) check the sampled histories, passive energy loss, wheel and flywheel momentum, partial engagement, rejected inputs, and a loaded checkpoint spanning a shift. The shaft comparison measures the specified one-dimensional loads. It does not validate production shift calibration or complete road dynamics against Chrono.

## Combustion engines on physical shafts

The [shaft engine example](../../examples/shaft-engine.yaml) cranks a flywheel, drives a turbine through a slipping [torque converter](TRANSMISSIONS.md#hydrodynamic-torque-converters) and lets the engine block turn under the opposite torque. The three rotor inertias are 0.28, 4 and 1.8 kg m². The example uses ordinary rigid joints. It needs no vehicle controller. These components can also share a [reduced shaft network](MULTIBODY.md#shaft-networks-across-mechanisms) with gears, clutches and stops.

```ts
import { readFileSync } from 'node:fs';
import {
  applyTorque, getJointCoordinate, getShaftEngineState, loadScenario,
  setClutch, setShaftEngine, step,
} from '@danielsimonjr/physjs';

const { world, bodies, joints } = loadScenario(
  readFileSync('examples/shaft-engine.yaml', 'utf8'), 'yaml'
);
for (let i = 0; i < 648; i++) {
  setShaftEngine(world, 'diesel', {
    ignition: i < 384 || i >= 516,
    starter: i < 72 || (i >= 516 && i < 600),
    throttle: i >= 108 && i < 264 ? 0.8 : i >= 264 && i < 312 ? 0.35 : 0,
  });
  setClutch(world, 'brake', { modulation: i >= 432 && i < 510 ? 1 : 0 });
  for (const [id, drag] of [['turbine', 4], ['block', 8]] as const) {
    const rate = getJointCoordinate(world, joints.get(id)!).speed;
    applyTorque(world, bodies.get(id)!, [-drag * rate]);
  }
  step(world, 1 / 240);
}
console.log(getShaftEngineState(world, 'diesel'));
```

### Connecting the engine

Set `shaftEngines` on a JSON or YAML scenario, on a `createMultibody` model, or inside `reduced.shaftNetwork`. The [three-mechanism JSON example](../../examples/reduced-engine.json) uses a separate tree per shaft. Load it with `loadScenario(text, 'json')` and advance the entire assembly with `stepScenarioReduced(scene, 1 / 240)` once per frame. Each descriptor needs a unique engine `id`, two `ports` in crank and block order, and a `torqueCurve`. Both ports measure angular motion relative to their own bearing supports. Choose consistent positive axes. Use `{ fixed: true }` for a grounded block. Inertias belong to the bodies or links. Include the flywheel inertia exactly once.

| Assembly | Ports | Command | Readback |
| --- | --- | --- | --- |
| Rigid scenario | Joint IDs | `setShaftEngine(world, id, command)` | `getShaftEngineState(world, id)` |
| Reduced model | Rotary link IDs | `setMultibodyShaftEngine(model, id, command)` | `multibodyShaftEngineState(model, id)` |
| Shared reduced network | Bound port IDs | `setMultibodyShaftNetworkEngine(network, id, command)` | `multibodyShaftNetworkState(network).shaftEngines.get(id)` |

Use `addShaftEngine(world, descriptor)` with live continuous-angle hinge or revolute handles. Named scenarios enable winding automatically. `removeShaftEngine(world, id)` detaches an engine. Removing a bearing also detaches the engines on that bearing. Disabling an attached rigid body clears the reactions and suspends the engine while preserving the intake and running state.

### Torque maps and control

All shaft map speeds and thresholds here use **rad/s**. Each curve consists of at least two `[speed, torque]` pairs with strictly increasing speeds from zero. Interpolation is linear and the last value is held past the last point. Use nonnegative gross combustion torques in N m in `torqueCurve`. Optionally supply `lossCurve` starting at `[0, 0]` with nonpositive drag torques. Losses persist after shutdown. Reverse rotation mirrors drag and suppresses combustion.

Commands update any subset of `throttle` (0 to 1, initially 0), `ignition` (initially true) and `starter` (initially false). The initial settings go directly on the descriptor. With no `governor`, combustion follows throttle immediately whenever ignition is on and crank speed relative to the block is nonnegative. Add a governor for starter, idle and stalling behavior.

| Governor setting | Response |
| --- | --- |
| `starterTorque`, `starterSpeed` | With starter on, maximum torque at rest or in reverse, falling linearly to zero at the positive free speed. Independent of ignition. |
| `fireSpeed`, `stallSpeed` | An engine starts with ignition on at or above the firing speed. It stops below the positive stall speed or on ignition cut. Stall speed must be lower than firing speed. |
| `idleSpeed`, `idleGain` | While running, the minimum throttle equals gain times idle speed deficit, clamped to [0, 1]. Gain has units s/rad. Idle speed must be at least firing speed. Sustained loads can cause idle droop. |
| `responseTime` | Intake time constant in seconds. Zero gives immediate response. |
| `cutoffSpeed` | Optional fuel cut at or above a speed greater than idle. The running latch stays set until stall or ignition cut. |

At each substep the solver samples relative speed before applying torques and computes the running latch and requested opening. For a constant request u over h seconds and time constant τ, the end opening is u + (old − u) exp(−h/τ). Combustion uses the **interval mean** u + (old − u) τ (1 − exp(−h/τ)) / h. Ignition cut and stall suppress combustion immediately and let the charge decay. The starter and combustion torques drive the crank and oppose the block. A bounded drag impulse shares the effective inertia and constraints with other devices. It can release to avoid driving the relative rate through zero. Use small steps for fast accelerations and speed threshold crossings.

Read `command`, `running`, `opening`, `relativeSpeed`, port `speeds` and `positions`, and applied `combustionTorque`, `starterTorque`, `lossTorque`, `torques` and `impulses`. The latch reflects the last sampled speed. The rigid readback covers the last solver substep, and reduced reactions cover the accepted step. On a rigid bearing `getJointReaction(world, handle, 'shaftEngine')` isolates all engine torques. Changing controls clears stale engine reactions. Checkpoints retain commands, intake, running latch and signed load channels. A rigid world with engines takes a trial copy during stepping so a failed solve can discard history and motion together. Save with `snapshotScenario` and resume with `restoreScenario`. Apply subsequent external loads and future control changes again.

### Independent shaft measurements

The [regressions](../../functions/tests/shaft-engine.test.ts) sample [Chrono 10.0.0 traces](../../functions/tests/fixtures/chrono-shaft-engine.csv). All cases used a native NSC system with PSOR, 300 maximum iterations, relaxation 1, tolerance 10⁻¹³ and 240 Hz stepping. Two native `ChShaftsThermalEngine` maps supplied combustion and losses between crank and block. The free-block case started at 120 and 15 rad/s with throttle 0.6, 0 and 0.35 for 48 frames each. The loaded cases added native `ChShaftsTorqueConverter` and `ChShaftsClutch` with the control schedule above. A separate host controller supplied starter torque, firing logic and idle control. It integrated intake charge and its area with 32 RK4 increments per frame. These controls test a composed driveline.

Peak absolute differences over every frame of the external traces, across rigid TypeScript, rigid Wasm and reduced solves, rounded up.

| Run | Frames | Shaft angle (rad) | Shaft speed (rad/s) | Combustion (N m) | Converter (N m) | Brake (N m) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Free block, engine only | 144 | 2 × 10⁻¹³ | 6 × 10⁻¹³ | 1 × 10⁻¹³ | — | — |
| Grounded block, converter | 648 | 0.000312 | 0.00633 | 0.00351 | 0.426 | 0.411 |
| Moving block, converter | 648 | 0.00281 | 0.00828 | 0.00454 | 0.387 | 0.327 |

All firing decisions agreed. The maximum opening difference was 0.000031. Differences grow near brake-induced overrun, where PhysJS releases fluid torque at synchronism. With the crank locked to a rotating block, PhysJS suppresses flow at zero relative pump speed. The native moving-block run still produced a 0.1171 N m pump load at frame 477. The model resolves mean shaft torques. Cylinder firing pulses, fuel and thermal dynamics, electrical starter supply and hydraulic shift control remain outside its scope. The wheel controller's `automatic` path is separate.

## Stepped shaft gearboxes

The [rigid automatic example](../../examples/shaft-gearbox.yaml) drives a three-speed transmission with a 44 N m engine. The [reduced example](../../examples/reduced-gearbox.json) puts the input and output on different mechanisms. Both let the input accelerate independently while the transmission opens, exchange angular momentum through a synchronizer and transmit the case reaction. They use the shaft solver and can share bearings with a converter, differential, engine or brake.

```ts
import { readFileSync } from 'node:fs';
import {
  applyTorque, getShaftGearboxState, loadScenario, setShaftEngine, step,
} from '@danielsimonjr/physjs';

const { world, bodies } = loadScenario(
  readFileSync('examples/shaft-gearbox.yaml', 'utf8'), 'yaml'
);
for (let i = 0; i < 720; i++) {
  const b = getShaftGearboxState(world, 'box');
  setShaftEngine(world, 'motor', { throttle: i < 390 ? 1 : 0 });
  const load = i >= 390 && i < 600 ? 105 : 0;
  applyTorque(world, bodies.get('input')!, [-0.04 * b.speeds[0]!]);
  applyTorque(world, bodies.get('output')!, [-0.45 * b.speeds[1]! - load]);
  step(world, 1 / 120);
  const next = getShaftGearboxState(world, 'box');
  if (next.phase !== b.phase) console.log(i + 1, next.gear, next.target, next.phase);
}
```

The example starts opening for upshifts at frames 81 and 202, and for downshifts at frames 483 and 534. The test load is a signed torque. It can drive the shafts backward through zero. For a passive service brake, connect a [clutch](TRANSMISSIONS.md#shaft-clutches-and-brakes) to ground instead.

### Configuration and control

Provide `shaftGearboxes` in a named scenario, in a multibody model or in a shared [shaft network](MULTIBODY.md#shaft-networks-across-mechanisms). Each entry requires an `id` and three distinct `ports` in **input, output, case** order. For a fixed case use `{ fixed: true }` on the last port. Each speed is relative to its own bearing support. Choose consistent axis directions and assign the inertias to the shafts.

| Setting | Meaning |
| --- | --- |
| `gears` | Strictly decreasing positive input/output speed reductions for forward gears 1 through N. A reduction of 3.5 multiplies output torque by 3.5. |
| `reverseRatio` | Optional positive magnitude for reverse. The internal reduction is negative. |
| `selector` | `'auto'`, a forward gear number, 0 for neutral or −1 for reverse. Initially engaged in the selected gear or first for auto. Defaults to auto with shift bands and first otherwise. |
| `shiftBands` | Required for automatic operation. One nonnegative [downshift, upshift] pair per forward gear in rad/s of input speed relative to the case. |
| `torqueLimit`, `synchronizerTorque` | Positive input-referred capacities in N m. The synchronizer capacity cannot exceed the fully applied limit. |
| `syncTolerance` | Speed mismatch allowed for handoff in rad/s, default 10⁻⁶. A small floating-point tolerance applies near zero. |
| `releaseTime`, `neutralTime`, `engageTime` | Nonnegative opening, open and closing durations in seconds. Default zero. |
| `minimumHold` | Minimum time in seconds after full engagement before an automatic selection. Default zero. |

Control a rigid transmission with `setShaftGearbox(world, 'box', 2)` to request second gear, or `setShaftGearbox(world, 'box', 'auto')` to resume automatic operation. Named scenarios enable winding on the referenced joints. For programmatic assembly pass continuous-angle hinge or revolute handles to `addShaftGearbox`. Use `removeShaftGearbox` to detach a transmission. Removing a bearing detaches affected transmissions. Disabling a body suspends the shift and clears applied reactions.

For one tree use `setMultibodyShaftGearbox(model, id, selector)` and `multibodyShaftGearboxState(model, id)`. Across trees use `setMultibodyShaftNetworkGearbox(network, id, selector)` and `multibodyShaftNetworkState(network).shaftGearboxes.get(id)`. Advance the reduced example with `stepScenarioReduced(scene, dt)`. Both JSON and YAML support the same settings.

An automatic shift needs the current gear fully applied, the hold timer satisfied and slip inside the synchronization tolerance. A speed strictly above the upper band requests one higher gear. A speed strictly below the lower band requests one lower gear. For adjacent gears i and j the next downshift point divided by gⱼ must be lower than the previous upshift point divided by gᵢ. This preserves hysteresis at the output after the ratio changes.

### What the phases do

1. **Releasing** lowers the old gear's torque capacity linearly to zero.
2. **Selecting** leaves the input and output uncoupled. No angular offset is saved.
3. **Synchronizing** applies at most `synchronizerTorque` through the target reduction. It stays active until actual relative slip falls inside the tolerance. Opposing loads can prevent completion indefinitely.
4. **Engaging** raises capacity from the synchronizer limit to the full limit. **Engaged** holds full capacity. The pack can still slip under overload.

Each substep selects at most one ratio. Linear ramps use the exact mean capacity over the substep including any interval at the end of the ramp. The next phase begins at a sample boundary, so a timed phase can overrun by less than a substep. A neutral request releases immediately on the next solve. A new manual gear request during release or selection retargets that phase. During synchronization or engagement it opens the pack and returns to selection. Reverse can be requested while moving. Provide a direction interlock at the controls if needed.

For reduction g, the friction row measures slip s = (ωᵢₙ − ωcase) − g (ωₒᵤₜ − ωcase). Its impulse λ is bounded by the current capacity times the step duration. It applies λ × [1, −g, g − 1] to the three ports. These impulses sum to zero including the case. The friction row uses the same constrained response as other loads and stops. In a free assembly with independent inertias the inverse effective inertia is 1/Iᵢₙ + g²/Iₒᵤₜ + (g − 1)²/Icase. A grounded port contributes zero inverse inertia.

Read the sampled `gear`, pending `target`, signed `ratio`, `phase`, `phaseTime`, `selector`, `capacity`, `shiftCount`, `slipSpeed` and `slipWork` alongside port positions, speeds, torques and impulses. Gear 0 and slip 0 denote an open transmission. The counter counts changes of target, including neutral requests. The work estimate accumulates max(0, −λ (s₀ + s₁) / 2) in joules. It equals the kinetic energy lost in an isolated synchronization. Under applied loads or a change of slip direction within one step it is a trapezoidal estimate. There is no pack heating or wear feedback. A rigid reaction covers the last solver substep. A reduced reaction covers the complete accepted step. On a shared bearing `getJointReaction(world, handle, 'shaftGearbox')` isolates gearbox loads. As with a shaft engine, a rigid step uses a private world copy. Checkpoints preserve pending selections, phase time, slip work and reactions, including a partially completed shift.

### Independent gearbox measurements

The [native samples](../../functions/tests/fixtures/chrono-shaft-gearbox.csv) and [regressions](../../functions/tests/shaft-gearbox.test.ts) use Chrono 10.0.0 with one `ChShaftsThermalEngine`, four permanent `ChShaftsGearbox` idlers on a fixed support and four separate `ChShaftsClutch` packs. An independent host selector commands one pack at a time. The phase logic is a control experiment assembled from native components. The solver uses NSC, PSOR relaxation 1, tolerance 10⁻¹², at most 1600 iterations and 120 Hz integration.

The native input inertia is 0.22 kg m². Four 0.04 kg m² idlers rotate at [3.5, 2, 1.2, −3] times output speed even with their packs open. The output inertia in the compact model is 2.4 + Σ Iₖ gₖ² = 3.4676 kg m². With output acceleration α, add α Σ Iₖ gₖ² to the raw native output torque and α Σ Iₖ gₖ (1 − gₖ) to the raw native case torque to compare the three-port readback. The tests also reconstruct the raw native reactions. This scalar inertia reduction assumes a stationary case. For a moving case, the model treats each supplied port inertia directly and omits the cross-inertia of separate idlers.

| Native trajectory | Steps | Peak shaft speed error | Peak port torque error | Peak work error |
| --- | ---: | ---: | ---: | ---: |
| First to second, neutral, reverse and back to first | 320 | 2.54 × 10⁻¹² rad/s | 2.62 × 10⁻¹⁰ N m | 1.76 × 10⁻¹⁰ J |
| Engine launch, two upshifts and two loaded downshifts | 720 | 1.68 × 10⁻¹² rad/s | 7.96 × 10⁻¹¹ N m | 1.04 × 10⁻¹⁰ J |

These bounds cover every frame in separate TypeScript, Wasm and reduced runs. The selected gear, target and phase agreed throughout. The native manual and automatic runs accumulated 3568.12 and 343.38 J by the same work estimate. Separate analytical checks cover angular momentum, kinetic energy, direct drive, reversed torque and a free case. This lumped model omits tooth impacts, overlapping power shifts, hydraulic actuation and production shift calibration. The wheel controller's `automatic` settings remain independent.
