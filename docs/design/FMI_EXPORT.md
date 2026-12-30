# Export a rigid or articulated scene as an FMI 3 co-simulation unit

Use [FMI 3.0 co-simulation](https://fmi-standard.org/docs/3.0.2/) to step a PhysJS world from an external solver. Inputs are world forces and couples at named markers. Each output follows the [Chrono moving frame convention](FMI.md#chrono-moving-frame-measurements). The TypeScript and AssemblyScript/WASM steppers expose the same ports. The XML and the in-process model are part of the public package. An optional example packages a runnable Linux FMU.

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

This exporter covers standalone rigid and reduced scenarios. It rejects scenes with separate vehicle controllers, fluid, terrain evolution, hydraulic or deformable state. It omits FMI 2 export, model exchange export, scheduled execution, event mode, intermediate callbacks, parameters, array ports, native standalone simulation, cross-platform binaries and arbitrary Chrono subsystem packaging. A host must supply a suitable step size. No reference engine is needed to run the FMU.
