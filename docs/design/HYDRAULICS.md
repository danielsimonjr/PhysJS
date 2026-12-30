# Hydraulic cylinders

The [carriage example](../../examples/hydraulic-ram.yaml) drives a 1000 kg slider with a double-acting cylinder. The same actuator accepts moving pins on two bodies in 2D or 3D. Spool position and oil pressures are separate from the rigid state.

```ts
import { readFileSync } from 'node:fs';
import { applyScenarioHydraulic, getPosition, loadScenario, step } from '@danielsimonjr/physjs';

const scene = loadScenario(readFileSync('examples/hydraulic-ram.yaml', 'utf8'), 'yaml');
const dt = 0.0001;
for (let i = 0; i < 180; i++) {
  applyScenarioHydraulic(scene, 'ram', 0.75, dt);
  step(scene.world, dt);
}
console.log(getPosition(scene.world, scene.bodies.get('carriage')!));
console.log(scene.hydraulics.get('ram')!.state);
```

## Control and attachment

Pass a signed valve command. Positive connects the pump to the piston side and the rod side to the tank. Negative reverses those connections. Inside the dead zone the valve closes and piston motion still changes both pressures. The spool follows the command clamped to [−1, 1] with a first-order lag. At 35 Hz the time constant is 1 / (2π × 35) seconds.

| Call | Result |
| --- | --- |
| `hydraulicResponse(options, state, motion)` | Instantaneous cylinder and cushion forces in N, valve flows in m³/s, spool rate and pressure rates in Pa/s |
| `stepHydraulicActuator(options, state, motion, dt)` | Same initial values plus a new `next` state after dt seconds |
| `getHydraulicMotion(world, attachment)` | Pin positions and axis as three-component vectors, stroke in m and speed in m/s |
| `applyHydraulicActuator(world, attachment, options, state, command, dt)` | Measures travel and queues the initial force at both pins. Returns the stroke, speed, force on B and the step result |
| `applyScenarioHydraulic(scene, id, command, dt)` | Applies the named cylinder and saves the next state for the following call |

For standalone calculations give `motion` as `{ stroke, speed, command }`. For bodies give `bodyA`, `bodyB`, local `anchorA`, local `anchorB` and `referenceLength` in metres. The stroke is current separation minus reference length. Speed includes both angular velocities. Positive force pushes B away from A. Loads act on dynamic bodies only. Static and kinematic pins carry the external reaction. For a track tensioner, place A on the chassis behind the idler along +Z, use the idler centre as B and set the initial separation as reference length. The actuator supplements any mechanical spring and damper already on that axle. The [idler example](../../examples/hydraulic-idler.mjs) runs a sprung axle and a closed track for 24 steps at 2 kHz. The idler moves outward by 15.74 µm. The example checks the pin gap and balances the entire assembly’s linear momentum in zero gravity.

For queued loads call once before each rigid step and retain `result.next` for standalone attachments. Named actuators do this automatically. Use `snapshotScenario` to save the world, spool and pressures together. The initial JSON or YAML document remains unchanged. The force uses the beginning of the interval. Repeat the control call at each smaller mechanical step when resolving fast hydraulic transients. Subdividing only the rigid integration holds the original force throughout.

## Coupled rigid step

Use `stepScenarioHydraulics` to solve cylinder forces, joint motion and chamber pressures together. It advances the world once. Supply a command for every named cylinder, including zero for a valve commanded closed. Apply other external loads before calling. The [3D relief example](../../examples/hydraulic-relief.yaml) opens the valve for 10 ms, closes it for 5 ms and reverses it for 15 ms.

```ts
import { readFileSync } from 'node:fs';
import { loadScenario, stepScenarioHydraulics } from '@danielsimonjr/physjs';

const scene = loadScenario(readFileSync('examples/hydraulic-relief.yaml', 'utf8'), 'yaml');
const hz = 4000;
let heat = 0;
for (let i = 0; i < 0.03 * hz; i++) {
  const ram = i < 0.01 * hz ? 0.75 : i < 0.015 * hz ? 0 : -0.5;
  const { results } = stepScenarioHydraulics(scene, { ram }, 1 / hz);
  heat += results.get('ram')!.reliefPower / hz;
}
console.log(heat); // About 4.934 J
```

