[PhysJS Reference](../../index.md) / [FMI](index.md) / startFmi2ModelExchange

# startFmi2ModelExchange

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/fmi/exchange.ts:68`](https://github.com/danielsimonjr/PhysJS/blob/692fe3a3fb4c068cbb22aa6f403f54d03be84a4b/functions/src/fmi/exchange.ts#L68)

**Usage**

```ts
startFmi2ModelExchange(model, unit, settings)
```

`startFmi2ModelExchange(model, unit, settings)` drives an FMI 2.0 Model Exchange unit with an embedded classical 4th-order Runge-Kutta (RK4) integrator, bisection event localization, and the shared FMI session API.

## Import

```ts
import { startFmi2ModelExchange } from '@danielsimonjr/physjs';
```

## Details

- `model` must be an `Fmi2Description` with `mode === 'ModelExchange'` (`TypeError('expected FMI 2 model exchange')` otherwise). If `model.needsCompletedStep` is `true`, `unit.completedIntegratorStep` is required (`TypeError('missing completedIntegratorStep')`).
- `settings` requires a positive finite `maxStep` (seconds); optional `eventTolerance` defaults to `1e-12` s, `maxSubsteps` to `100000`, and `maxEventIterations` to `100` (`RangeError('invalid FMI integration settings')` on violation). Also accepts the shared experiment options (`startTime`, `stopTime`, `tolerance`, `parameters`, `inputs`).
- During initialization, event mode is settled once (`Error('FMI termination during initialization')` if the unit terminates immediately). On each `advance(dt, inputs?)`, inputs are written in event mode and held across subsequent steps, and each internal substep up to `min(end, nextEventTime, t + maxStep)` integrates continuous states with 4-stage RK4.
- Event indicator sign crossings (`v > 0`) are bracketed and bisected down to `eventTolerance`; discrete updates at events iterate until `newDiscreteStatesNeeded` is `false` (bounded by `maxEventIterations`).
- Returns the shared session handle (`read`, `real`, `advance`, `snapshot`, `restore`, `terminate`, `canRestore`, `time`, `steps`, `ended`, `description`, and sensitivity helpers). Failed steps roll back when `canRestore` is `true`.

### TypeScript signatures

```ts
function startFmi2ModelExchange(model: Fmi2Description, unit: Fmi2ModelExchange, settings: FmiExchangeSettings): { canRestore: boolean; read: (name: string) => Fmi3Value; real: (name: string) => number; advance: (dt: number, inputs?: Readonly<Record<string, Fmi3Value | Fmi3Array>>) => { time: number; steps: number; terminateSimulation: boolean; }; snapshot: () => Fmi3Checkpoint; restore: (key: Fmi3Checkpoint) => void; terminate(): void; outputDerivatives(requests: readonly (readonly [name: string, order: number])[]): Float64Array<ArrayBuffer>; directionalDerivative(unknowns: readonly string[], knowns: readonly string[], seed: Seed): Float64Array<ArrayBufferLike>; adjointDerivative(unknowns: readonly string[], knowns: readonly string[], seed: Seed): Float64Array<ArrayBufferLike>; jacobian(unknowns: readonly string[], knowns: readonly string[]): { rows: number; columns: number; data: Float64Array<ArrayBuffer>; }; description: Fmi2Description; checkScalar: (name: string, kind: "input" | "output") => void; dimensions(name: string): readonly number[]; readArray(name: string): Fmi3Value[]; time: number; steps: number; ended: boolean; }
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { parseFmi2Description, startFmi2, startFmi2ModelExchange } from '@danielsimonjr/physjs';
```

### Basic Examples

Integrate `x' = -x` starting from `x(0) = 1` over three 0.1 s communication steps with `maxStep = 0.005` s and compare against `exp(-0.3)`.

