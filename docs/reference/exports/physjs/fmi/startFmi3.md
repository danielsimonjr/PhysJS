[PhysJS Reference](../../index.md) / [FMI](index.md) / startFmi3

# startFmi3

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/fmi/session.ts:34`](https://github.com/danielsimonjr/PhysJS/blob/692fe3a3fb4c068cbb22aa6f403f54d03be84a4b/functions/src/fmi/session.ts#L34)

**Usage**

```ts
startFmi3(description, instance, settings?)
```

`startFmi3(description, instance, settings?)` runs an already instantiated FMI 3.0 co-simulation unit under the shared FMI session API, resolving structural parameters, initializing the experiment, and providing stepping, checkpointing, and sensitivity queries.

## Import

```ts
import { startFmi3 } from '@danielsimonjr/physjs';
```

## Details

- `settings` accepts `startTime` (default `0`), `stopTime`, `tolerance`, `structuralParameters` (`UInt64` bigints applied in configuration mode via `enterConfigurationMode`/`exitConfigurationMode` before initialization), `parameters`, `inputs`, plus co-simulation options `eventModeUsed` (default `false`), `earlyReturnAllowed` (default `false`), `intermediateUpdate`, `maxSubsteps` (default `10000`), and `maxEventIterations` (default `100`).
- `advance(dt, inputs?)` validates `dt`, `stopTime` bounds, and fixed-step rules (when `variableStep === false`), applies `inputs` as a batch, advances `time` (anchored to avoid drift across equal steps), and returns `{ time, steps, terminateSimulation }`. Unexpected `earlyReturn` or `eventHandlingNeeded` flags throw `Error('unexpected FMI early return or event request')`.
- `canRestore` is `true` when `description.serializedState` is `true` and `instance` provides `getFmuState`/`setFmuState`. `snapshot()` and `restore(checkpoint)` rewind both FMU state and event schedule; failed steps roll back automatically when `canRestore` is `true`, otherwise the session becomes unavailable (`ended === true`).
- Exposes `read`, `real` (finite real scalar), `readArray` (flattened array copy), `dimensions`, `checkScalar`, `terminate()`, live `time`/`steps`/`ended` getters, and capability-gated `outputDerivatives`, `directionalDerivative`, `adjointDerivative`, and `jacobian`.

### TypeScript signatures

```ts
function startFmi3(description: Fmi3Description, instance: Fmi3Instance, settings?: Fmi3CoSimulationSettings): { canRestore: boolean; read: (name: string) => Fmi3Value; real: (name: string) => number; advance: (dt: number, inputs?: Readonly<Record<string, Fmi3Value | Fmi3Array>>) => { time: number; steps: number; terminateSimulation: boolean; }; snapshot: () => Fmi3Checkpoint; restore: (key: Fmi3Checkpoint) => void; terminate(): void; outputDerivatives(requests: readonly (readonly [name: string, order: number])[]): Float64Array<ArrayBuffer>; directionalDerivative(unknowns: readonly string[], knowns: readonly string[], seed: Seed): Float64Array<ArrayBufferLike>; adjointDerivative(unknowns: readonly string[], knowns: readonly string[], seed: Seed): Float64Array<ArrayBufferLike>; jacobian(unknowns: readonly string[], knowns: readonly string[]): { rows: number; columns: number; data: Float64Array<ArrayBuffer>; }; description: Fmi3Description; checkScalar: (name: string, kind: "input" | "output") => void; dimensions(name: string): readonly number[]; readArray(name: string): Fmi3Value[]; time: number; steps: number; ended: boolean; }
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, createWorld, getLinearVelocity, parseFmi3Description, startFmi3, stepFmi3World } from '@danielsimonjr/physjs';
```

### Basic Examples

Start an FMI 3.0 session with a fixed parameter `k = 2`, advance three 0.25 s steps, and assert the output.

**In[1]:=**
```ts
const nod = (n, a = {}, c = []) => ({ nodeName: n, nodeType: 1, childNodes: c, getAttribute: (k) => a[k] ?? null });
const root = nod('fmiModelDescription', { fmiVersion: '3.0', modelName: 'Demo', instantiationToken: 'tok' }, [
  nod('CoSimulation', { modelIdentifier: 'Demo', canHandleVariableCommunicationStepSize: 'true' }),
  nod('ModelVariables', {}, [
    nod('Float64', { name: 'x', causality: 'output', valueReference: '1' }),
    nod('Float64', { name: 'k', causality: 'parameter', variability: 'fixed', valueReference: '2' }),
  ]),
]);
let x = 1, k = 1;
const ok = () => 'ok';
const unit = { enterInitializationMode: ok, exitInitializationMode: ok, terminate: ok, reset: ok, getFloat64: (r) => Float64Array.of(r[0] === 1 ? x : k), setFloat64: (r, v) => { if (r[0] === 2) k = v[0]; return 'ok'; }, doStep: (t, h) => { x -= h * k * x; return { lastSuccessfulTime: t + h, eventHandlingNeeded: false, terminateSimulation: false, earlyReturn: false }; } };
const session = startFmi3(parseFmi3Description(root), unit, { parameters: { k: 2 } });
session.advance(0.25);
session.advance(0.25);
const res = session.advance(0.25);
assert.equal(res.time, 0.75);
assert.equal(res.steps, 3);
assert.equal(session.real('x'), 0.125);
console.log(res.time, res.steps, session.real('x'));
```
**Out[1]=**
```text
0.75 3 0.125
```

### Scope

Use `snapshot()` and `restore()` on a serialized-state FMU and inspect capability-gated sensitivity helpers (`outputDerivatives`, `directionalDerivative`, `jacobian`).

**In[2]:=**
```ts
const nod = (n, a = {}, c = []) => ({ nodeName: n, nodeType: 1, childNodes: c, getAttribute: (k) => a[k] ?? null });
const root = nod('fmiModelDescription', { fmiVersion: '3.0', modelName: 'Demo', instantiationToken: 'tok' }, [
  nod('CoSimulation', { modelIdentifier: 'Demo', canHandleVariableCommunicationStepSize: 'true', canGetAndSetFMUState: 'true', canSerializeFMUState: 'true', providesDirectionalDerivatives: 'true', maxOutputDerivativeOrder: '1' }),
  nod('ModelVariables', {}, [
    nod('Float64', { name: 'x', causality: 'output', valueReference: '1' }),
    nod('Float64', { name: 'u', causality: 'input', valueReference: '2' }),
  ]),
]);
let x = 1, u = 0;
const ok = () => 'ok';
const unit = {
  enterInitializationMode: ok, exitInitializationMode: ok, terminate: ok, reset: ok,
  getFloat64: (r) => Float64Array.of(r[0] === 1 ? x : u), setFloat64: (_r, v) => { u = v[0]; return 'ok'; },
  doStep: (t, h) => { x -= h * x; return { lastSuccessfulTime: t + h, eventHandlingNeeded: false, terminateSimulation: false, earlyReturn: false }; },
  getFmuState: () => new Uint8Array(Float64Array.of(x, u).buffer),
  setFmuState: (b) => { const a = new Float64Array(b.slice().buffer); x = a[0]; u = a[1]; return 'ok'; },
  getOutputDerivatives: (_p, n) => Float64Array.from({ length: n }, () => -2),
  getDirectionalDerivative: (_uy, _ux, seed) => Float64Array.from(seed, (s) => 3 * s),
};
const session = startFmi3(parseFmi3Description(root), unit);
const cp = session.snapshot();
session.advance(0.25);
session.restore(cp);
const od = session.outputDerivatives([['x', 1]]);
const J = session.jacobian(['x'], ['u']);
assert.equal(session.real('x'), 1);
assert.equal(od[0], -2);
assert.equal(J.data[0], 3);
console.log(session.real('x'), od[0], J.data[0]);
```
**Out[2]=**
```text
1 -2 3
```

### Properties and Relations

Couple the session into `stepFmi3World` to apply a 12 N force output to a 2 kg rigid body over 0.1 s (`dv = 0.6 m/s`).

**In[3]:=**
```ts
const nod = (n, a = {}, c = []) => ({ nodeName: n, nodeType: 1, childNodes: c, getAttribute: (k) => a[k] ?? null });
const root = nod('fmiModelDescription', { fmiVersion: '3.0', modelName: 'Demo', instantiationToken: 'tok' }, [
  nod('CoSimulation', { modelIdentifier: 'Demo', canHandleVariableCommunicationStepSize: 'true', canGetAndSetFMUState: 'true', canSerializeFMUState: 'true' }),
  nod('ModelVariables', {}, [
    nod('Float64', { name: 'f', causality: 'output', valueReference: '1' }),
    nod('Float64', { name: 'u', causality: 'input', valueReference: '2' }),
  ]),
]);
let u = 0, f = 0;
const ok = () => 'ok';
const unit = { enterInitializationMode: ok, exitInitializationMode: ok, terminate: ok, reset: ok, getFloat64: (r) => Float64Array.of(r[0] === 2 ? u : f), setFloat64: (_r, v) => { u = v[0]; return 'ok'; }, doStep: (t, h) => { f = 3 * u; return { lastSuccessfulTime: t + h, eventHandlingNeeded: false, terminateSimulation: false, earlyReturn: false }; }, getFmuState: () => new Uint8Array(Float64Array.of(u, f).buffer), setFmuState: (b) => { const a = new Float64Array(b.slice().buffer); u = a[0]; f = a[1]; return 'ok'; } };
const session = startFmi3(parseFmi3Description(root), unit);
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 2 });
const [rep] = stepFmi3World(world, 0.1, [{ session, inputs: { u: 4 }, bodies: [{ body, force: ['f', null] }] }]);
const vx = getLinearVelocity(world, body)[0];
assert.ok(Math.abs(vx - 0.6) < 1e-12);
assert.equal(rep.loads[0].force[0], 12);
console.log(vx.toFixed(2), rep.loads[0].force[0]);
```
**Out[3]=**
```text
0.60 12
```

### Possible Issues

Invalid co-simulation settings, unexpected early returns without rollback, and non-finite `real()` outputs throw.

**In[4]:=**
```ts
const nod = (n, a = {}, c = []) => ({ nodeName: n, nodeType: 1, childNodes: c, getAttribute: (k) => a[k] ?? null });
const desc = parseFmi3Description(nod('fmiModelDescription', { fmiVersion: '3.0', modelName: 'D', instantiationToken: 't' }, [
  nod('CoSimulation', { modelIdentifier: 'D', canHandleVariableCommunicationStepSize: 'true' }),
  nod('ModelVariables', {}, [nod('Float64', { name: 'x', causality: 'output', valueReference: '1' })]),
]));
const ok = () => 'ok';
const base = { enterInitializationMode: ok, exitInitializationMode: ok, terminate: ok, reset: ok, getFloat64: () => Float64Array.of(NaN), setFloat64: ok, doStep: (t, h) => ({ lastSuccessfulTime: t + h, eventHandlingNeeded: false, terminateSimulation: false, earlyReturn: true }) };
const errs = [];
try { startFmi3(desc, base, { maxSubsteps: 0 }); } catch (e) { errs.push(e.name + ': ' + e.message); }
const s = startFmi3(desc, base);
try { s.real('x'); } catch (e) { errs.push(e.name + ': ' + e.message); }
try { s.advance(0.1); } catch (e) { errs.push(e.name + ': ' + e.message); }
assert.deepEqual(errs, [
  'RangeError: invalid FMI co-simulation settings',
  'RangeError: non-finite FMI output x',
  'Error: unexpected FMI early return or event request',
]);
assert.equal(s.ended, true);
console.log(errs.length, s.ended);
```
**Out[4]=**
```text
3 true
```

## See Also

See [`parseFmi3Description`](parseFmi3Description.md) for parsing the XML description, [`exportFmi3Scenario`](exportFmi3Scenario.md) for exporting PhysJS scenarios as FMI 3.0 co-simulation FMUs, [`stepFmi3World`](stepFmi3World.md) for coupled stepping, and [`startFmi2`](startFmi2.md) for FMI 2.0.

[`parseFmi3Description`](parseFmi3Description.md) · [`exportFmi3Scenario`](exportFmi3Scenario.md) · [`stepFmi3World`](stepFmi3World.md) · [`startFmi2`](startFmi2.md)

## Reference

- [Public API index](../../../API.md)
- [FMI category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/fmi/session.ts#L34`](https://github.com/danielsimonjr/PhysJS/blob/692fe3a3fb4c068cbb22aa6f403f54d03be84a4b/functions/src/fmi/session.ts#L34)

<!-- END GENERATED -->
