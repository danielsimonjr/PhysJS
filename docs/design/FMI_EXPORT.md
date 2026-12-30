# Export a rigid scene as an FMI 3 co-simulation unit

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

Only dynamic bodies accept `loads: true`. A 2D port receives force X and Y and torque Z. Its outputs are embedded in 3D. Local marker offsets use the authored body origin. Local rotations are a one-element array in radians in 2D or a scalar-first unit quaternion in 3D. A model identifier and a port name each start with an ASCII letter or underscore followed by letters, digits or underscores. Port names must be unique and cannot be `time`.

`model.modelDescriptionXml` declares scalar Float64 inputs and outputs, SI units and variable communication intervals. The unit checks references and validates all assignments before modifying any input. The instance accepts one rigid step at a time and commits the trial world after successful integration. Serialized states include the held inputs, lifecycle phase, clock and world. Restore only trusted state bytes from the same model and compatible PhysJS builds. The model tag detects common mistakes and provides no authentication.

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

This exporter covers standalone rigid scenes. It rejects scenes with separate vehicle controllers, fluid, terrain evolution, hydraulic or deformable state. It omits FMI 2 export, model exchange export, scheduled execution, event mode, intermediate callbacks, parameters, array ports, native standalone simulation, cross-platform binaries and arbitrary Chrono subsystem packaging. A host must supply a suitable step size. No reference engine is needed to run the FMU.
