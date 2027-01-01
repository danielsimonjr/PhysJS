[PhysJS Reference](../../index.md) / [FMI](index.md) / startFmi3ModelExchange

# startFmi3ModelExchange

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/fmi/exchange.ts:77`](https://github.com/danielsimonjr/PhysJS/blob/692fe3a3fb4c068cbb22aa6f403f54d03be84a4b/functions/src/fmi/exchange.ts#L77)

**Usage**

```ts
startFmi3ModelExchange(model, unit, settings)
```

`startFmi3ModelExchange(model, unit, settings)` drives an FMI 3.0 Model Exchange unit with an embedded 4th-order Runge-Kutta (RK4) integrator, bisection event localization, structural-parameter layout resolution, and the shared FMI session API.

## Import

```ts
import { startFmi3ModelExchange } from '@danielsimonjr/physjs';
```

## Details

- `model` must be an `Fmi3ExchangeDescription` with `mode === 'ModelExchange'` (`TypeError('expected FMI 3 model exchange')` otherwise). `settings.structuralParameters`, if given, re-resolves `UInt64` structural parameters and updates `continuousStateCount` and `eventIndicators` before initialization.
- `unit` implements the FMI 3.0 Model Exchange methods (`setTime`, `getContinuousStates`, `setContinuousStates`, `getContinuousStateDerivatives`, `getEventIndicators`, `enterEventMode`, `updateDiscreteStates`, `enterContinuousTimeMode`, and optional `completedIntegratorStep`, required when `model.needsCompletedStep` is `true`). If `updateDiscreteStates` sets `nextEventTimeDefined: true` without `nextEventTime`, `TypeError('missing next FMI event time')` is thrown.
- `settings` requires a positive finite `maxStep` (seconds); optional `eventTolerance` defaults to `1e-12` s, `maxSubsteps` to `100000`, and `maxEventIterations` to `100` (`RangeError('invalid FMI integration settings')` otherwise).
- Each `advance(dt, inputs?)` writes `inputs` in event mode (held for subsequent steps), integrates substeps of at most `maxStep` with 4-stage RK4, localizes event-indicator sign crossings by bisection to `eventTolerance`, and brackets scheduled `nextEventTime` events.
- Returns the shared FMI session handle (`read`, `real`, `readArray`, `advance`, `snapshot`, `restore`, `terminate`, `canRestore`, `time`, `steps`, `ended`, `description`, and capability-gated sensitivities). Pairs directly with `exportFmi3ModelExchange`.

### TypeScript signatures

```ts
function startFmi3ModelExchange(model: Fmi3ExchangeDescription, unit: Fmi3ModelExchange, settings: FmiExchangeSettings): { canRestore: boolean; read: (name: string) => Fmi3Value; real: (name: string) => number; advance: (dt: number, inputs?: Readonly<Record<string, Fmi3Value | Fmi3Array>>) => { time: number; steps: number; terminateSimulation: boolean; }; snapshot: () => Fmi3Checkpoint; restore: (key: Fmi3Checkpoint) => void; terminate(): void; outputDerivatives(requests: readonly (readonly [name: string, order: number])[]): Float64Array<ArrayBuffer>; directionalDerivative(unknowns: readonly string[], knowns: readonly string[], seed: Seed): Float64Array<ArrayBufferLike>; adjointDerivative(unknowns: readonly string[], knowns: readonly string[], seed: Seed): Float64Array<ArrayBufferLike>; jacobian(unknowns: readonly string[], knowns: readonly string[]): { rows: number; columns: number; data: Float64Array<ArrayBuffer>; }; description: Fmi3ExchangeDescription; checkScalar: (name: string, kind: "input" | "output") => void; dimensions(name: string): readonly number[]; readArray(name: string): Fmi3Value[]; time: number; steps: number; ended: boolean; }
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { parseFmi3ModelExchangeDescription, startFmi3ModelExchange } from '@danielsimonjr/physjs';
```

### Basic Examples

Integrate `x' = -x` from `x(0) = 1` over three 0.1 s steps with `maxStep = 0.01` s and verify against `exp(-0.3)`.