Without a scenario, call `stepHydraulicWorld(world, [{ attachment, options, state, command }], dt)`. Supply all cylinders sharing the rigid world in one array. Retain `results[i].next` for the next step. Both APIs return the final force, flows, pressure rates and spool rate for each actuator. `forceOnB` is the vector used for mechanical integration. Its magnitude agrees with the absolute reported axial force to the solve tolerance. `speed` measures the stroke change per second. `terminalSpeed` is the instantaneous axial speed in the final world. These can differ for a prescribed pose target, a rotating anchor or contact relaxation. A prescribed target ends at rest even when it has displaced oil.

The solver uses a damped Newton iteration on the axial force of each cylinder. Each trial advances a copy of the original world with all pin forces and existing queued loads, including joint limits, contact reactions and warm starts. Pin forces act along the initial axis at the initial anchors. The equal and opposite forces have zero net moment. The pressure equations use final chamber volumes, the actual swept volume and end-of-step valve flow. The residual is the largest absolute difference between a trial force and the force from the resulting pressures, damping and cushions. Perturbing each force in turn accounts for couplings through common bodies and joints. Several cylinders use a dense MathTS linear solve.

An optional final argument accepts `forceTolerance` in N (default 1e−7), `maxIterations` (default 16), and `advance` (default `step` or supply `createWasmStepper()`). The return value reports `residual`, Newton `iterations` and rigid-step `evaluations`. A custom stepper must synchronously advance only its trial world by one dt and must be safe to repeat. Only the converged world is published. Reacquire any direct views into world storage after stepping. Rejected solves preserve pending forces, pose targets, events and fluid state. JSON and YAML use the same hydraulic bindings. `snapshotScenario` includes the current pressures and spool.

Each Newton update typically costs one trial rigid step per cylinder plus a step to check the correction. This is intended for small groups of actuators. Prefer the queued API above when cost matters more than resolving fluid feedback in the same step. The sweep check uses straight segments between pin positions and rejects travel through full compression even if both final chamber lengths would be positive. Large rotations and fast changes of contact or cushion state require smaller dt. If the initial trials overtravel, the Jacobian is singular or no correction reduces the residual, the step can fail. Reduce dt or use an appropriate force tolerance at the world’s length scale.

## Circuit and units

Supply `supply` and `tank` in Pa with supply greater than return. Initialize `state` with a `spool` in [−1, 1] and `pressures` for the piston and rod sides, in that order. Adding `throttle` requires a third pressure for its hose. These are signed gauge values. The model does not simulate vapor formation or leakage.

| Options | Default |
| --- | --- |
| `bore`, `rod` | Diameters 0.08 and 0.035 m |
| `lengths`, `hoses` | Oil lengths [0.15, 0.15] m and hose volumes [3.14e−5, 7.85e−5] m³ |
| `bulk` | Oil, hose and cylinder bulk moduli [1.5e9, 1.5e8, 3.15e10] Pa |
| `damping`, `cushion` | 100000 N s/m and [0.008 m clearance, 1e7 N/m, 5000 N s/m] |
| `spoolIntegration` | `implicit` for backward Euler on all fluid states. Use `exact` for exponential spool relaxation |
| `frequency`, `deadZone` | 35 Hz and 0.000001 of full travel |
| `ratedFlow`, `ratedPressure`, `transition` | 0.0004 m³/s at 3.5 MPa with linear flow below 0.2 MPa |
| `relief` | Omit for closed relief ports. Supply `piston`, `rod` or both with `crackingPressure` in Pa above tank and `conductance` in m³/(s Pa). |
| `throttle` | Omit for two hoses. Supply `volume` in m³. Optional `diameter`, `density`, `discharge`, `transition` default to 0.006 m, 850 kg/m³, 0.8 and 0.2 MPa |