**In[1]:=**
```ts
const n = (nodeName, attrs = {}, childNodes = []) => ({ nodeName, nodeType: 1, childNodes, getAttribute: (k) => attrs[k] ?? null });
const root = n('fmiModelDescription', { fmiVersion: '2.0', guid: 'abc', modelName: 'Decay', numberOfEventIndicators: '0' }, [
  n('ModelExchange', { modelIdentifier: 'Decay', canGetAndSetFMUstate: 'true', canSerializeFMUstate: '1', completedIntegratorStepNotNeeded: 'true' }),
  n('ModelVariables', {}, [
    n('ScalarVariable', { name: 'x', valueReference: '1', causality: 'output' }, [n('Real')]),
    n('ScalarVariable', { name: 'der(x)', valueReference: '2', causality: 'local' }, [n('Real', { derivative: '1' })]),
  ]),
  n('ModelStructure', {}, [n('Derivatives', {}, [n('Unknown', { index: '2' })])]),
]);
let x = 1, t = 0;
const ok = () => 'ok';
const unit = {
  setupExperiment: ok, enterInitializationMode: ok, exitInitializationMode: ok, terminate: ok, reset: ok,
  enterEventMode: ok, enterContinuousTimeMode: ok,
  newDiscreteStates: () => ({ newDiscreteStatesNeeded: false, terminateSimulation: false }),
  setTime: (v) => { t = v; return 'ok'; },
  getReal: () => Float64Array.of(x), setReal: ok,
  getContinuousStates: () => Float64Array.of(x), setContinuousStates: (v) => { x = v[0]; return 'ok'; },
  getDerivatives: () => Float64Array.of(-x), getEventIndicators: () => new Float64Array(0),
  getFmuState: () => new Uint8Array(Float64Array.of(t, x).buffer),
  setFmuState: (b) => { const a = new Float64Array(b.slice().buffer); t = a[0]; x = a[1]; return 'ok'; },
};
const session = startFmi2ModelExchange(parseFmi2Description(root, 'ModelExchange'), unit, { maxStep: 0.005 });
for (let i = 0; i < 3; i++) session.advance(0.1);
const val = session.real('x');
assert.ok(Math.abs(val - Math.exp(-0.3)) < 1e-6);
assert.equal(session.steps, 3);
console.log(val.toFixed(6), session.steps);
```
**Out[1]=**
```text
0.740818 3
```

### Scope

Time-scheduled events bracket each substep, and exceeding `maxSubsteps` throws and rolls the state back when serialized state is supported.

**In[2]:=**
```ts
const n = (nodeName, attrs = {}, childNodes = []) => ({ nodeName, nodeType: 1, childNodes, getAttribute: (k) => attrs[k] ?? null });
const root = n('fmiModelDescription', { fmiVersion: '2.0', guid: 'abc', modelName: 'Stair', numberOfEventIndicators: '0' }, [
  n('ModelExchange', { modelIdentifier: 'Stair', canGetAndSetFMUstate: 'true', canSerializeFMUstate: '1', completedIntegratorStepNotNeeded: 'true' }),
  n('ModelVariables', {}, [n('ScalarVariable', { name: 'counter', valueReference: '1', causality: 'output' }, [n('Integer')])]),
  n('ModelStructure', {}, []),
]);
let c = 1, t = 0;
const ok = () => 'ok';
const unit = {
  setupExperiment: ok, enterInitializationMode: ok, exitInitializationMode: ok, terminate: ok, reset: ok,
  enterEventMode: ok, enterContinuousTimeMode: ok,
  newDiscreteStates: () => { if (t === c) c += 1; return { newDiscreteStatesNeeded: false, terminateSimulation: false, nextEventTime: c }; },
  setTime: (v) => { t = v; return 'ok'; },
  getReal: () => new Float64Array(0), setReal: ok, getInteger: () => Int32Array.of(c),
  getContinuousStates: () => new Float64Array(0), setContinuousStates: ok,
  getDerivatives: () => new Float64Array(0), getEventIndicators: () => new Float64Array(0),
  getFmuState: () => new Uint8Array(Float64Array.of(t, c).buffer),
  setFmuState: (b) => { const a = new Float64Array(b.slice().buffer); t = a[0]; c = a[1]; return 'ok'; },
};
const session = startFmi2ModelExchange(parseFmi2Description(root, 'ModelExchange'), unit, { maxStep: 0.5, maxSubsteps: 2 });
let msg = '';
try { session.advance(1.5); } catch (e) { msg = e.message; }
assert.equal(msg, 'FMI integration step limit exceeded');
assert.equal(session.time, 0);
session.advance(0.75);
session.advance(0.45);
assert.equal(session.read('counter'), 2);
console.log(msg, '|', session.read('counter'));
```
**Out[2]=**
```text
FMI integration step limit exceeded | 2
```

### Properties and Relations

Snapshots rewind and replay the RK4 integration reproducibly, sharing the same session API as `startFmi2`.

