# FMI 3 co-simulation

PhysJS can advance an application-supplied [FMI 3](https://fmi-standard.org/docs/3.0.2/) co-simulation instance on its own or with a rigid world. The interface matches the [Reference FMUs v0.0.42 WebAssembly co-simulation binding](https://github.com/modelica/Reference-FMUs/blob/v0.0.42/Wasm/wit/fmi3-co-simulation.wit). The host selects a model, loads its executable, provides its resources and parses its XML. Use trusted FMUs. A binary in an FMU is executable code.

[Project Chrono's FMI module](https://github.com/projectchrono/chrono/tree/10.0.0/src/chrono_fmi) also supports native libraries, model exchange and export. The PhysJS client covers scalar communication with an already instantiated FMI 3 co-simulation unit in step mode. It does not unpack archives, link native libraries, export FMUs or handle FMI 2, model exchange, scheduled execution, explicit event mode, structural reconfiguration or array-valued variables. The host can supply a binding without adding a runtime dependency to PhysJS.

## Running a component

The [example](../../examples/fmi3.mjs) accepts the exported component namespace and a parsed XML document element. To run an official example, unpack a 3.0 FMU from the [reference release](https://github.com/modelica/Reference-FMUs/releases/tag/v0.0.42). Use an external WebAssembly Component Model host for the file in `binaries/wasm32-wasip2`. A browser's core WebAssembly loader alone cannot instantiate a component.

The reference experiment used Node 24, jco 1.44.0 and an application-owned XML parser. In a separate project with jco available, place the extracted Dahlquist component in the project directory and create a callbacks module.

```js
// callbacks.mjs
export function logMessage(...values) { console.error(...values) }
export function intermediateUpdate() { return [false, 0] }
```

```sh
jco transpile Dahlquist.wasm -o generated \
  --map 'fmi:fmi3/callbacks=../callbacks.mjs' 'fmi:fmi3/intermediate-update-callbacks=../callbacks.mjs'
```

With the model description's root element in `root`, initialize and read a trajectory.

```js
import { coSimulation } from './generated/Dahlquist.js';
import { parseFmi3Description, startFmi3 } from '@danielsimonjr/physjs';

const model = parseFmi3Description(root);
const unit = coSimulation.CoSimulationInstance.instantiateCoSimulation(
  'trial', model.instantiationToken, '', false, false, false, false, new Uint32Array()
);
if (!unit) throw Error('Instantiation failed');
try {
  const session = startFmi3(model, unit, { startTime: 0, stopTime: 2 });
  const initial = session.snapshot();
  for (let i = 0; i < 20; i++) session.advance(0.1);
  console.log(session.real('x'));
  session.restore(initial);
  session.terminate();
} finally {
  unit[Symbol.dispose]();
}
```

`parseFmi3Description` extracts names, value references, types, directly specified units, variability, causality, state and step capabilities. It performs structural checks only. Use a schema validator for full XML validation. Configure instantiation with early return and event mode disabled. The application retains ownership of the instance and should release its resources on all paths.

Parameter assignments precede entry into initialization mode. Initial inputs are set inside initialization mode. Then each `advance(dt, inputs)` validates the batch, sets new scalar inputs, and calls the unit's `doStep` once. Fixed communication steps remain constant until restoration. The model chooses its internal integration method. Choose a communication interval compatible with its internal step. A warning status permits continuation. An error, discard, requested event mode or early return rejects the step. On a full-step termination request, read the final values before terminating the session.

Use `read(name)` for typed values and `real(name)` for finite floating-point values. The adapter supports both float widths, signed and unsigned 8-, 16-, 32- and 64-bit integers, enumerations, Boolean, string and binary scalar values on bindings that implement the corresponding accessors. Use bigint for 64-bit integers and enumerations. The [v0.0.42 WebAssembly implementation](https://github.com/modelica/Reference-FMUs/blob/v0.0.42/Wasm/fmu_wasm.c) implements Float64 accessors and returns errors for the other scalar types. The [typed binding tests](../../functions/tests/fmi3.test.ts) check the remaining conversions with an in-process host.

## Force exchange with a rigid world

Give `stepFmi3World(world, dt, couplings, advance)` one entry per session. The optional last argument defaults to `step` and also accepts a synchronous WASM stepper. The [damper example](../../examples/fmi3.mjs) uses this coupling with the Feedthrough model on a 2 kg body moving at 1 m/s.

```js
const links = [{ session, bodies: [{
  body,
  linearVelocity: [{name: 'Float64_continuous_input', scale: -2}, null],
  force: ['Float64_continuous_output', null]
}] }];
stepFmi3World(world, 0.1, links);
```

Each port maps position, rotation, linear velocity and angular velocity components to model inputs. Use the order and dimensions of the corresponding PhysJS getter. Force and torque outputs are world-frame loads applied through a dynamic body's centre of mass. A port's axis lists must contain one entry per component. A string names the variable, `null` leaves an axis unconnected and `{name, scale, offset}` applies an affine conversion in the direction of data flow. Additional scalar inputs belong in the coupling's `inputs` object. An input can have only one source.

The algorithm samples the initial rigid state once, advances each unit, holds the returned forces over the rigid step, then commits the trial world. This is a first-order partitioned method. Refine the communication interval for stiff feedback. It has no algebraic loop solver. Reacquire views of world arrays after a successful step.

Coupling requires matching simulation clocks and a working serialized state implementation on every unit. On failure, PhysJS discards the trial world and restores previously advanced units. An unsuccessful restore is itself an error. A standalone session without state support becomes unusable after a failed step. Checkpoints belong to the live session that created them. They cannot be transported in JSON or used to restore a different instance. The host owns external side effects and must prevent concurrent writes and reentrant calls.

## Measurements

The [native reference trace](../../functions/tests/fixtures/fmi3-motion.json) comes from the Linux x86-64 C implementations at Reference FMUs v0.0.42. All three runs span two seconds. The first row is the initial state. The tests use the default parameters and no explicit event handling. Native time and state values matched the official wasm32-wasip2 components through PhysJS on Node 24 at all 423 communication points, including four rebounds. Saving and replaying from one second restored the second half exactly on the same live component.

| Model | Interval | Samples | Values at 2 s |
| --- | ---: | ---: | --- |
| Dahlquist | 0.1 s | 21 | x = 0.12157665459056928 |
| VanDerPol | 0.01 s | 201 | x₀ = 0.33410789282358644, x₁ = −1.8200689615488814 |
| BouncingBall | 0.01 s | 201 | h = 0.05488907778900016 m, v = −0.3525449129999987 m/s |

The comparison checks host communication with the same reference models across two builds. It does not compare the internal integrators to Chrono's. For the closed-loop damper, semi-implicit Euler predicts vₙ = 0.9ⁿ and xₙ = 0.9(1 − 0.9ⁿ). The largest absolute difference in either component was below 2.8 × 10⁻¹⁶ in SI units with TypeScript, scalar WASM and SIMD WASM. The repository tests use an independent scalar implementation to exercise step rejection, command validation, rollback across two instances, and restart in 2D and 3D. No reference FMU executable is in the package.