**In[1]:=**
```ts
const nod = (nodeName, attrs = {}, childNodes = []) => ({ nodeName, nodeType: 1, childNodes, getAttribute: (k) => attrs[k] ?? null });
const root = nod('fmiModelDescription', { fmiVersion: '3.0', modelName: 'Decay', instantiationToken: 'tok' }, [
  nod('ModelExchange', { modelIdentifier: 'Decay', canGetAndSetFMUState: 'true', canSerializeFMUState: 'true' }),
  nod('ModelVariables', {}, [
    nod('Float64', { name: 'der(x)', valueReference: '3', derivative: '15' }),
    nod('Float64', { name: 'x', valueReference: '15', causality: 'output' }),
  ]),
  nod('ModelStructure', {}, [nod('ContinuousStateDerivative', { valueReference: '3' }), nod('EventIndicator', { valueReference: '15' })]),
]);
let x = 1, t = 0;
const ok = () => 'ok';
const unit = {
  enterInitializationMode: ok, exitInitializationMode: ok, terminate: ok, reset: ok, enterEventMode: ok, enterContinuousTimeMode: ok,
  setTime: (v) => { t = v; return 'ok'; },
  updateDiscreteStates: () => ({ newDiscreteStatesNeeded: false, terminateSimulation: false, nextEventTimeDefined: false }),
  getContinuousStates: () => Float64Array.of(x), setContinuousStates: (v) => { x = v[0]; return 'ok'; },
  getContinuousStateDerivatives: () => Float64Array.of(-x), getEventIndicators: () => Float64Array.of(x),
  getFloat64: () => Float64Array.of(x), setFloat64: ok,
  getFmuState: () => new Uint8Array(Float64Array.of(t, x).buffer),
  setFmuState: (b) => { const a = new Float64Array(b.slice().buffer); t = a[0]; x = a[1]; return 'ok'; },
};
const session = startFmi3ModelExchange(parseFmi3ModelExchangeDescription(root), unit, { maxStep: 0.01 });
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

Write a scalar input on the first `advance` and verify it stays held on subsequent steps.

**In[2]:=**
```ts
const nod = (nodeName, attrs = {}, childNodes = []) => ({ nodeName, nodeType: 1, childNodes, getAttribute: (k) => attrs[k] ?? null });
const root = nod('fmiModelDescription', { fmiVersion: '3.0', modelName: 'Ramp', instantiationToken: 'tok' }, [
  nod('ModelExchange', { modelIdentifier: 'Ramp' }),
  nod('ModelVariables', {}, [
    nod('Float64', { name: 'der(x)', valueReference: '3', derivative: '15' }),
    nod('Float64', { name: 'x', valueReference: '15', causality: 'output' }),
    nod('Float64', { name: 'u', valueReference: '20', causality: 'input' }),
  ]),
  nod('ModelStructure', {}, [nod('ContinuousStateDerivative', { valueReference: '3' })]),
]);
let x = 1, u = 0, t = 0;
const ok = () => 'ok';
const unit = {
  enterInitializationMode: ok, exitInitializationMode: ok, terminate: ok, reset: ok, enterEventMode: ok, enterContinuousTimeMode: ok,
  setTime: (v) => { t = v; return 'ok'; },
  updateDiscreteStates: () => ({ newDiscreteStatesNeeded: false, terminateSimulation: false, nextEventTimeDefined: false }),
  getContinuousStates: () => Float64Array.of(x), setContinuousStates: (v) => { x = v[0]; return 'ok'; },
  getContinuousStateDerivatives: () => Float64Array.of(-u), getEventIndicators: () => new Float64Array(0),
  getFloat64: (r) => Float64Array.of(r[0] === 20 ? u : x), setFloat64: (_r, v) => { u = v[0]; return 'ok'; },
};
const session = startFmi3ModelExchange(parseFmi3ModelExchangeDescription(root), unit, { maxStep: 0.01 });
session.advance(0.1, { u: 2 });
session.advance(0.1);
assert.equal(session.read('u'), 2);
assert.ok(Math.abs(session.real('x') - 0.6) < 1e-12);
console.log(session.read('u'), session.real('x').toFixed(2));
```
**Out[2]=**
```text
2 0.60
```

### Properties and Relations

Directional derivatives and dense Jacobians delegate to the unit when `providesDirectionalDerivatives` is declared, while `snapshot()`/`restore()` replay the state deterministically.

**In[3]:=**
```ts
const nod = (nodeName, attrs = {}, childNodes = []) => ({ nodeName, nodeType: 1, childNodes, getAttribute: (k) => attrs[k] ?? null });
const root = nod('fmiModelDescription', { fmiVersion: '3.0', modelName: 'Decay', instantiationToken: 'tok' }, [
  nod('ModelExchange', { modelIdentifier: 'Decay', canGetAndSetFMUState: 'true', canSerializeFMUState: 'true', providesDirectionalDerivatives: 'true' }),
  nod('ModelVariables', {}, [
    nod('Float64', { name: 'der(x)', valueReference: '3', derivative: '15' }),
    nod('Float64', { name: 'x', valueReference: '15', causality: 'output' }),
  ]),
  nod('ModelStructure', {}, [nod('ContinuousStateDerivative', { valueReference: '3' })]),
]);
let x = 1, t = 0;
const ok = () => 'ok';
const unit = {
  enterInitializationMode: ok, exitInitializationMode: ok, terminate: ok, reset: ok, enterEventMode: ok, enterContinuousTimeMode: ok,
  setTime: (v) => { t = v; return 'ok'; },
  updateDiscreteStates: () => ({ newDiscreteStatesNeeded: false, terminateSimulation: false, nextEventTimeDefined: false }),
  getContinuousStates: () => Float64Array.of(x), setContinuousStates: (v) => { x = v[0]; return 'ok'; },
  getContinuousStateDerivatives: () => Float64Array.of(-x), getEventIndicators: () => new Float64Array(0),
  getFloat64: () => Float64Array.of(x), setFloat64: ok,
  getFmuState: () => new Uint8Array(Float64Array.of(t, x).buffer),
  setFmuState: (b) => { const a = new Float64Array(b.slice().buffer); t = a[0]; x = a[1]; return 'ok'; },
  getDirectionalDerivative: (_uy, _ux, seed) => Float64Array.from(seed, (s) => -s),
};
const session = startFmi3ModelExchange(parseFmi3ModelExchangeDescription(root), unit, { maxStep: 0.01 });
const J = session.jacobian(['der(x)'], ['x']);
const cp = session.snapshot();
session.advance(0.1);
const x1 = session.real('x');
session.restore(cp);
session.advance(0.1);
assert.equal(J.data[0], -1);
assert.equal(session.real('x'), x1);
console.log(J.data[0], session.real('x').toFixed(6));
```
**Out[3]=**
```text
-1 0.904837
```

### Possible Issues

Non-positive `maxStep`, missing `completedIntegratorStep`, or `nextEventTimeDefined: true` with undefined `nextEventTime` throw immediately.

**In[4]:=**
```ts
const nod = (nodeName, attrs = {}, childNodes = []) => ({ nodeName, nodeType: 1, childNodes, getAttribute: (k) => attrs[k] ?? null });
const mk = (me = {}) => parseFmi3ModelExchangeDescription(nod('fmiModelDescription', { fmiVersion: '3.0', modelName: 'D', instantiationToken: 't' }, [
  nod('ModelExchange', { modelIdentifier: 'D', ...me }),
  nod('ModelVariables', {}, []),
  nod('ModelStructure', {}, []),
]));
const ok = () => 'ok';
const base = { enterInitializationMode: ok, exitInitializationMode: ok, terminate: ok, reset: ok, enterEventMode: ok, enterContinuousTimeMode: ok, setTime: ok, updateDiscreteStates: () => ({ newDiscreteStatesNeeded: false, terminateSimulation: false, nextEventTimeDefined: false }), getContinuousStates: () => new Float64Array(0), setContinuousStates: ok, getContinuousStateDerivatives: () => new Float64Array(0), getEventIndicators: () => new Float64Array(0), getFloat64: () => new Float64Array(0), setFloat64: ok };
const errs = [];
for (const fn of [
  () => startFmi3ModelExchange(mk(), base, { maxStep: 0 }),
  () => startFmi3ModelExchange(mk({ needsCompletedIntegratorStep: 'true' }), base, { maxStep: 0.01 }),
  () => startFmi3ModelExchange(mk(), { ...base, updateDiscreteStates: () => ({ newDiscreteStatesNeeded: false, terminateSimulation: false, nextEventTimeDefined: true }) }, { maxStep: 0.01 }),
]) {
  try { fn(); } catch (e) { errs.push(e.name + ': ' + e.message); }
}
assert.deepEqual(errs, [
  'RangeError: invalid FMI integration settings',
  'TypeError: missing completedIntegratorStep',
  'TypeError: missing next FMI event time',
]);
console.log(errs.length, errs[2]);
```
**Out[4]=**
```text
3 TypeError: missing next FMI event time
```

## See Also

See [`parseFmi3ModelExchangeDescription`](parseFmi3ModelExchangeDescription.md) for parsing the XML description, [`exportFmi3ModelExchange`](exportFmi3ModelExchange.md) to export a PhysJS scenario as FMI 3.0 Model Exchange, [`startFmi3`](startFmi3.md) for CoSimulation, and [`startFmi2ModelExchange`](startFmi2ModelExchange.md) for FMI 2.0.

[`parseFmi3ModelExchangeDescription`](parseFmi3ModelExchangeDescription.md) · [`exportFmi3ModelExchange`](exportFmi3ModelExchange.md) · [`startFmi3`](startFmi3.md) · [`startFmi2ModelExchange`](startFmi2ModelExchange.md)

## Reference

- [Public API index](../../../API.md)
- [FMI category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/fmi/exchange.ts#L77`](https://github.com/danielsimonjr/PhysJS/blob/692fe3a3fb4c068cbb22aa6f403f54d03be84a4b/functions/src/fmi/exchange.ts#L77)

<!-- END GENERATED -->
