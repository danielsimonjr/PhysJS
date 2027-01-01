# Export an FMI 3 simulation unit

Use [FMI 3.0 co-simulation](https://fmi-standard.org/docs/3.0.2/) to step a PhysJS world from an external solver. Inputs are world forces and couples at named markers. Each output follows the [Chrono moving frame convention](FMI.md#chrono-moving-frame-measurements). The TypeScript and AssemblyScript/WASM steppers expose the same ports. The XML and the in-process model are part of the public package. An optional example packages a runnable Linux FMU. For an external integrator, use [Model Exchange](#model-exchange).

## Start a session in memory

Read [spring.json](../../examples/spring.json) or substitute an equivalent YAML document and set the format to `'yaml'`.

```ts
import { readFileSync } from 'node:fs';
import {
  createWasmStepper,
  exportFmi3Scenario,
  loadScenario,
  readChronoFmiMovingFrame,
  startFmi3,
} from '@danielsimonjr/physjs';

const { scenario } = loadScenario(readFileSync('examples/spring.json', 'utf8'), 'json');
const model = exportFmi3Scenario(scenario, {
  modelIdentifier: 'Pendulum',
  ports: [
    { name: 'bob', body: 'weight', position: [0.5, 0], loads: true },
    { name: 'hinge', body: 'support' },
  ],
});
const session = startFmi3(model.description, model.instantiate(createWasmStepper()));
const saved = session.snapshot();
session.advance(0.002, { 'bob.force.y': 4, 'bob.torque.z': -1 });
const pose = readChronoFmiMovingFrame(session, 'bob');
console.log(pose.position, pose.angularVelocity);
session.restore(saved);
session.advance(0.001);
session.terminate();
```

`model.instantiate()` selects TypeScript. Each call creates a separate world. A step holds each input at its latest value, initially zero. The moment arm runs from the center of mass to the marker at the start of the step. Loads at all markers add together. Passing zero stops a sustained load. Marker orientation has no effect on the world axes of the inputs. All ports report the accepted pose and velocity, with no instantaneous feedthrough from loads. The communication step is also the physics step.

| Scalar names for a marker named `bob` | Meaning | Unit |
| --- | --- | --- |
| `bob.pos.{x,y,z}` | World position | m |
| `bob.rot.{e0,e1,e2,e3}` | Scalar-first orientation quaternion | 1 |
| `bob.pos_dt.{x,y,z}` | Velocity at the marker | m/s |
| `bob.rot_dt.{e0,e1,e2,e3}` | Time derivative of the quaternion | 1/s |
| `bob.force.{x,y,z}` | Force at the marker | N |
| `bob.torque.{x,y,z}` | Additional free couple | N m |

Among ordinary bodies only dynamic ones accept `loads: true`. A 2D port receives force X and Y and torque Z. Its outputs are embedded in 3D. Local marker offsets use the authored body origin. Local rotations are a one-element array in radians in 2D or a scalar-first unit quaternion in 3D. A model identifier and a port name each start with an ASCII letter or underscore followed by letters, digits or underscores. Port names must be unique and cannot be `time`.

`model.modelDescriptionXml` declares scalar Float64 inputs and outputs, SI units and variable communication intervals. The unit checks references and validates all assignments before modifying any input. The instance accepts one communication step at a time and commits the trial world after successful integration. Serialized states include the held inputs, lifecycle phase, clock and world. Restore only trusted state bytes from the same model and compatible PhysJS builds. The model tag detects common mistakes and provides no authentication.

## Attach markers to links

Replace `body` on a port with `mechanism` and `link` from a [reduced scenario](MULTIBODY.md#shaft-networks-across-mechanisms). Use a marker position relative to the link's principal frame at its center of mass. The marker moves with the link, so its velocity includes the angular velocity crossed with the rotated offset. A port can measure a fixed link. Only unconstrained generalized motion responds to loads.

```ts
const network = loadScenario(readFileSync('examples/reduced-network.yaml', 'utf8'), 'yaml')
const drive = exportFmi3Scenario(network.scenario, {
  modelIdentifier: 'Transmission',
  ports: [
    { name: 'motor', mechanism: 'input', link: 'rotor', loads: true },
    { name: 'output', mechanism: 'left', link: 'rotor', position: [1, 0, 0] },
  ],
})
const machine = startFmi3(drive.description, drive.instantiate(createWasmStepper()))
machine.advance(1 / 240, { 'motor.torque.z': 24 })
console.log(readChronoFmiMovingFrame(machine, 'output'))
machine.terminate()
```

For a five-port FMU, use the [full marker list](../../examples/reduced-ports.json) with the same scenario.

```sh
bun examples/fmi3-export.mjs examples/reduced-network.yaml examples/reduced-ports.json drive.fmu wasm
```

Both types of port may be active in one model. At each communication point PhysJS projects link loads through the transpose of the marker Jacobian. The linear part already includes the offset moment. It sums the contributions from every port on the same mechanism before solving the shared rigid and reduced scene with `coupleRigidBodies` enabled. The [WebAssembly option](MULTIBODY.md#rigid-phases-in-webassembly) applies to ordinary rigid bodies and eligible constraints. Reduced dynamics use TypeScript. The exporter uses discrete contacts and the default iteration count. Choose a communication interval short enough to resolve fast contacts and gear engagement.

Reduced start times must be nonnegative. The model retains a copy of the authored initial conditions. It uses [coordinated checkpoints](MULTIBODY.md#independent-restart-measurements) for trial integration and rollback, including joint history, each mechanism and any shared shaft network. Rebuilding a trial scene adds overhead at each communication point.

## Package for a Linux host

Use a Linux x86-64 machine with glibc 2.34 or later, Bun, a C compiler, Info-ZIP and the [FMI 3 headers](https://github.com/modelica/Reference-FMUs/tree/v0.0.42/include). Build the workspace. Set `FMI3_INCLUDE_DIR` to the directory containing `fmi3Functions.h`, `fmi3FunctionTypes.h` and `fmi3PlatformTypes.h`. The optional [packager](../../examples/fmi3-export.mjs) bundles the worker and its licenses, compiles the [FMI interface](../../examples/fmi3-bridge.c) and refuses to replace a file. Run it from the repository root.

```sh
bun install --frozen-lockfile
bun run build
bun examples/fmi3-export.mjs examples/spring.json examples/spring-ports.json spring.fmu wasm
```

Use `ts` for the TypeScript stepper. To run the FMU, the host needs a trusted Node.js 24 executable on PATH and access to the extracted resources. Each instance launches a separate [worker](../../examples/fmi3-worker.mjs) and exchanges binary values through a local socket. The adapter is synchronous. It accepts at most 64 MiB per message and requires an absolute resource path. Only load trusted FMUs, headers and models. The process boundary provides no sandbox. Node and the compiler are outside the PhysJS package dependencies.

For a smoke test, an external Python environment with FMPy can validate and execute the archive.

```py
from fmpy import simulate_fmu
from fmpy.validation import validate_fmu

assert not validate_fmu('spring.fmu')
trace = simulate_fmu('spring.fmu', stop_time=0.01, output_interval=0.001,
                     output=['bob.pos.y'])
print(trace[-1])
```

## Chrono and FMPy checks

The [reference](../../functions/tests/fixtures/chrono-fmi-rigid.csv) contains 64 samples each for a planar and spatial body in Project Chrono 10.0.0. A 2 kg body has principal inertias of 3 kg m², zero gravity and a marker at (0.5, −0.25, 0.75) m with Z dropped for the planar test. Each row records dimension, step, three force components, three torque components and 14 output scalars in the order above. Steps vary between 2 and 4 ms with the longer step at indices divisible by five.

The native program clears the previous accumulator, applies the force at the current marker, adds the free couple and calls `ChSystem::ForceUpdate()` before advancing. Otherwise Chrono can reuse the preceding force. Omitting the update gave peak velocity differences of 0.0101 m/s in 2D and 0.0131 m/s in 3D, rounded up. The [regressions](../../functions/tests/fmi-export.test.ts) check the refreshed trajectories on both steppers, including lifecycle, force transfer, YAML targets and rollback.

FMPy 0.3.32 validated the metadata and executed the four Linux FMUs for the two dimensions and both steppers. Each run covered 64 steps, an exact replay of the last 41 after restoring serialized state, and an exact repeat of all 64 after reset. Across the 256 original steps, the largest position and velocity differences were 4.45 × 10⁻¹⁵ m and 3.36 × 10⁻¹⁵ m/s. Quaternion and quaternion derivative errors stayed below 1.45 × 10⁻¹⁵ and 2.02 × 10⁻¹⁵ per second. The PhysJS native host also loaded both WASM-backed FMUs and reproduced the in-process TypeScript results within 2.78 × 10⁻¹⁷ in SI units.

The [articulated tests](../../functions/tests/fmi-reduced.test.ts) repeat the [five-shaft backlash run](../../functions/tests/fixtures/chrono-shaft-restart.csv) with three changing torques. This variant replaces the example clutch and input split with two compliant meshes. FMPy compared the TypeScript JSON and WebAssembly YAML exports with the five native shaft trajectories at 240 Hz. The largest differences at the offset markers were 9.08 × 10⁻¹³ m in position and 7.21 × 10⁻¹¹ m/s in velocity. Both FMUs reproduced the last 67 steps after a serialized restore and all 96 steps after reset. Separate mixed scenes test marker forces, payload motion and changing the rigid backend during replay.

The co-simulation exporter covers standalone rigid and reduced scenarios. It rejects scenes with separate vehicle controllers, fluid, terrain evolution, hydraulic or deformable state. It omits FMI 2 export, scheduled execution, event mode, intermediate callbacks, parameters, array ports, native standalone simulation, cross-platform binaries and arbitrary Chrono subsystem packaging. A host must supply a suitable step size. No reference engine is needed to run the FMU.

## Model Exchange

`exportFmi3ModelExchange` lets the host choose the time steps and integrate continuous equations. Use this for independent rigid bodies, smooth reduced mechanisms or both. The ports and moving-frame conventions above also apply here. Load the scenario as JSON or YAML. For example, an in-memory unit in 2D can take a force at an offset marker.

```ts
import { exportFmi3ModelExchange, startFmi3ModelExchange } from '@danielsimonjr/physjs';

const model = exportFmi3ModelExchange({
  version: 1,
  world: { dims: 2, gravity: [0, -9.81] },
  assets: [{ id: 'disk', body: { type: 'dynamic', mass: 2, inertia: [4] } }],
  instances: [{ id: 'wheel', asset: 'disk' }],
}, {
  modelIdentifier: 'Wheel',
  ports: [{ name: 'rim', body: 'wheel', position: [0.5, -0.25], loads: true }],
});

const unit = model.instantiate();
const host = startFmi3ModelExchange(model.description, unit, { maxStep: 0.001 });
host.advance(0.02, { 'rim.force.y': 3 });
const height = host.real('rim.pos.y');
host.terminate();
```

For an external host, select `me` in the packaging example. For instance, run `bun examples/fmi3-export.mjs wheel.yaml ports.json wheel.fmu me` after setting the FMI headers path as above. The worker evaluates derivatives in TypeScript. The host integrates them. The `ts` and `wasm` arguments continue to select the rigid stepper for co-simulation.

### States and loads

Each enabled dynamic or velocity-driven body contributes a continuous block in scenario order. Fixed bodies can supply reference frames. `description.continuousStates` lists all names in integration order. State blocks start at `state1` and their derivatives at `rate1`.

| Dimensions | Centre of mass and principal frame | World velocities |
| --- | --- | --- |
| 2D | x, y, unwrapped angle | vx, vy, wz |
| 3D | x, y, z, qw, qx, qy, qz | vx, vy, vz, wx, wy, wz |

The marker output uses the authored body axes, even if the mass centre or principal axes differ. Trial quaternion components stay in the host state. PhysJS normalizes the orientation for marker and load calculations. The quaternion derivative is one half of the product of the world spin quaternion and the trial orientation.

Gravity scale, persistent loads, damping, applied couples and the moment of an offset point load enter the acceleration. Velocity-driven bodies have zero acceleration. In space the `angular-momentum` and `gyroscopic-euler` settings include the gyroscopic torque. `semi-implicit-euler` omits it as in the rigid solver. A host may evaluate the same stage repeatedly or replace it with a prior trial state. A checkpoint preserves the lifecycle phase, time, inputs, continuous vector and any active discrete contact/stop modes.

### Events, contacts, locks and joints

`exportFmi3ModelExchange` supports hybrid event-bearing rigid systems and reduced link stops with FMI 3.0 `<EventIndicator>` variables, `getEventIndicators`, `updateDiscreteStates`, and (for polyhedral multi-point contact pairs) `completedIntegratorStep` (`needsCompletedIntegratorStep="true"`):

- **Axis locks:** 2D and 3D translation and rotation locks project free accelerations, gyroscopic torques, constraint Jacobians, and discrete impulse responses onto free axes.
- **Contacts and Coulomb friction:** Eligible non-sensor collider pairs emit normal gap/reaction event indicators and (when combined friction > 0) sticking/sliding friction indicators. Impacts above `restitutionThreshold`, and at least 10⁻⁴ m/s, bounce cleanly with minimal position clearance. The fixed minimum ends the endless series of ever smaller bounces; arrested contacts transition into resting mode (`active = true`) with Coulomb sticking, breakaway, sliding-to-sticking arrest, and exact rolling-without-slipping centripetal bias. The contact terms include the rotation of a half-space or flat face that carries the normal.
- **Friction of a patch:** A contact with several points has one sticking or sliding mode. In the sticking mode the normal forces share the friction force and its moment about the normal, so a yaw couple can also start the slip. In the sliding mode each point has friction against its own velocity. All corners within the 0.1 mm manifold margin take part between events. At an event only corners within 10⁻⁶ m of the lowest one take an impulse. Under a combined force and couple the slip starts at the Coulomb work limit of that shared load, which can be above the exact limit. The friction direction follows the velocity, so the equations are stiff while a patch creeps. An explicit integrator then needs very small steps. In a test, a box that was pushed 2 % above its friction limit ended 0.02 m/s too fast with the built-in host at 5 ms steps, and 0.0001 m/s too fast at 0.5 ms steps.
- **Cost:** FMI fixes the number of event indicators, and each eligible collider pair needs its gap at every evaluation. The cost therefore grows with the number of pairs. Use collision groups to remove pairs that cannot meet.
- **Bilateral joints, stops and ropes:** Supports `fixed`, `revolute`, `hinge`, `prismatic`, `cylindrical`, `spherical`, `distance`, `rope` (both inelastic taut/slack and elastic `stiffness > 0`), `spring`, `planar`, `pointOnLine`, `pointOnPlane`, `universal`, `screw`, and `filter`, plus scalar `limits` on rigid joints and reduced `revolute`/`hinge`/`prismatic` links. Simultaneous PGS velocity impulses couple bilateral joints, contacts, and stops, followed by SVD acceleration-level constraint projection. A joint with equal limits is held without events. A `rope` or `distance` joint of zero length holds its anchors together in all directions. The export throws when the anchors or axes of a bilateral joint start more than 10⁻⁶ m or rad apart, or when a stop or rope starts that far beyond its limit. No projection corrects bilateral joints during a run, so their error grows with the integrator error. Use smaller steps for long runs. A correction of a contact, stop or rope gap moves the joined bodies with it. Gaps above 10⁻⁴ m or rad between joined bodies stay uncorrected. Joints and colliders of disabled static bodies have no effect, and a `filter` joint only removes the contacts of its pair.
- **Refused options:** The export throws for each joint option that its equations omit: motors, frequency springs, acceleration springs, servos outside `revolute`, `hinge`, `prismatic` and the `cylindrical` slide, limits on `screw` and `planar` joints, and `continuousAngle` together with limits or a servo. It also throws when a collider of a contact pair has a surface velocity, rolling or spinning resistance, a contact skin or `oneSided`, and when two dynamic bodies of a pair have different `dominanceGroup` values. A contact pair with friction needs the default `frictionModel: 'coulomb'`. The export also refuses `'compression'` when the contact pair has no friction.

Use co-simulation for compliant SMC `contactForceModel`, breakable joints, mimic/gear backlash, spherical cone/twist limits, clutches, engines, gearboxes, converters, kinematic-position bodies, inter-mechanism joints and shared shaft networks. The model assumes positive moments and has no sleep or speed clamps.

### Articulated continuous states

Use the same `mechanism` and `link` ports as for co-simulation. The continuous vector starts with ordinary bodies. Each mechanism then contributes all its generalized positions, followed by all its speeds. Blocks follow scenario order. For example, `stateTree1.link2.angle` is the angle in the first model's second link and `rateTree1.link2.omega` its angular acceleration. Count a floating base as link 1. Fixed links have no states.

| Joint | Position | Velocity |
| --- | --- | --- |
| Prismatic | Distance | Speed |
| Hinge or revolute | Angle | Angular speed |
| Spherical | Relative quaternion, scalar first | Three angular components in parent axes |
| Floating base | World position, quaternion with scalar first | Linear and angular velocities in world axes |

At each trial the exporter combines all marker wrenches through their joint Jacobians and applies the drive's position and speed feedback with its effort bounds. It solves for accelerations including gravity, inertial coupling, ideal mimic and planetary relations, point closures and distance constraints. Initialization requires closure and velocity residuals within 10⁻⁹ in SI units for loops and ideal planetary rows. The host owns integration. No projection corrects drift or inconsistent trial states. Monitor long runs and refine the integration tolerances.

Use co-simulation for spherical cone or twist limits, backlash, compliant meshes, bearing damping, clutches, engines, gearboxes, converters, inter-mechanism joints and shared shaft networks. Continuous derivatives run in TypeScript. The synchronous WebAssembly stepper is available for rigid phases of co-simulation.

### Independent validation

The [tests](../../functions/tests/fmi-export-exchange.test.ts) and exported Linux units use [192 Chrono 10 states](../../functions/tests/fixtures/chrono-exchange.csv). Each body weighs 2 kg. The spatial principal moments are 2, 3 and 4 kg m², and the planar moment is 4 kg m². Loads act at (0.5, −0.25, 0.75) m in the body frame, omitting Z in 2D. The comparison uses Chrono's acceleration assembly and moving-frame outputs.

FMPy validated both model descriptions, integrated the free trajectories with CVode and sampled the loaded states, including 63 exact repeats after serialized rollback and 96 after reset per unit. Maximum differences were 4.26 × 10⁻¹⁰ m/s² in linear acceleration and 2.65 × 10⁻¹⁰ rad/s² in angular acceleration. Each marker component agreed within 8.89 × 10⁻¹⁶ in SI units. Over 250 ms of free flight the largest CVode position error was 1.19 nm.

The [articulated comparison](../../functions/tests/fmi-exchange-trees.test.ts) loads a 3 kg sliding cart with a 2 kg pendulum, a 0.6 m pivot offset and a 0.3 kg m² central moment. A force and a couple act on a marker at (0.12, 0.05, 0) m from the bob's centre. Across [128 Chrono 10 operating points](../../functions/tests/fixtures/chrono-cart.csv), acceleration agreed with the analytic two-coordinate mass matrix within 5 × 10⁻¹² in SI units. Differences from Chrono's `StateSolveA` reached 0.000118 m/s² and 0.000316 rad/s². The last two columns retain `DoAssembly(ACCELERATION)`, whose velocity differencing produced discrepancies up to 0.904 m/s² and 0.666 rad/s² when the bob was spinning.

FMPy validated both JSON and YAML exports. Each recovered 95 subsequent samples after a serialized restart and all 128 after reset. The maximum marker error was 4.45 × 10⁻¹⁶. With no applied loads, CVode and an independent RK4 solution differed by at most 4.79 nm in cart position and 1.29 × 10⁻⁸ rad in pendulum angle over 51 samples in 0.5 s.
