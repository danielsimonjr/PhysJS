# FMI co-simulation and model exchange

PhysJS accepts synchronous [FMI 2.0](https://fmi-standard.org/docs/2.0.4/) and [FMI 3.0](https://fmi-standard.org/docs/3.0.2/) components. With **co-simulation**, the unit advances its own state. With **model exchange**, PhysJS integrates the state using the unit’s derivatives and events. Both paths support scalar inputs, outputs, checkpoints and rigid-body coupling. FMI 3 also supports early returns, intermediate updates, co-simulation event mode, arrays, initial size configuration and serial scheduled execution. The package has no XML parser, archive loader or native library dependency. The application owns those resources.

[Project Chrono's FMI module](https://github.com/projectchrono/chrono/tree/10.0.0/src/chrono_fmi) also supports FMU export. PhysJS can [export standalone rigid scenarios](FMI_EXPORT.md) for FMI 3 co-simulation. For an external integrator, export [rigid bodies and articulated mechanisms through Model Exchange](FMI_EXPORT.md#model-exchange). Remaining differences include Model Exchange with impacts and subsystem export, archive management, runtime structural reconfiguration, asynchronous co-simulation, preemptive scheduling and clocked co-simulation. The integration below handles ordinary time, state and integrator events in **model exchange**.

## Choosing an interface

Pass the document element from the application's parser to the indicated function. Bind a component of the same model, version and interface. The XML helpers perform structural checks. Use a schema validator for untrusted metadata. Load only trusted binaries because instantiation executes application code.

| Interface | Metadata | Session |
| --- | --- | --- |
| FMI 2 co-simulation | `parseFmi2Description(root)` | `startFmi2(model, unit, settings)` |
| FMI 2 model exchange | `parseFmi2Description(root, 'ModelExchange')` | `startFmi2ModelExchange(model, unit, settings)` |
| FMI 3 co-simulation | `parseFmi3Description(root)` | `startFmi3(model, unit, settings)` |
| FMI 3 scheduled execution | `parseFmi3ScheduledExecutionDescription(root)` | `startFmi3ScheduledExecution(model, unit, settings)` |
| FMI 3 model exchange | `parseFmi3ModelExchangeDescription(root)` | `startFmi3ModelExchange(model, unit, settings)` |

FMI 2 uses Real, Integer, Boolean, String and Enumeration. The session presents Reals as Float64 and integers and enumerations as Int32. Value references can repeat across types. Writing through two aliases of the same typed reference in a single batch raises an error. The FMI 3 scalar interface follows the [Reference FMUs WIT contracts](https://github.com/modelica/Reference-FMUs/tree/v0.0.42/Wasm/wit). Accessors must throw for failed reads. Step and setter bindings must report success or a warning, or fail synchronously. A discard rejects the entire communication step.

### Native models with Bun

The optional [native example](../../examples/fmi-native.mjs) binds the [FMI 2](../../examples/fmi2-native.mjs) and [FMI 3](../../examples/fmi3-native.mjs) C interfaces with Bun’s built-in FFI on Linux x86-64. With the files together, supply a parsed XML root and an absolute path to the unpacked trusted library. For the Reference FMUs Dahlquist model, use `binaries/linux64/Dahlquist.so` for FMI 2 or `binaries/x86_64-linux/Dahlquist.so` for FMI 3.

```js
import { runFmi } from './fmi-native.mjs';

const x = runFmi(root, library, 'ModelExchange', { maxStep: 0.005 }, session => {
  for (let i = 0; i < 20; i++) session.advance(0.1);
  return session.real('x');
});
```

Use a synchronous callback. The helper releases the instance and closes the library in a finally block. Its last optional argument accepts `name` and either `resourceURI` (FMI 2) or `resourcePath` (FMI 3). The examples assume synchronous functions, no callbacks on other threads, standard symbol names and valid platform layouts. The logger ignores messages. Do not use a saved state outside its original live session. A native model can store pointers in its serialized bytes.

## Model exchange

The solver requires `maxStep` in seconds. It takes classical fourth-order Runge–Kutta steps up to that size, ending at scheduled events and communication boundaries. It rereads states after a discrete update. A change between positive and non-positive indicator values brackets an event. Bisection places the unit on the new side within `eventTolerance` seconds (default 1e-12). Integrator-step requests, discrete input changes and time events also enter event mode. Each input batch is held through the interval. A step ending in termination permits final reads. Termination strictly inside an interval rejects it so the caller can retry with a shorter interval.

Choose a small enough step to bracket individual events. Two crossings of the same indicator inside a single trial can escape detection. This fixed-step method has no stiff solver or adaptive error control. `tolerance` belongs to the FMU experiment. `maxSubsteps` (default 100,000) and `maxEventIterations` (default 100) bound repeated work. Failed trials restore the next event time along with component bytes when serialization is available. The current driver assumes the flattened state and indicator counts stay fixed after configuration. FMI 2 state links use one-based XML indices. FMI 3 uses value references.

### Independent model exchange checks

The [FMPy 0.3.32 traces](../../functions/tests/fixtures/fmi2-motion.json) use Reference FMUs v0.0.42, CVode with relative tolerance 1e-11, and no extra output rows at discontinuities. The [regressions](../../functions/tests/fmi2.test.ts) include independent TypeScript equations, event iterations, rejected trials, scheduled event recovery, reusable memory and FMI 3 references. The native example read both versions through their C interfaces, compared initial and all subsequent values, and replayed from the midpoint. Each version and mode contributed 624 points over two seconds. Co-simulation matched the FMI 2 reference values exactly for both versions. The table shows the maximum absolute model exchange differences against the FMI 2 CVode baseline using a 0.005 s internal step.

| Model | Communication interval | Samples | Peak model exchange difference |
| --- | ---: | ---: | ---: |
| Dahlquist | 0.1 s | 21 | 1.56 × 10⁻¹⁰ |
| VanDerPol | 0.01 s | 201 | 2.50 × 10⁻⁹ |
| BouncingBall | 0.01 s | 201 | 5.30 × 10⁻¹⁰ across position in m and velocity in m/s |
| Stair | 0.01 s | 201 | Exact counter |

A fifth native model, Feedthrough, returned all five FMI 2 and fourteen FMI 3 scalar types tested over 20 input batches per mode. The same model closed the loop around a 2 kg rigid body. Across both versions, both interfaces, TypeScript, scalar WASM and SIMD WASM, peak velocity and position errors against the discrete solution stayed below 2.8 × 10⁻¹⁶ in SI units.

## Sensitivities and time derivatives

Use `directionalDerivative` to predict how a small change in several known variables affects a set of unknowns. For a weighted scalar objective, `adjointDerivative` propagates its gradient in the opposite direction. For example, after accepting a step of the Van der Pol model, take the acceleration’s sensitivity to position and velocity.

```ts
const rates = ['der(x0)', 'der(x1)'];
const state = ['x0', 'x1'];
const change = session.directionalDerivative(rates, state, [0.75, -0.25]);
const gradient = session.adjointDerivative(rates, state, [0, 1]);
const { rows, columns, data } = session.jacobian(rates, state);
```

All three calls use the current state and leave the communication clock unchanged. A product evaluates J times the seed for a forward call, or Jᵀ times the seed for an adjoint call. These are instantaneous partials supplied by the unit. Total sensitivities over an interval also require propagating perturbations through integration and events. Choose known and unknown variables valid for the component and operating mode.

The XML flags `providesDirectionalDerivative` in FMI 2 and `providesDirectionalDerivatives` and `providesAdjointDerivatives` in FMI 3 determine availability. The session also checks that the binding implements the operation. For a full matrix, it selects the available direction requiring fewer calls. Read entry (i, j) at `data[i * columns + j]`. Variables keep their requested order. Flatten arrays with the last index changing fastest. Repeated references in the same list, empty extents, discrete variables, non-finite seeds and invalid host replies are rejected.

Use `session.outputDerivatives([['h', 1], ['v', 1]])` for the **time derivatives** of two continuous real outputs in co-simulation. Each pair gives a name and a positive order bounded by the unit’s `maxOutputDerivativeOrder`. The default maximum is zero. Requests may use different orders for one output. Results are copied into one flat Float64Array in request order.

The [native FMI 2](../../examples/fmi2-native.mjs) and [native FMI 3](../../examples/fmi3-native.mjs) examples load the corresponding symbols for supported operations. For FMI 3, the first three arguments of the product bindings are the two reference arrays and the seed. The output derivative binding accepts reference/order pairs. An optional final count tells native bindings the total number of scalar results. The Reference FMUs WebAssembly implementation handles one component per reference for these three calls. Use a binding with flattened array support when requesting derivatives of arrays.

### Independent derivative measurements

The [tests](../../functions/tests/fmi-derivatives.test.ts) check [Van der Pol sensitivities](../../functions/tests/fixtures/fmi-derivatives.json) and [BouncingBall time derivatives](../../functions/tests/fixtures/fmi-output-derivatives.json) against FMPy 0.3.32 and [Reference FMUs v0.0.42](https://github.com/modelica/Reference-FMUs/tree/75d16f87da2fba3c552c99cd683128a9591c1fa3). The separate native and WebAssembly trials also repeated each trajectory from a serialized checkpoint.

- Van der Pol used μ = 0.25, 1 and 2. Take 100 steps of 20 ms and record every fifth point including the initial state. In both FMI versions the columns are the step, x₀, x₁, both entries of J(0.75, −0.25)ᵀ and the second entry of J(0.625, 0.375)ᵀ with the columns requested in reverse order. FMI 3 appends Jᵀ(−2, 0.5)ᵀ and −0.125 times the second row with reversed columns. All 63 points per host and their replays agreed exactly with the native capture.
- The BouncingBall libraries implement first derivatives of height and velocity, but the supplied model descriptions omit their maximum order. The unmodified descriptions disable these requests. For the comparison only, the driver declared order one on an in-memory XML copy and called the compiled implementation directly from FMPy. The columns are the step, height, velocity, acceleration and rate of change of height. Across 60 steps of 25 ms per host and their replays, all values matched exactly. This measures the functions with the explicit capability declaration. The stock XML does not advertise them.

## FMI 3 matrices and vector ports

The XML reader follows `Dimension start` and `Dimension valueReference` declarations, including references to scalar UInt64 structural parameters declared later in the file. Set their initial values through `structuralParameters` using bigint. The host validates the full batch, enters configuration mode when overrides are present, sets the sizes and leaves configuration mode before assigning ordinary parameters. Session shapes stay fixed after this point. The original parsed description can start another instance with different sizes.

For example, the [StateSpace model](https://github.com/modelica/Reference-FMUs/tree/v0.0.42/StateSpace) uses `m` inputs, `n` states and `r` outputs. This system models a driven damped oscillator with position and velocity outputs.

```ts
const session = startFmi3ModelExchange(parseFmi3ModelExchangeDescription(root), unit, {
  maxStep: 0.001,
  structuralParameters: { m: 1n, n: 2n, r: 2n },
  parameters: { A: [0, 1, -25, -2], B: [0, 1], C: [1, 0, 0, 1], D: [0, 0] },
  inputs: { u: [1] },
});
session.advance(0.1, { u: [1] });
console.log(session.dimensions('B'), session.readArray('y')); // [2, 1] and [position, velocity]
```

- Pass one flat array per variable. The last dimension varies fastest. A one-element array still takes a list. Use `readArray(name)` to get an independent copy and `dimensions(name)` for the extents. A collapsed dimension produces an empty list without calling an accessor.
- Array getters receive one value reference and a second argument giving the number of output values. Setters receive one reference and the complete typed values. For binary arrays each element is a separate byte buffer. The [native binding](../../examples/fmi3-native.mjs) passes the two different counts to the C API.
- The names in `continuousStates` follow the derivative order in ModelStructure. `continuousStateCount` and `eventIndicators` count all components after flattening. State and derivative shapes must agree, including structural references. The current adapter supports an initial size override and no resizing during integration.
- A body port may use `linearVelocity: { array: 'u', scale: -1 }` and `force: { array: 'y' }` to supply and read entire real vectors. Each port requires a rank-one variable of exactly the component count. Conversions apply to every element and a failed read restores the participating sessions and the rigid state.

### StateSpace measurements

The [fixture](../../functions/tests/fixtures/fmi3-state-space.json) records FMPy 0.3.32 runs of the native Reference FMUs v0.0.42 StateSpace library. Each mode has 20 samples spaced 25 ms apart in six layouts (m, n, r) of (3,3,3), (2,4,1), (1,2,3), (3,1,2), (5,5,5) and (0,2,2). Starting at zero, inputs reverse at sample 8 and change again at sample 16. Co-simulation uses the unit's internal solver. Model exchange uses SciPy DOP853 at relative tolerance 10⁻¹² and absolute tolerance 10⁻¹⁴. A separate matrix exponential check gave peak state or output differences of 0.000376 and 3.34 × 10⁻¹⁶ respectively.

The [native example](../../examples/fmi-arrays.mjs) takes `runFmi` from the native host, a parsed document element, the absolute library path and the fixture. Its co-simulation results matched all 120 samples exactly. Model exchange with 1 ms Runge–Kutta steps differed by at most 5.35 × 10⁻¹⁴. Restoring each halfway checkpoint and repeating the input schedule gave the same final state. The [repository tests](../../functions/tests/fmi-arrays.test.ts) supply the equations directly and exercise vector feedback with TypeScript and both PhysJS WASM steppers.

The [upstream WebAssembly adapter](https://github.com/modelica/Reference-FMUs/blob/v0.0.42/Wasm/fmu_wasm.c#L514-L552) sizes Float64 reads and writes by the number of references. The distributed StateSpace component rejected the first nine-value matrix for one reference. Use its native library or an array-aware binding for these experiments.

## FMI 3 scheduled execution

Scheduled-execution units expose clocked model partitions. PhysJS runs one partition at a time. It orders simultaneous ticks by increasing numeric priority, then by XML declaration order. A countdown can add a new partition at the same instant. The host queries output clocks and countdown intervals **inside** the clock-update callback and consumes each output pulse once. The [FMI 3 state machine](https://fmi-standard.org/docs/3.0.2/#ClockUpdateMode) describes the calls allowed in each mode.

```ts
import {
  parseFmi3ScheduledExecutionDescription,
  startFmi3ScheduledExecution,
} from '@danielsimonjr/physjs';

const model = parseFmi3ScheduledExecutionDescription(root);
const session = startFmi3ScheduledExecution(model, instance, {
  stopTime: 10,
  observe: ['totalInClockTicks', 'result2'],
});
const first = session.runUntil(4, [
  { time: 0, clock: 'inClock2', inputs: { input2: 1 } },
  { time: 1, clock: 'inClock2', inputs: { input2: 17 } },
]);
console.log(first.at(-1)?.clock, first.at(-1)?.values); // inClock3 at 4 seconds
const rest = session.runUntil(9);
session.terminate();
```

Use absolute times in the unit's time scale. Each call closes the interval through the supplied end time, including the start instant on the first call. Supply external triggers for that interval in any order. The host validates input batches before execution and assigns each batch immediately before its partition runs. Repeating a clock at a closed instant raises an error. `nextTime` gives the next internally scheduled tick, or Infinity when no timed tick is pending. External triggers are passed by the caller.

- Constant, fixed and tunable clocks use initial shifts. XML counters and resolution give an integer time grid until conversion to floating point at each tick. Clocks with decimal intervals count ticks from a fixed origin. The scheduler groups nearly equal times within twice machine epsilon relative to the larger time.
- For an externally specified fixed or tunable period, pass an optional `intervals` map during initialization. For tunable clocks, `setInterval(name, seconds)` changes the next interval relative to the last tick. It rejects changes that would schedule a tick in an already closed interval. The initial shift remains in effect before the first activation. For internally timed periodic clocks the host reads both period and shift during initialization.
- Changing clocks publish their first interval during initialization and refresh it after each activation. Countdown clocks can replace a pending deadline when their interval qualifier changes. A zero delay is valid for a different partition at the current instant. The same partition cannot activate twice at that instant.
- A serializable unit supports `snapshot()`, `restore(checkpoint)` and automatic rollback on failed activations. A snapshot includes future deadlines, period changes and the component bytes. A failed activation on a unit without serialization ends that session. The default limit is 100,000 activations per call.

### Native clock measurements

The [Clocks example](../../examples/fmi-clocks.mjs) accepts a parsed [Reference FMUs Clocks](https://github.com/modelica/Reference-FMUs/tree/v0.0.42/Clocks) document, the absolute path to the trusted native library and a list of external trigger times. The [FMPy traces](../../functions/tests/fixtures/fmi3-clock-schedule.json) use the 0.0.42 library and FMPy 0.3.32. Both hosts ran four schedules through 9.75 s. At 4 s a periodic tick started an immediate countdown, alongside a coincident external trigger in one trial. All 66 activations, six observed integer channels and 12 output pulses matched. [Additional tests](../../functions/tests/fmi-schedule.test.ts) cover period changes, replay and invalid input. The reference FMU has no serialized state.

This implementation uses synchronous callbacks on the calling thread. It does not preempt active tasks, enforce real-time deadlines or run multiple FMUs concurrently. Fractional XML timing is supported. The runtime binding queries and sets intervals in decimal form.

## FMI 3 early returns and co-simulation events

A bouncing body can reach the floor between two communication points. A controller can also have a scheduled switch inside the interval. The importer can service these events and still expose just one completed interval to the world.

```ts
const model = parseFmi3Description(root);
const flags = { eventModeUsed: true, earlyReturnAllowed: true };
const unit = component.coSimulation.CoSimulationInstance.instantiateCoSimulation(
  'impact', model.instantiationToken, '', false, false,
  flags.eventModeUsed, flags.earlyReturnAllowed, new Uint32Array()
);
try {
  const session = startFmi3(model, unit, { ...flags, stopTime: 1 });
  session.advance(0.5);
  console.log(session.real('h'), session.real('v'));
  session.terminate();
} finally {
  unit[Symbol.dispose]();
}
```

The flags in `Fmi3CoSimulationSettings` must match instantiation. The [native helper](../../examples/fmi-native.mjs) forwards the experiment flags automatically. Each flag defaults to false.

- `eventModeUsed` requires `hasEventMode` in the XML. It runs discrete updates after initialization and after each input batch, at scheduled times and on a request by the FMU. The next event time must advance. Discrete iterations are bounded by `maxEventIterations` (default 100).
- `earlyReturnAllowed` lets a unit return at its own communication point. The importer continues from `lastSuccessfulTime` and holds the same input until the outer endpoint unless an intermediate callback replaces it. A return can request an event even at the start of an interval. A complete step can have a different internal time with a fixed-step FMU. The requested endpoint then remains the communication point.
- `maxSubsteps` bounds calls per interval (default 10,000), including same-time returns. An off-grid split requires variable communication steps. Partial termination, exhausted budgets and invalid times fail the interval. Checkpoint restore also restores the next scheduled event. Choose compatible steps and only enable event mode with a unit that implements all three event methods.
- Rigid coupling still samples the final loads once per world step. Internal events do not subdivide the rigid integrator. For load discontinuities, reduce the world step or arrange for it to end at each switch.

### Native event measurements

The [reference data](../../functions/tests/fixtures/fmi3-events.json) contain 206 calls and 104 outer endpoints recorded with FMPy 0.3.32 and Reference FMUs v0.0.42. Five BouncingBall runs vary the interval from 0.125 to 1.5 seconds and vary the flags independently. Three Stair runs schedule events every second and request termination at nine seconds. Across all eight trials the models requested event mode 99 times and returned early 84 times. Each call records start, requested endpoint, internal time, event and early-return flags.

The [host example](../../examples/fmi-events.mjs) checks both a forward run and a checkpoint replay. Native and WebAssembly components agreed with every call and outer time within 10⁻¹² s, including all event flags and termination decisions. All 80 height and velocity pairs matched to 10⁻¹² in SI units. The native counter matched at all 24 endpoints. The [upstream WebAssembly wrapper](https://github.com/modelica/Reference-FMUs/blob/v0.0.42/Wasm/fmu_wasm.c#L570) returns an error for Int32 reads. Set `readCounter: false` for that wrapper to check Stair timing and termination only. The [portable tests](../../functions/tests/fmi-events.test.ts) replay the recorded decisions and test divergence, same-instant events, discrete inputs and coupled rollback.

## FMI 3 intermediate updates

An FMU that declares `providesIntermediateUpdate` can call the importer during a communication step. Use [Intermediate Update Mode](https://fmi-standard.org/docs/3.0.2/#IntermediateUpdateMode) for higher-rate sampling or interpolating continuous inputs. The FMU chooses the callback times. The example reads a BouncingBall model with the [native host](../../examples/fmi3-native.mjs).

```js
const host = openFmi3Library(model, libraryPath, { intermediateVariables: ['h', 'v'] });
try {
  const history = [];
  const session = startFmi3(model, host.instance, {
    intermediateUpdate({ time, stepFinished, getAllowed, outputs }) {
      if (stepFinished && getAllowed) history.push([time, outputs.h, outputs.v]);
    }
  });
  session.advance(0.125);
  session.terminate();
} finally {
  host.close();
}
```

- Only continuous real inputs and outputs marked `intermediateUpdate="true"` can be registered. For a custom binding call `fmi3IntermediateReferences(model, names)` before instantiation. Pass those references to the FMU and expose the same list and a synchronous `doStep` in `instance.intermediate`. Forward each callback to the notification function supplied to that method. It returns a requested early return time or `undefined`. Never propagate a JavaScript exception through a native callback.
- When `getAllowed` is true, the sample contains copies of all selected outputs, including flat arrays in configured dimensions. Tentative samples can be revised at earlier times. Times cannot decrease past the last finished internal step. Keep a tentative estimate separate from accepted history.
- When `setRequested` is true, return e.g. `{ inputs: { u: start + slope * (time - t0) } }` to supply an intermediate value. The importer reads all registered outputs first and validates the full assignment before writing. Omitted inputs retain their last values. Interpolation consistency at the next communication point is the caller’s responsibility.
- If the sample says `canReturnEarly`, a response can include `earlyReturnTime` inside the current communication interval. The importer checks the XML capability, the experiment flag and the FMU’s permission. The FMU reports its actual return time and the session completes the remaining interval. A request does not force the FMU to stop.
- Keep callbacks synchronous. Re-entering the current session is invalid. On failure a session with serialized state restores the last communication point. Defer external side effects until the outer interval succeeds. Neither checkpoint restore nor a failed step can undo writes to an application log.

For a WebAssembly component transpiled with jco, use [the WIT callback module](../../examples/fmi-intermediate-wasm.mjs) as `callbacks.mjs` in both import mappings below. Pass the selected references to `instantiateCoSimulation` and call `bindIntermediate(instance, references)` from the same module before starting the session. Use a separate callback module for nested calls between different units.

### Intermediate measurement comparison

The [FMPy data](../../functions/tests/fixtures/fmi3-intermediate.json) use BouncingBall from Reference FMUs v0.0.42. A 125 ms interval without importer event handling produced 625 intermediate readings over five calls. With event handling and early returns, two 500 ms intervals required four calls and produced 1,000 readings. Each internal step was 1 ms. At 453 ms the reported height was −0.00432818 m. The sample precedes event resolution. The following sample was above ground with positive velocity.

The [host example](../../examples/fmi-intermediate.mjs) ran both traces and repeated them from checkpoints. The Linux x86-64 library and the WebAssembly component each matched all 3,250 times, heights and velocities and 14 endpoint triples exactly. In the native failure test the fourth callback threw. The host returned from the native call, restored the initial state and repeated all 125 readings. BouncingBall requests no input writes and disallows importer return requests at these callbacks. The [protocol tests](../../functions/tests/fmi-intermediate.test.ts) exercise input interpolation, tentative samples, variable-sized arrays, rejected batches and requested returns separately.

## FMI 3 WebAssembly co-simulation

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

`parseFmi3Description` extracts names, value references, types, directly specified units, variability, causality, state and step capabilities. It performs structural checks only. Use a schema validator for full XML validation. By default, leave both early return and event mode disabled at instantiation. The application retains ownership of the instance and should release its resources on all paths.

Parameter assignments precede entry into initialization mode. Initial inputs are set inside initialization mode. With the default settings, each `advance(dt, inputs)` validates the batch, sets new inputs and calls the unit’s `doStep` once. Fixed communication steps remain constant until restoration. The model chooses its internal integration method. Choose a communication interval compatible with its internal step. A warning status permits continuation. An error, discard or unnegotiated event or early return rejects the step. On a full-step termination request, read the final values before terminating the session.

Use `read(name)` for typed values and `real(name)` for finite floating-point values. The adapter supports both float widths, signed and unsigned 8-, 16-, 32- and 64-bit integers, enumerations, Boolean, string and binary scalar values on bindings that implement the corresponding accessors. Use bigint for 64-bit integers and enumerations. The [v0.0.42 WebAssembly implementation](https://github.com/modelica/Reference-FMUs/blob/v0.0.42/Wasm/fmu_wasm.c) implements Float64 accessors and returns errors for the other scalar types. The [typed binding tests](../../functions/tests/fmi3.test.ts) check the remaining conversions with an in-process host.

## Project Chrono body frames

When a component uses the [Chrono 10 FMI 2 naming convention](https://github.com/projectchrono/chrono/blob/10.0.0/src/chrono_fmi/fmi2/ChFmuToolsImport.h) or [FMI 3 convention](https://github.com/projectchrono/chrono/blob/10.0.0/src/chrono_fmi/fmi3/ChFmuToolsImport.h), the port names identify the components of a vector or frame. For example, a wheel assembly can send its moving spindle frame and receive a world-space wrench. For a 3D world with body handle `wheel` and an initialized session, use

```ts
const link = {
  session,
  bodies: [
    {
      body: wheel,
      chronoFrame: { name: 'spindle', position: [0, 0.15, 0] },
      force: chronoFmiVector('tire_force'),
      torque: chronoFmiVector('tire_moment'),
    },
  ],
};
stepFmiWorld(world, 0.001, [link]);
```

Specify the marker’s position and rotation relative to the **authored body origin**. Both default to the identity transform. The coupling sends the initial world pose, point velocity and quaternion derivative before advancing the unit. It applies any returned force at the marker, including its moment about the center of mass. A separately returned torque adds to that moment. To use a force already reduced to the center of mass, omit the marker and supply frame data through `inputs`. Ordinary position and rotation ports continue to describe the solver frame. Avoid assigning the same component twice.

- A vector uses `.x`, `.y`, `.z` and a quaternion uses `.e0`, `.e1`, `.e2`, `.e3` in scalar-first order. Use `chronoFmiVector(name)` and `chronoFmiQuaternion(name)` for the ordered names.
- A frame uses `.pos` and `.rot`. A moving frame adds `.pos_dt` and `.rot_dt`. Use `moving: false` to send pose only. All numbers use SI units. The angular velocity ω is expressed in parent axes, so q̇ = ½ (0, ω) q. Readback uses twice the vector part of q̇ q* and checks that q̇ is tangent to the unit sphere.
- In 2D supply a two-component local position and a single angle in radians. World frame fields remain three-dimensional. Map a planar force to two scalar names and a planar torque to one. Prescribed position targets report their last accepted velocity.
- Call `fmiBodyFrame(world, body, marker)` to sample a marker independently. `chronoFmiFrameValues(name, frame)` accepts a pose or a complete moving frame and returns named scalar inputs. Read scalar outputs with `readChronoFmiFrame(session, name)` or `readChronoFmiMovingFrame(session, name)`.

### Chrono moving frame measurements

The [public tests](../../functions/tests/fmi-frames.test.ts) compare [96 compositions](../../functions/tests/fixtures/chrono-fmi-frames.csv) to Project Chrono 10.0.0 `ChFrameMoving`. Each row contains dimension, parent position, orientation, linear and parent-space angular velocity, local marker position and orientation, followed by the expected world position, orientation, linear velocity, quaternion derivative and angular velocity. Use three entries per vector and four per quaternion. The controls cover 32 planar and 64 spatial poses, sign reversals and non-aligned axes.

Peak component differences were 8.89 × 10⁻¹⁶ m, 4.58 × 10⁻¹⁶ in orientation, 7.11 × 10⁻¹⁵ m/s, 1.78 × 10⁻¹⁵ s⁻¹ and 4.45 × 10⁻¹⁵ rad/s. The reference measures frame operations directly. A separate host test applies 6 N at a 2 m lever arm and exercises duplicate assignments and rollback on the TypeScript and WebAssembly steppers. A full Chrono tire FMU still needs an end-to-end co-simulation comparison.

## Force exchange with a rigid world

Give `stepFmiWorld(world, dt, couplings, advance)` (also exported as `stepFmi3World`) one entry per session. The optional last argument defaults to `step` and also accepts a synchronous WASM stepper. The [damper example](../../examples/fmi3.mjs) uses this coupling with the Feedthrough model on a 2 kg body moving at 1 m/s.

```js
const links = [{ session, bodies: [{
  body,
  linearVelocity: [{name: 'Float64_continuous_input', scale: -2}, null],
  force: ['Float64_continuous_output', null]
}] }];
stepFmi3World(world, 0.1, links);
```

Each port maps position, rotation, linear velocity and angular velocity components to model inputs. Use the order and dimensions of the corresponding PhysJS getter. Force and torque outputs are world-frame loads applied through a dynamic body's centre of mass. A port's axis lists must contain one entry per component. A string names the variable, `null` leaves an axis unconnected and `{name, scale, offset}` applies an affine conversion in the direction of data flow. Additional inputs belong in the coupling's `inputs` object. An input can have only one source.

The algorithm samples the initial rigid state once, advances each unit, holds the returned forces over the rigid step, then commits the trial world. This is a first-order partitioned method. Refine the communication interval for stiff feedback. It has no algebraic loop solver. Reacquire views of world arrays after a successful step.

Coupling requires matching simulation clocks and a working serialized state implementation on every unit. On failure, PhysJS discards the trial world and restores previously advanced units. An unsuccessful restore is itself an error. A standalone session without state support becomes unusable after a failed step. Checkpoints belong to the live session that created them. They cannot be transported in JSON or used to restore a different instance. The host owns external side effects and must prevent concurrent writes and reentrant calls.

## WebAssembly measurements

The [native reference trace](../../functions/tests/fixtures/fmi3-motion.json) comes from the Linux x86-64 C implementations at Reference FMUs v0.0.42. All three runs span two seconds. The first row is the initial state. The tests use the default parameters and no explicit event handling. Native time and state values matched the official wasm32-wasip2 components through PhysJS on Node 24 at all 423 communication points, including four rebounds. Saving and replaying from one second restored the second half exactly on the same live component.

| Model | Interval | Samples | Values at 2 s |
| --- | ---: | ---: | --- |
| Dahlquist | 0.1 s | 21 | x = 0.12157665459056928 |
| VanDerPol | 0.01 s | 201 | x₀ = 0.33410789282358644, x₁ = −1.8200689615488814 |
| BouncingBall | 0.01 s | 201 | h = 0.05488907778900016 m, v = −0.3525449129999987 m/s |

The comparison checks host communication with the same reference models across two builds. It does not compare the internal integrators to Chrono's. For the closed-loop damper, semi-implicit Euler predicts vₙ = 0.9ⁿ and xₙ = 0.9(1 − 0.9ⁿ). The largest absolute difference in either component was below 2.8 × 10⁻¹⁶ in SI units with TypeScript, scalar WASM and SIMD WASM. The repository tests use an independent scalar implementation to exercise step rejection, command validation, rollback across two instances, and restart in 2D and 3D. No reference FMU executable is in the package.