Piston area is π times the squared bore divided by four. Rod-side area excludes the rod. Chamber length increases by stroke on the piston side and decreases by stroke on the rod side. End cushions add a restoring spring and damper at either limit. Both lengths must stay positive. Add mechanical travel stops sized to leave oil in both chambers.

Each chamber's compliance in m³/Pa sums oil compressibility over the total volume, wall compliance over cylinder volume, and hose compliance over hose volume. Divide net inflow minus the swept volume rate by this compliance to get the pressure derivative. Flows are positive into the piston and out of the rod. Following the measured [Chrono 10.0.0 circuit](https://github.com/projectchrono/chrono/blob/10.0.0/src/chrono/physics/ChHydraulicActuator.cpp), the third hose tracks the difference between directional inflow and throttled flow toward the piston. Its pressure does not feed back into the cylinder equation. This limits predictions for a physical series restriction.

### Relief to tank

Each optional valve vents only its own chamber. With chamber pressure p, tank pressure t, cracking differential d and conductance G, the outward flow is `G × max(0, p − t − d)`. This finite slope permits pressure above the threshold. At 6 MPa, the example’s piston valve discharges 0.25 L/s and dissipates 1475 W. A closed directional spool still permits relief. The valves have no separate poppet dynamics, hysteresis, flow saturation or return-line backpressure beyond the specified tank pressure.

The implicit update first solves with the vent shut. If the pressure would exceed the threshold, it solves the open branch including the extra conductance. The same monotone port equation then balances directional flow, piston displacement and discharge. `reliefFlows` gives positive piston and rod discharges in m³/s. `reliefPower` sums flow times the pressure drop to tank in W. `flows` retains its existing directional and throttle sign conventions. The queued and standalone calls report the initial power. The coupled step reports the final power, suitable for a backward Euler energy increment.

## Independent checks

The [32 native samples](../../functions/tests/fixtures/chrono-hydraulic.json) were collected with the Chrono 10.0.0 C++ library. For each of `ChHydraulicActuator2` and `ChHydraulicActuator3`, use a 12 MPa pump, 0.1 MPa return, 0.5 m initial pin spacing, and otherwise default component settings. Set the initial spool, chamber pressures and constant command to each row before initialization. The third pressure starts at zero. Set length to 0.5 m plus stroke and supply the speed. Update the actuator and record force, the two directional valve flows and the differential equation right-hand side. The [tests](../../functions/tests/hydraulics.test.ts) compare all 208 quantities including clipped commands, reversed flow, closed ports and both cushion directions.

