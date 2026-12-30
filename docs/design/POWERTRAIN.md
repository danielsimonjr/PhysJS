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
