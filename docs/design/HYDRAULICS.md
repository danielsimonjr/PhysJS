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
| `applyHydraulicActuator(world, attachment, options, state, command, dt)` | Measures travel and queues the initial force at both pins. For cavitation, it predicts the final stroke from the measured speed. Returns the stroke, speed, force on B and the step result |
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

## Shared pressure supply

Use a `hydraulicRail` when several loaded cylinders draw from a finite oil volume. The inlet valve meters oil between the rail and either the pump or the tank. Opening one cylinder's valve can lower the pressure available to all the others. A load can also force oil back into the line. Without a rail, each actuator retains its constant supply pressure.

The [two-strut example](../../examples/hydraulic-rail.json) charges, holds, vents and recharges a shared line while two loaded valves reverse. The piston chambers also exchange oil through a 1.5 mm [cross-link](#cross-linked-suspension).

```ts
import { readFileSync } from 'node:fs';
import { loadScenario, stepScenarioHydraulics } from '@danielsimonjr/physjs';

const s = loadScenario(readFileSync('examples/hydraulic-rail.json', 'utf8'));
let heat = 0;
for (let ms = 0; ms < 48; ms++) {
  const L = ms < 12 ? 0.75 : ms < 32 ? -0.55 : 0.5;
  const R = ms < 8 ? 0 : ms < 24 ? 0.8 : ms < 36 ? -0.65 : 0.2;
  const railCommand = ms < 12 ? 0.85 : ms < 20 ? 0 : ms < 28 ? -0.6 : ms < 44 ? 1 : 0;
  const out = stepScenarioHydraulics(s, { L, R }, 0.001, { railCommand });
  const rail = out.rail!;
  heat += (rail.valvePower + rail.reliefPower) * 0.001;
  if (ms === 27) console.log(rail.next.pressure / 1e6); // about 6.17 MPa
}
console.log(heat); // about 89.43 J
```

All cylinder settings must have the same nominal `supply` and `tank` pressures. The rail supplies all cylinders in the call. Each directional valve uses the current rail pressure on its supply side, including the rod side after reversal. The other side still returns to tank. The solver couples all chamber and rail pressures in the same implicit trial with the end motion of the actuator pins. It also supports relief and the optional third hose.

| Call | Inputs and restart |
| --- | --- |
| `stepHydraulicNetwork(cylinders, links, dt, rail)` | Prescribed piston motion. Supply `rail` as `{ options, state, command }`. Pass `[]` if no cross-links are present. |
| `stepHydraulicWorld(world, drives, dt, { rail, links })` | Coupled motion. As in the prescribed call, retain `out.rail.next` and every `out.results[i].next` for the next step. |
| `stepScenarioHydraulics(scene, commands, dt, { railCommand })` | Set `hydraulicRail: { options, state }` in JSON or YAML. A signed `railCommand` is required exactly when this binding is present. The call updates `scene.hydraulicRail.state`. Use `snapshotScenario` to capture it with the cylinder and mechanical states. |

The state is `{ pressure, spool }` in Pa and signed normalized travel. Set `options.volume` in m³ and optionally `bulk` in Pa, default 1.5e9, for effective line compliance C = volume / bulk. The optional `cavitation` and `thermal` records are described [below](#cavitation-turbulent-pipe-friction-and-circuit-heating). Inlet settings `frequency`, `deadZone`, `ratedFlow`, `ratedPressure` and `transition` use the cylinder valve defaults. The optional rail `relief` accepts a tank-relative `crackingPressure` in Pa and a `conductance` in m³/(s Pa). Return paths bypass that relief.

The command is clamped to [−1, 1]. Positive spool connects pump to rail, negative spool connects rail to tank, and the dead zone closes both ports. A zero command lets the spool decay toward the center. Flow can reverse before or after a command change as the load changes. With a constant command c, the first-order solution at time t is `c + (u₀ − c) exp(−2πft)`. Choose the rail's `spoolIntegration` independently of the actuator spools.

- `implicit` (default) uses backward Euler and the final opening.
- `exact` uses the exponential solution and the final opening.
- `average` uses the exponential solution and integrates the positive and negative opening separately over the interval, excluding time inside the dead zone. It can account for both pumping and draining within one reversal. Flow and power use these average openings at the final rail pressure. This option applies only to the inlet.

### Volume and energy

The rail report gives `pumpFlow` from pump to rail, `drainFlow` from rail to tank, `flow` equal to their difference, `demandFlows` toward each actuator in drive order, their sum `demand` and discharge `reliefFlow`, all in m³/s. Negative demand returns oil. All these rates use the same pressure and spool solution. Chamber `linkInflows` count only explicit cross-links. Without a distributed hose check `C × (pEnd − pStart) / dt = flow + machineFlow − demand − reliefFlow`. Use zero for `machineFlow` when no rotary machines are attached. The reported `pressureRate` uses this net inflow and `spoolRate` is the final spool derivative. With a hose or `cavitation`, `pressureRate` is the mean rate (pEnd − pStart) / dt. With `cavitation`, replace C × (pEnd − pStart) by volume × ∫ dp / K(p) in this check.

Power uses tank pressure as the reference. `pumpPower` is signed input from the fixed supply. Add the hydraulic power of each machine to this input. `deliveryPower` is signed output to the cylinder valves and `valvePower` and `reliefPower` are losses in the inlet and rail relief. These losses exclude the actuator valves and cross-links. For tank-relative pressure P, storage is C P² / 2. Over one backward Euler step, input minus delivery and losses times dt equals the storage change plus C (ΔP)² / 2. This last term is numerical dissipation. The [tests](../../functions/tests/hydraulic-rail.test.ts) check this balance with reverse pump work and simultaneous charge and drain exposure.

### Native pressure and motion controls

The [144 samples](../../functions/tests/fixtures/chrono-hydraulic-rail.csv) use a composed Chrono 10.0.0 ODE. A `ChHydraulicDirectionalValve4x3` provides the inlet spool derivative and the signed flow at its first outlet. Two `ChHydraulicActuator2` instances receive the current rail pressure at every evaluation. Use native chamber derivatives, valve flows and cylinder force. The test adds the common compliance and a linear relief law because stock actuators assume a fixed supply. The third case also uses a native `ChHydraulicThrottleValve` between the piston chambers.

Each strut moves 900 kg on a 200000 N/m spring and 2500 N s/m damper against 1.25 m/s². Use the example for initial pressures, the 0.4 L rail with 250 MPa effective bulk modulus and the 55 Hz inlet rated at 0.6 L/s at 3.5 MPa. The 12 MPa source and 0.1 MPa return are fixed. Run the commands above and sample every 4 ms. Cases 0 and 1 omit the relief and cross-link. Case 0 holds R at zero. The native implicit solution uses `ChSystemSMC`, sparse QR and `EULER_IMPLICIT` with 60 iterations and tolerances 1e−11 and 1e−10. Independent RK4 integrations of the same component equations at 128 and 256 kHz agreed within 4e−6 J of inlet and relief loss.

| Case | Pressure at 28 ms, 1 kHz | Loss at 48 ms, 1 kHz | Loss at 48 ms, 4 kHz | Loss at 48 ms, RK4 256 kHz |
| --- | ---: | ---: | ---: | ---: |
| 0. L commanded | 7.61 MPa | 59.048 J | 61.773 J | 62.905 J |
| 1. Both commanded | 6.44 MPa | 65.999 J | 68.144 J | 69.018 J |
| 2. Both with relief and cross-link | 6.17 MPa | 89.425 J | 92.682 J | 94.018 J |

At matching implicit steps, PhysJS differed from Chrono by less than 0.0002 Pa across all pressures, 2e−6 N in force, 8e−14 m in stroke and 2e−9 J in loss. In case 1 at 28 ms, L returned oil while R drew a smaller flow. Net demand at 1 kHz was −29.9 mL/s. At 4 kHz the following peaks compare case 1 with 256 kHz RK4.

| Inlet integration | Spool | Rail pressure | Cumulative metered volume | Cylinder force |
| --- | ---: | ---: | ---: | ---: |
| Implicit | 0.0213 | 24.79 kPa | 62.2 µL | 1003 N |
| Exact endpoint | < 2e−14 | 38.57 kPa | 65.3 µL | 994 N |
| Average opening | < 2e−14 | 18.11 kPa | 8.05 µL | 1022 N |

The averaged opening reduced the pressure and volume errors in this case. Peak cylinder force still requires timestep refinement. This example uses a single lumped volume with a fixed-pressure upstream source. The separate shaft ports below add pump torque. The optional [delivery hose](#pressure-waves-in-a-delivery-hose) adds pressure waves. The model omits flow saturation beyond the valve law. Without [`cavitation` and `thermal`](#cavitation-turbulent-pipe-friction-and-circuit-heating) it also omits vapor formation and thermal feedback. Pressures use a common gauge and can cross the return pressure. With `cavitation` they are absolute.

## Shaft-driven pumps and motors

The [hydrostatic drive](../../examples/hydraulic-drive.yaml) connects two shafts through a compliant oil rail. The input rotor starts at 100 rad/s. The output starts at rest under load. The metered inlet stays shut, so all new oil comes from shaft motion. Changing displacement lets the input coast in neutral and then run as a motor.

```ts
import { readFileSync } from 'node:fs';
import { applyTorque, loadScenario, stepScenarioHydraulics } from '@danielsimonjr/physjs';

const s = loadScenario(readFileSync('examples/hydraulic-drive.yaml', 'utf8'), 'yaml');
for (let ms = 0; ms < 48; ms++) {
  applyTorque(s.world, s.bodies.get('input')!, [ms < 24 ? 32 : 4]);
  applyTorque(s.world, s.bodies.get('output')!, [ms < 32 ? -12 : 18]);
  const pump = ms < 16 ? 1 : ms < 24 ? 0 : ms < 36 ? -0.5 : 0.75;
  const motor = ms < 32 ? -1 : -0.5;
  const out = stepScenarioHydraulics(s, {}, 0.001, {
    railCommand: 0,
    machineSettings: { pump, motor },
  });
  if (ms === 47) {
    console.log(out.rail!.next.pressure / 1e6); // 5.56063 MPa
    console.log(out.machines!.get('motor')!.speed); // 27.4153 rad/s
  }
}
```

Add a `hydraulicMachines` array of `{ id, shaft, options }` to a JSON or YAML scenario. Each shaft names a planar revolute or spatial hinge, with housing A and rotor B. Loading enables continuous angle tracking unless explicitly disabled, which invalidates that binding. The bodies supply inertia. A shaft can also participate in a [clutch or planetary transmission](TRANSMISSIONS.md). The solver applies opposite torques along the starting hinge axis. A moving housing receives the full reaction. A static or prescribed housing transfers it to the external support.

| Machine option | Meaning |
| --- | --- |
| `displacement` | Positive volume per radian in m³/rad at full displacement. Divide m³/revolution by 2π. |
| `setting` | Signed fraction of displacement from −1 to +1, default +1. `machineSettings` overrides individual IDs for one step. |
| `leakage` | Nonnegative internal conductance G in m³/(s Pa), default zero. |
| `damping` | Nonnegative relative shaft drag b in N m s/rad, default zero. |

Let D be displacement times setting, P be local port pressure above tank and ω be rotor speed relative to the housing. Net flow into the rail is `Q = D ω − G P`. Rotor torque is `T = −D P − b ω`. At positive pressure and speed, positive D pumps and negative D drives the shaft. Leakage and drag persist in neutral. Signed `shaftPower = −T ω` equals `hydraulicPower = P Q` plus `leakagePower = G P²` and `dragPower = b ω²`, all in W.

- For a single operating point call `hydraulicMachineResponse(options, speed, pressureDrop)`. For prescribed speeds call `stepHydraulicNetwork(cylinders, links, dt, rail, [{ options, speed }])`. Read `out.rail.machines` in argument order.
- For coupled dynamics call `stepHydraulicWorld(world, drives, dt, { rail, machines: [{ shaft, options }] })` with a live joint handle created with `continuousAngle: true`. Read `out.machines` in argument order. The scenario call returns a map by machine ID. Each entry includes fluid quantities, scalar `appliedTorque`, world `torqueOnB` in N m and `terminalSpeed` in rad/s. The flow uses the measured angle change divided by dt. This accounts for position targets that end at rest.
- Every circuit needs a rail. If it has no cylinders, pass empty cylinder and link arrays and specify both `supply` and `tank` in rail options. With cylinders, these pressures default to the common cylinder values and must agree if specified. By default the machines connect in parallel with the metered inlet. Leave both its initial spool and command at zero for an isolated drive.
- Newton solves cylinder forces and machine torques together. The largest absolute difference between applied and fluid torque is `torqueResidual`, bounded by `torqueTolerance` (default 1e−9 N m). Each extra machine adds a trial rigid step per Newton iteration. Keep relative travel and terminal speed times dt below π radians per step. Shorten dt for rapid changes of axis or drive ratio. Removed joints and disabled bodies prevent a coupled step. Failed steps preserve the previous loads, motion and pressure. The checkpoint stores the shaft states and rail, with no separate rotor state.

### Chrono shaft control

The [153 measurements](../../functions/tests/fixtures/chrono-hydraulic-machine.csv) use an equivalent mechanical circuit integrated by Chrono 10.0.0. Its hydraulic actuators use a prescribed supply. Here `ChShaftsPlanetary` sums pump and motor displacements into a third shaft measuring total displaced volume in units U = 4e−6 m³/rad. Use ratios D₁/U, D₂/U and −1 with phase correction disabled. When a ratio changes, initialize the auxiliary shaft speed to the current weighted sum, keeping all positions and physical shaft speeds continuous.

A `ChShaftsTorsionSpringDamper` spring from that shaft to a leakage shaft represents the oil. For C = 1.6e−12 m³/Pa its stiffness is U²/C. Initial spring twist is C × 5 MPa / U. Multiply the measured twist by U/C and add the 0.1 MPa tank pressure. The leakage shaft drives a damper of U²/G against the support, with G the sum of leak conductances. Auxiliary inertias are 1e−11 kg m². The support and sealed drain use 1e8 kg m² to approximate ground. Chrono advances the complete system with `ChSystemSMC`, sparse LU and implicit Euler. Shaft torque follows from the velocity increments and known external loads. The planetary reactions exclude the two shaft drag dampers.

Case 0 holds settings at +1 and −1 with no drag or leakage. Case 1 adds the example losses. Case 2 applies the example settings above. All use the same applied loads for 48 ms. At 1, 4 and 16 kHz, both PhysJS steppers matched the corresponding controls within 0.00258 Pa, 3.55e−8 rad/s, 5.79e−8 N m and 4.26e−13 m³/s. The discrete energy check includes changes in shaft kinetic energy and compressed oil energy, leakage, drag and backward Euler dissipation. Its largest residual was 7.77e−11 J per step. The [tests](../../functions/tests/hydraulic-machine.test.ts) also cover a clutch brake, housing momentum, prescribed rotor motion, linked struts and relief.

The same-step agreement measures the discrete equations. At 48 ms in case 2, rail pressure rose from 5.56063 MPa at 1 kHz to 5.59499 MPa at 4 kHz and 5.60370 MPa at 16 kHz. Refine dt when pressure peaks matter. The control is a mechanical analogue. It cannot validate measured pump efficiency, swashplate servo dynamics or cavitation. The model assumes instantaneous displacement commands, constant leakage and drag coefficients and a fixed return reservoir.

## Pressure waves in a delivery hose

The [8 m hose example](../../examples/hydraulic-hose.yaml) puts the pump at the inlet and the motor at the cylinder rail. A pressure wave takes 8 ms to traverse the line. At 16 ms the pump is turning backwards and its port is below tank pressure, while the motor port is still about 1.94 MPa above tank.

```ts
import { readFileSync } from 'node:fs';
import { applyTorque, loadScenario, stepScenarioHydraulics } from '@danielsimonjr/physjs';

const s = loadScenario(readFileSync('examples/hydraulic-hose.yaml', 'utf8'), 'yaml');
let heat = 0;
for (let i = 0; i < 256; i++) {
  const ms = i / 8;
  applyTorque(s.world, s.bodies.get('input')!, [ms < 4 ? 12 : ms < 20 ? -48 : 30]);
  applyTorque(s.world, s.bodies.get('output')!, [ms < 16 ? -3 : 5]);
  const r = stepScenarioHydraulics(s, {}, 1 / 8000, { railCommand: 0 }).rail!;
  heat += r.hose!.lossPower / 8000;
  if (i === 127) {
    console.log(r.hose!.inletPressure / 1e6, r.next.pressure / 1e6); // 4.1523, 6.9406 MPa
  }
}
console.log(heat); // viscous loss in J
```

Set `hydraulicRail.options.hose` to a `HydraulicHoseOptions` object. The inlet spool now connects the fixed supply and tank to the first hose node. All cylinders and the rail relief valve remain on the last node. Put `port: 'inlet'` or `port: 'rail'` (default) alongside `options` in each machine description, including prescribed motions. Without a hose both ports share the same pressure. A hose can also operate without machines or cylinders. Supply both reservoir pressures on the rail in that case and use `stepHydraulicNetwork([], [], dt, rail)`.

| Hose option | Meaning |
| --- | --- |
| `length`, `diameter` | Positive length and internal diameter in m. |
| `sections` | Integer from 1 to 65536. A single section is a fluid inertance with two compliant ends. |
| `density`, `bulk` | Fluid density in kg/m³ (default 850), effective bulk modulus K in Pa (default 1.5e9). Include wall compliance in K. |
| `viscosity` | Dynamic viscosity in Pa s, default zero. |
| `turbulent`, `roughness` | Turbulent Darcy–Weisbach drag, default false, and wall roughness in m, default zero. |
| `cavitation` | Vapor and entrained-air model. Default: the rail's `cavitation`. |
| `inletVolume` | Extra inlet volume in m³ at hose bulk modulus, default zero. The outlet uses rail volume and rail bulk modulus. |

For N sections supply N values in each of `state.hose.pressures` and `state.hose.flows`. Pressure runs from the inlet through the last interior node in Pa. The outlet pressure remains `state.pressure`. Flow is signed toward the outlet in m³/s. Omit the whole hose state to start at uniform rail pressure and zero flow. Direct calls return the new state in `rail.next`. Loaded JSON and YAML scenarios materialize the two arrays and update them together with the world. A checkpoint requires all of them, even during an apparently steady interval.

### Flow and energy balance

`hydraulicHoseProperties(options)` gives wave speed c = √(K/ρ), characteristic impedance Z = ρc/A and transit time length / c, where A is bore area. For section length h the solver uses compliance C = Ah/K, inertance M = ρh/A and viscosity-dependent resistance R = 8πμh/A². At each section, `M ΔQ / dt + R Q = pLeft − pRight`. At each interior node, `C Δp / dt = QLeft − QRight`. Both use backward Euler. Each endpoint adds C/2 to its external volume compliance. The solver eliminates interior nodes by tridiagonal reduction, solves both end pressures with the existing nonlinear valves, links and mechanical loads, then recovers the pressure and flow arrays. Eliminating and recovering the line takes O(N) work per trial.

Use the following balances with `line = rail.hose`. All flows are signed, including reversals. The first and last section flows differ during compression.

- Inlet accumulation equals `rail.flow + line.inletMachineFlow − line.inletFlow` in m³/s.
- Outlet accumulation equals `line.outletFlow + line.railMachineFlow − rail.demand − rail.reliefFlow` in m³/s.
- `line.storedEnergy` in J sums kinetic energy M Q²/2 and compression energy Cᵢ Pᵢ²/2 relative to tank, including both terminal volumes. Over a step, pump input plus net hydraulic machine power minus cylinder delivery, inlet valve losses, relief losses and `line.lossPower`, all in W, times dt equals the increase in stored energy plus `line.numericalLoss`. Only `lossPower` counts viscous heat from the line. The numerical term in J uses M (ΔQ)²/2 and Cᵢ (ΔPᵢ)²/2. With `cavitation` the compression energy is volume × ∫ P / K dp from the tank pressure, and the numerical term changes to match. The balance also holds for turbulent drag.

### Independent controls and resolution

The [153 recorded samples](../../functions/tests/fixtures/chrono-hydraulic-hose.csv) come from a mechanical analogue in Chrono 10.0.0. Use `ChSystemSMC`, sparse LU and implicit Euler. Place one `ChShaft` of inertia M U² per fluid section between the input and output shafts, with U = 4e−6 m³/rad. Consecutive shafts exchange torque through `ChShaftsTorsionSpringDamper` springs of stiffness U²/Cᵢ. The angular difference times U/Cᵢ gives pressure above tank. Section speed times U gives flow. Each viscous damper of strength R U² acts against an inertial support of 1e8 kg m². The two physical rotor inertias are 0.003 and 0.005 kg m². Use the example torques and initial states. Mode 0 is inviscid at 8 kHz. Mode 1 uses 0.15 Pa s at 8 and 16 kHz. Each has 4, 8 and 16 section runs. Record step 1 and every 2 ms through 32 ms.

Across all nine matched runs, peak absolute sample differences were 0.000784 Pa at any of the three pressure probes, 4.53e−13 m³/s at the flow probes, 2.97e−9 rad/s and 3.15e−9 N m on the two shafts. The largest step energy residual including both shafts was 1.64e−11 J. The [tests](../../functions/tests/hydraulic-hose.test.ts) also eliminate the two shaft inertias analytically and compare all samples. Actual peak delivery pressure in PhysJS for the viscous 16-section run was 7.0362 MPa at 8 kHz and 7.0849 MPa at 16 kHz.

To check propagation independently, use the same geometry without viscosity or extra inlet volume and reduce the rail volume to 1e−12 m³. Place a right-moving pressure pulse of 100 kPa times cos⁴(2π(x/L − 1/4)) on the first half of the tube and zero elsewhere, relative to the 5 MPa tank. Initialize flow at section centers to local pulse pressure divided by Z. Shut both ends and use dt = transit time / N². The incoming pulse and its reflection add to 200 kPa above tank at the outlet at 6 ms. The reflected pulse reaches the midpoint at 10 ms with reversed flow.

| N | Outlet peak above tank | Peak error | Arrival delay | Largest pressure error over 12 ms at outlet |
| ---: | ---: | ---: | ---: | ---: |
| 16 | 158.440 kPa | −20.78% | 281.25 µs | 55.014 kPa |
| 32 | 188.694 kPa | −5.65% | 85.94 µs | 18.705 kPa |
| 64 | 197.119 kPa | −1.44% | 23.44 µs | 4.962 kPa |
| 128 | 199.278 kPa | −0.36% | 5.86 µs | 1.260 kPa |

A neutral machine with leakage G provides a resistive termination. The exact pressure reflection coefficient is (1 − G Z)/(1 + G Z). At 128 sections, measured midpoint reflections relative to incident amplitude were +0.99398, −0.00059 and −0.49744 for G Z = 0, 1 and 3, against +1, 0 and −0.5. Coarse cells disperse the wave and backward Euler attenuates high frequencies. Refine both space and time for pressure peaks. The model covers one straight uniform line. Drag is linear and the modulus is constant unless `turbulent` or `cavitation` is set. The model omits moving pipe walls, branches along the hose, frequency-dependent drag and wave propagation down the tank return.

## Cross-linked suspension

A loaded cylinder can displace oil into a second cylinder with both directional valves shut. The [paired bogie example](../../examples/hydraulic-bogies.yaml) connects the piston chambers with a 3 mm orifice and the rod chambers with a 2 mm orifice. Pressing the left bogie upward raises its piston pressure. The right bogie then extends. Swapping the two receiving chambers makes a crossed circuit. These connections can also bridge two chambers of one cylinder or form a network with several branches.

```ts
import { readFileSync } from 'node:fs';
import { applyForce, loadScenario, stepScenarioHydraulics } from '@danielsimonjr/physjs';

const scene = loadScenario(readFileSync('examples/hydraulic-bogies.yaml', 'utf8'), 'yaml');
let heat = 0;
for (let i = 0; i < 36; i++) {
  if (i < 12) applyForce(scene.world, scene.bodies.get('left')!, [0, 12000, 0]);
  else if (i < 24) applyForce(scene.world, scene.bodies.get('right')!, [0, 9000, 0]);
  const out = stepScenarioHydraulics(scene, { L: 0, R: 0 }, 0.001);
  for (const link of out.links) heat += 0.001 * link.power;
  if (i === 11) console.log(out.results.get('R')!.force); // about 2802 N
}
console.log(heat); // about 1.205 J
```

- In a version 1 scenario, `hydraulicLinks` lists `driveA` and `driveB` by hydraulic ID, with `chamberA` and `chamberB` each set to `piston` or `rod`. Each end must refer to a distinct chamber. The single-cylinder `applyScenarioHydraulic` call rejects connected cylinders because the other end must advance with them. JSON, YAML and scenario checkpoints include the topology. The only fluid states are the existing pressures and spools.
- For a world, pass `{ links }` to `stepHydraulicWorld` using zero-based drive indices. For prescribed motion, call `stepHydraulicNetwork(cylinders, links, dt)` with one `{ options, state, motion }` per cylinder. Both return end values in `results` and one report per connection in `links`, in input order. Retain each cylinder's `next` state. Direct callers can change `opening` on each step.
- `pressureDrop` in Pa is A minus B. Signed `flow` in m³/s is positive from A to B. `power` in W is pressure drop times flow. This is lost hydraulic power. It heats the oil only when the rail has `thermal` options. Each result's `linkInflows` counts net incoming oil on both sides, piston first. The existing `flows` still describe the directional valve and optional third hose. The reported `pressureRates` include the link inflows.

Each restriction uses the same law as the [Chrono 10 throttle](https://github.com/projectchrono/chrono/blob/10.0.0/src/chrono/physics/ChHydraulicCircuit.cpp). For drop Δp, the volume rate is `Cd × opening × πd²/4 × √(2/ρ) × Δp / √max(|Δp|, transition)`. Full area `opening` defaults to 1, and 0 shuts the path in either direction. The defaults for `diameter`, `density`, `discharge` and `transition` are 0.006 m, 850 kg/m³, 0.8 and 200000 Pa. Keep all pressures in the same gauge. The connectors have no extra storage or inertance. Account for flexible lines in each actuator's `hoses`. This model omits fluid propagation delay, gas accumulators and check valves. Set `cavitation` on both cylinders of a link or on neither. Its values can differ.

For each rigid trial the network solves all end pressures together. For a chamber with compliance C the storage rate `C × (pEnd − pStart) / dt` equals directional inflow plus link inflow minus swept volume rate and relief discharge. Every edge contributes one positive and one negative flow. The Newton matrix combines chamber storage, local valves and the differential conductance of each link. A closed network still has positive storage. The solver starts from the isolated cylinder pressures and limits overshoot on reversals. The third throttle hose is evaluated after both chamber pressures settle. This dense MathTS solve targets small networks. A failed solve rejects the complete step.

### Paired bogie measurements

The [108 samples](../../functions/tests/fixtures/chrono-hydraulic-links.csv) come from a coupled ODE assembled with the native Chrono 10.0.0 library. Each bogie has a centered pivot with equal loads on both axles and a fixed chassis in zero gravity. Symmetry leaves only translation, positive downward. Each equation uses 900 kg, 200000 N/m and 2500 N s/m plus a `ChHydraulicActuator2` with default dimensions, 0.5 m pin spacing, both spools closed, initial piston pressure 6468750 Pa and rod pressure 8000000 Pa. Apply 12 kN upward to A for 12 ms, 9 kN upward to B for the next 12 ms and no load for the final 12 ms.

The reference composes native components. Chrono's stock actuator has no external chamber port. At every stage evaluate two `ChHydraulicThrottleValve` flows and use the extra swept volume to sample each native pressure derivative separately. For outward flow Q, add Q / area to piston speed for the piston equation and subtract Q / area for the rod equation. Use the actual speed in `ChHydraulicCylinder::EvalForce`. Integrate both translations, all four pressures, signed transfer volumes and throttle heat in a single `ChExternalDynamicsODE` with `ChSystemSMC`, sparse QR and `EULER_IMPLICIT`. The [tests](../../functions/tests/hydraulic-links.test.ts) exercise load reversal, pressure relief, volume and energy balance, a free chassis, checkpoint replay and moving rockers.

| Connection | Heat at 1 kHz | Heat at 4 kHz | Heat with RK4 at 256 kHz | Peak stroke difference from RK4 at 4 kHz |
| --- | ---: | ---: | ---: | ---: |
| Isolated | 0 J | 0 J | 0 J | 18.2 µm |
| Piston to piston, rod to rod | 1.20492 J | 1.34293 J | 1.39967 J | 6.3 µm |
| Piston to rod, rod to piston | 2.41066 J | 2.64502 J | 2.74451 J | 15.3 µm |

At 4 ms intervals, PhysJS and Chrono backward Euler at matching rates agreed within 2e−13 m, 4e−11 m/s, 0.001 Pa, 8e−6 N, 4e−14 m³/s and 4e−10 J. In the parallel case piston flow went from +155.35 mL/s at 12 ms to −107.43 mL/s at 24 ms at 1 kHz. The independent RK4 integrations at 128 and 256 kHz differed by less than 2e−8 J. Backward Euler at 4 kHz still underestimated heat by 4.1% for parallel connections and 3.6% for crossed connections. Refine the step before interpreting peak loads or dissipation.

## Circuit and units

Supply `supply` and `tank` in Pa with supply greater than return. Initialize `state` with a `spool` in [−1, 1] and `pressures` for the piston and rod sides, in that order. Adding `throttle` requires a third pressure for its hose. These are signed gauge values. With `cavitation` all pressures are absolute, including `supply` and `tank`. Without it the model does not simulate vapor formation. It does not simulate leakage.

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
| `cavitation` | Omit for a constant oil modulus. `{}` uses the defaults in [the table below](#cavitation-turbulent-pipe-friction-and-circuit-heating) |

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

## Cavitation, turbulent pipe friction and circuit heating

These optional models extend cylinders, rails and delivery hoses. Without them the oil is isothermal, its modulus is constant and hose drag is laminar.

| Option | Field | Default |
| --- | --- | --- |
| `cavitation` on a cylinder, rail or hose | `vaporPressure` | 0 Pa, absolute, below the tank pressure |
| | `atmosphericPressure` | 101325 Pa. Reference for the free air and pressure outside the piston |
| | `airFraction` | 0.005 free air by volume at atmospheric pressure, at most 0.25 |
| | `polytropic` | 1.4, at least 1 |
| | `minBulk` | 1e6 Pa, modulus at and below the vapor pressure |
| `turbulent`, `roughness` on a hose | | false, 0 m |
| `thermal` on a rail | `heatCapacity` | Required, J/K |
| | `ambientTemperature` | Required, K or °C |
| | `coolingConductance` | 0 W/K |
| | `referenceTemperature` | `ambientTemperature` |
| | `viscositySensitivity` | 0 per K |
| | `minViscosity` | 1e−4 Pa s |

### Cavitation and entrained air

`effectiveBulkModulus(pressure, liquidBulk, cavitation)` gives the Cho–Merritt modulus of oil with entrained air above `vaporPressure` and `minBulk` below it. A C¹ ramp over the first 10 kPa above `vaporPressure` joins the two.

- Give absolute pressures for the supply, the tank and the state. A negative `vaporPressure` throws. Atmospheric pressure acts on the rod side of the piston, so equal atmospheric chamber pressures give zero force.
- Set `cavitation` on a rail and on all its cylinders, or on none of them. The same rule applies to the two cylinders of a link. A mix throws in both directions, because parts with `cavitation` use absolute pressures and parts without it use gauge pressures. A rail with cylinders also needs `cavitation` when its hose has it. Separate circuits can differ.
- Each step stores volume × ∫ dp / K(p) between its start and end pressures. This amount depends only on the two pressures. A shut volume therefore returns to its pressure when the same oil comes back, also through a cavity and in different steps. Chambers, the throttle line, the rail and all hose sections use this law.
- A chamber uses the logarithmic mean of its volumes at the start and end of the step. The recovery of a shut chamber is exact without `hoses`. Wall compliance of a separate hose adds a small path error.
- A hose without its own `cavitation` uses the setting of the rail.

### Turbulent hose friction

`darcyFrictionFactor(reynolds, relativeRoughness)` is 64/Re up to Re = 2300 and the Haaland formula from Re = 4000. A C¹ blend joins them. A hose with `turbulent` or `cavitation` solves its interior pressures and flows at the end of the step by Newton iteration. Each iteration is linear in the number of sections.

### Circuit heating

`thermal` adds one oil temperature to the rail state. The heat input is the loss in all valves, reliefs, cross-links and the hose. Backward Euler gives C (T − T₀) = generated − rejected heat at each step. `viscositySensitivity` scales the hose viscosity by exp(−β (T − T_ref)), at the temperature from the start of the step. `effectiveViscosity` and `stepHydraulicThermal` give the same laws without a circuit.

The heat input excludes leakage and drag in rotary machines and friction at the piston. The line behind a `throttle` adds no heat, because the valve loss already spans the full drop from supply to piston.

The [tests](../../functions/tests/hydraulic-cavitation-thermal.test.ts) check the stored volume, the energy balance and the heat input against independent sums.