For a fixed piston, start at [3.3, 4.4] MPa with zero spool and a constant 0.75 command. Classic fourth-order Runge–Kutta integration of Chrono's right-hand side at 64 and 128 kHz yielded 22529.555324 N after 10 ms. This compares the equations independently of the system integrator. Chrono's timestepper setting is significant. The default `ChSystemNSC` stepper with sparse QR gave 1077.36 N at 1 kHz and 0.378 N at 64 kHz. Select `EULER_IMPLICIT` as in the [Chrono actuator example](https://github.com/projectchrono/chrono/blob/10.0.0/src/demos/mbs/demo_MBS_hydraulic_actuator.cpp) with 50 maximum iterations and absolute tolerances 1e−4 and 1e2. With that change, `ChSystemNSC` and `ChSystemSMC` produced identical [transient measurements](../../functions/tests/fixtures/chrono-hydraulic-motion.json) at the recorded precision. The default PhysJS backward Euler update matches all eight fully implicit measurements within 0.001 N, 0.1 Pa and 1e−8 of full spool travel. It does not reproduce the default NSC stepper's trajectory.

PhysJS holds the sampled chamber geometry and velocity and solves each backward Euler pressure equation on the linear or square-root branch of its port law. The table shows the default fully implicit result and the optional `exact` spool setting for the same fixed piston. Both use end-of-step valve flow.

| Rate | Fully implicit force after 10 ms | Exact spool force after 10 ms | Fully implicit difference from RK4 |
| ---: | ---: | ---: | ---: |
| 1 kHz | 22642.86 N | 23688.95 N | 113.31 N |
| 4 kHz | 22559.31 N | 22836.74 N | 29.76 N |
| 16 kHz | 22537.06 N | 22607.46 N | 7.51 N |
| 64 kHz | 22531.44 N | 22549.10 N | 1.88 N |

## Coupled measurements

The [36 carriage samples](../../functions/tests/fixtures/chrono-hydraulic-coupled.json) come from Chrono 10.0.0 with `ChSystemSMC`, sparse QR and `EULER_IMPLICIT` with 100 maximum iterations and tolerances 1e−4 and 1e2. Use a fixed origin, a 1000 kg body at x = 0.5 m with principal inertias 50 kg m² and a prismatic joint along X. Gravity is −1.25 m/s² along X. Attach the actuator at both body origins with the pump, tank, pressures and command schedule in the relief example, omitting the relief valves. Sample at 5 ms intervals at 1, 2 and 4 kHz for each of `ChHydraulicActuator2` and `ChHydraulicActuator3`. The third hose has volume 4.71e−5 m³ and starts at zero pressure.

Across those rows, both PhysJS backends agreed within 1e−12 m, 2e−10 m/s, 0.00002 N and 0.004 Pa. The solve took at most two Newton updates per step. This measures agreement with the same backward Euler discretization. Changing the timestep changes the underlying trajectory.

The [rotating pin samples](../../functions/tests/fixtures/chrono-hydraulic-offset.json) use the same valve schedule on the two-chamber circuit, zero gravity and two free bodies. Their initial x coordinates are 0 and 0.5 m, masses 1000 and 2000 kg, principal inertias 100 kg m² and local pin Y offsets +0.2 and −0.1 m. The table gives maximum absolute differences from Chrono across both planar and spatial tests at 10, 20 and 30 ms. Freezing the pin direction for one interval introduces error as the bodies rotate.

| Rate | Position component | Angular speed | Force | Pressure |
| ---: | ---: | ---: | ---: | ---: |
| 1 kHz | 4.77 nm | 7.23e−7 rad/s | 0.0397 N | 3.40 Pa |
| 2 kHz | 2.37 nm | 3.84e−7 rad/s | 0.0263 N | 2.27 Pa |
| 4 kHz | 1.18 nm | 1.99e−7 rad/s | 0.0154 N | 1.32 Pa |

### Independent relief check

The stock Chrono cylinder used here has no chamber relief valve. The [relief reference](../../functions/tests/fixtures/chrono-hydraulic-vent.json) integrates a separate vent law with the C++ `ChHydraulicActuator2` right-hand side and `ChHydraulicCylinder::EvalForce`. To reproduce it, use the carriage and relief example including both valves. At each classical RK4 stage evaluate the piston pressure derivative with speed increased by its vent flow divided by piston area. Evaluate the rod pressure derivative separately with speed decreased by its vent flow divided by rod-side area. These extra swept volumes withdraw oil. Use the actual carriage speed for rod force and integrate carriage motion, chamber states, both discharged volumes and vent power together.

At 256 kHz the piston and rod valves discharged 0.55396 and 0.44977 mL respectively. Total dissipation was 5.48485072 J, within 0.0000002 J of the 128 kHz run. The PhysJS backward Euler estimate at 1 kHz was about 34% low. The [tests](../../functions/tests/hydraulic-step.test.ts) check convergence of both discharged volumes, heat, speed and stroke, together with a discrete energy balance for two stiff cylinders sharing one carriage.

| Rate | Final stroke | Final speed | Dissipation over 30 ms |
| ---: | ---: | ---: | ---: |
| 1 kHz | 0.44236 mm | −0.059971 m/s | 3.62723 J |
| 2 kHz | 0.44517 mm | −0.065910 m/s | 4.44945 J |
| 4 kHz | 0.44654 mm | −0.069335 m/s | 4.93364 J |
| 8 kHz | 0.44721 mm | −0.071176 m/s | 5.20084 J |
| RK4 at 256 kHz | 0.44789 mm | −0.073113 m/s | 5.48485 J |