**In[3]:=**
```ts
const n = (nodeName, attrs = {}, childNodes = []) => ({ nodeName, nodeType: 1, childNodes, getAttribute: (k) => attrs[k] ?? null });
const root = n('fmiModelDescription', { fmiVersion: '2.0', guid: 'abc', modelName: 'Decay', numberOfEventIndicators: '0' }, [
  n('CoSimulation', { modelIdentifier: 'Decay', canHandleVariableCommunicationStepSize: 'true' }),
  n('ModelExchange', { modelIdentifier: 'Decay', canGetAndSetFMUstate: 'true', canSerializeFMUstate: '1', completedIntegratorStepNotNeeded: 'true' }),
  n('ModelVariables', {}, [
    n('ScalarVariable', { name: 'x', valueReference: '1', causality: 'output' }, [n('Real')]),
    n('ScalarVariable', { name: 'der(x)', valueReference: '2', causality: 'local' }, [n('Real', { derivative: '1' })]),
  ]),
  n('ModelStructure', {}, [n('Derivatives', {}, [n('Unknown', { index: '2' })])]),
]);
let x = 1, t = 0;
const ok = () => 'ok';
const unit = {
  setupExperiment: ok, enterInitializationMode: ok, exitInitializationMode: ok, terminate: ok, reset: ok,
  enterEventMode: ok, enterContinuousTimeMode: ok, doStep: ok,
  newDiscreteStates: () => ({ newDiscreteStatesNeeded: false, terminateSimulation: false }),
  setTime: (v) => { t = v; return 'ok'; },
  getReal: () => Float64Array.of(x), setReal: ok,
  getContinuousStates: () => Float64Array.of(x), setContinuousStates: (v) => { x = v[0]; return 'ok'; },
  getDerivatives: () => Float64Array.of(-x), getEventIndicators: () => new Float64Array(0),
  getFmuState: () => new Uint8Array(Float64Array.of(t, x).buffer),
  setFmuState: (b) => { const a = new Float64Array(b.slice().buffer); t = a[0]; x = a[1]; return 'ok'; },
};
const me = startFmi2ModelExchange(parseFmi2Description(root, 'ModelExchange'), unit, { maxStep: 0.01 });
const co = startFmi2(parseFmi2Description(root), unit);
me.advance(0.1);
const cp = me.snapshot();
me.advance(0.1);
const x2 = me.real('x');
me.restore(cp);
me.advance(0.1);
assert.equal(me.real('x'), x2);
assert.equal(typeof co.advance, 'function');
console.log(me.real('x').toFixed(6), me.steps);
```
**Out[3]=**
```text
0.818731 2
```

### Possible Issues

Passing a CoSimulation description, non-positive `maxStep`, or omitting `completedIntegratorStep` when required throws before stepping.

**In[4]:=**
```ts
const n = (nodeName, attrs = {}, childNodes = []) => ({ nodeName, nodeType: 1, childNodes, getAttribute: (k) => attrs[k] ?? null });
const root = n('fmiModelDescription', { fmiVersion: '2.0', guid: 'abc', modelName: 'D', numberOfEventIndicators: '0' }, [
  n('CoSimulation', { modelIdentifier: 'D' }),
  n('ModelExchange', { modelIdentifier: 'D' }),
  n('ModelVariables', {}, []),
  n('ModelStructure', {}, []),
]);
const ok = () => 'ok';
const bare = { setupExperiment: ok, enterInitializationMode: ok, exitInitializationMode: ok, terminate: ok, reset: ok, enterEventMode: ok, enterContinuousTimeMode: ok, newDiscreteStates: () => ({ newDiscreteStatesNeeded: false, terminateSimulation: false }), setTime: ok, getReal: () => new Float64Array(0), setReal: ok, getContinuousStates: () => new Float64Array(0), setContinuousStates: ok, getDerivatives: () => new Float64Array(0), getEventIndicators: () => new Float64Array(0) };
const errs = [];
for (const fn of [
  () => startFmi2ModelExchange(parseFmi2Description(root), bare, { maxStep: 0.01 }),
  () => startFmi2ModelExchange(parseFmi2Description(root, 'ModelExchange'), bare, { maxStep: 0 }),
  () => startFmi2ModelExchange(parseFmi2Description(root, 'ModelExchange'), bare, { maxStep: 0.01 }),
]) {
  try { fn(); } catch (e) { errs.push(e.name + ': ' + e.message); }
}
assert.deepEqual(errs, [
  'TypeError: expected FMI 2 model exchange',
  'RangeError: invalid FMI integration settings',
  'TypeError: missing completedIntegratorStep',
]);
console.log(errs.length, errs[2]);
```
**Out[4]=**
```text
3 TypeError: missing completedIntegratorStep
```

## See Also

See [`parseFmi2Description`](parseFmi2Description.md) for parsing the FMI 2.0 XML, [`startFmi2`](startFmi2.md) for FMI 2.0 CoSimulation, and [`startFmi3ModelExchange`](startFmi3ModelExchange.md) for FMI 3.0 Model Exchange.

[`parseFmi2Description`](parseFmi2Description.md) · [`startFmi2`](startFmi2.md) · [`startFmi3ModelExchange`](startFmi3ModelExchange.md)

## Reference

- [Public API index](../../../API.md)
- [FMI category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/fmi/exchange.ts#L68`](https://github.com/danielsimonjr/PhysJS/blob/692fe3a3fb4c068cbb22aa6f403f54d03be84a4b/functions/src/fmi/exchange.ts#L68)

<!-- END GENERATED -->
