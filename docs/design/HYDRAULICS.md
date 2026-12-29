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

Call once before each rigid step and retain `result.next` for standalone attachments. Named actuators do this automatically. Use `snapshotScenario` to save the world, spool and pressures together. The initial JSON or YAML document remains unchanged. The force uses the beginning of the interval. Repeat the control call at each smaller mechanical step when resolving fast hydraulic transients. Subdividing only the rigid integration holds the original force throughout.

## Circuit and units

Supply `supply` and `tank` in Pa with supply greater than return. Initialize `state` with a `spool` in [−1, 1] and `pressures` for the piston and rod sides, in that order. Adding `throttle` requires a third pressure for its hose. These are signed gauge values. The model does not simulate vapor formation, leakage or relief valves.

| Options | Default |
| --- | --- |
| `bore`, `rod` | Diameters 0.08 and 0.035 m |
| `lengths`, `hoses` | Oil lengths [0.15, 0.15] m and hose volumes [3.14e−5, 7.85e−5] m³ |
| `bulk` | Oil, hose and cylinder bulk moduli [1.5e9, 1.5e8, 3.15e10] Pa |
| `damping`, `cushion` | 100000 N s/m and [0.008 m clearance, 1e7 N/m, 5000 N s/m] |
| `spoolIntegration` | `implicit` for backward Euler on all fluid states. Use `exact` for exponential spool relaxation |
| `frequency`, `deadZone` | 35 Hz and 0.000001 of full travel |
| `ratedFlow`, `ratedPressure`, `transition` | 0.0004 m³/s at 3.5 MPa with linear flow below 0.2 MPa |
| `throttle` | Omit for two hoses. Supply `volume` in m³. Optional `diameter`, `density`, `discharge`, `transition` default to 0.006 m, 850 kg/m³, 0.8 and 0.2 MPa |

Piston area is π times the squared bore divided by four. Rod-side area excludes the rod. Chamber length increases by stroke on the piston side and decreases by stroke on the rod side. End cushions add a restoring spring and damper at either limit. Both lengths must stay positive. Add mechanical travel stops sized to leave oil in both chambers.

Each chamber's compliance in m³/Pa sums oil compressibility over the total volume, wall compliance over cylinder volume, and hose compliance over hose volume. Divide net inflow minus the swept volume rate by this compliance to get the pressure derivative. Flows are positive into the piston and out of the rod. Following the measured [Chrono 10.0.0 circuit](https://github.com/projectchrono/chrono/blob/10.0.0/src/chrono/physics/ChHydraulicActuator.cpp), the third hose tracks the difference between directional inflow and throttled flow toward the piston. Its pressure does not feed back into the cylinder equation. This limits predictions for a physical series restriction.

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
