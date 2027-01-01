[PhysJS Reference](../../index.md) / [FMI](index.md) / startFmi2

# startFmi2

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/fmi/fmi2.ts:177`](https://github.com/danielsimonjr/PhysJS/blob/692fe3a3fb4c068cbb22aa6f403f54d03be84a4b/functions/src/fmi/fmi2.ts#L177)

**Usage**

```ts
startFmi2(description, unit, settings?)
```

`startFmi2(description, unit, settings?)` wraps an already instantiated FMI 2.0 co-simulation unit in the shared FMI session API for stepping, port reads, checkpoints, derivatives, and world coupling.

## Import

```ts
import { startFmi2 } from '@danielsimonjr/physjs';
```

## Details

- `description` must be an `Fmi2Description` with `mode === 'CoSimulation'` (`TypeError('expected FMI 2 co-simulation')` otherwise). `unit` is a host-owned synchronous `Fmi2Instance`. `settings` accepts `startTime` (default `0`), `stopTime`, `tolerance`, `parameters`, and `inputs` (passing a non-empty `structuralParameters` throws because FMI 2.0 has no configuration mode).
- Initialization writes `parameters`, calls `setupExperiment(tolerance, startTime, stopTime)` and `enterInitializationMode()`, writes `inputs`, and calls `exitInitializationMode()`. Any FMI status other than `'ok'` or `'warning'` throws `Error('<action> returned FMI status <code>')`.
- `advance(dt, inputs?)` validates `dt > 0`, `stopTime` bounds, and fixed-step constraints (when `variableStep === false`), applies `inputs` as a batch, calls `unit.doStep(time, dt, !canRestore)`, and returns `{ time, steps, terminateSimulation: false }`. Equal consecutive steps are counted from a single base anchor to avoid floating-point drift.
- `canRestore` is `true` when `description.serializedState` is `true` and `unit` supplies both `getFmuState` and `setFmuState`; `snapshot()` and `restore(checkpoint)` then enable rollback on failed steps and allow coupled stepping with `stepFmiWorld`. Without rollback, a failed step marks the session broken (`ended === true`).
- Supports `read`, `real`, `outputDerivatives` (when `maxOutputDerivativeOrder > 0` and `getRealOutputDerivatives` is provided), `directionalDerivative` and `jacobian` (when `providesDirectionalDerivatives` and `getDirectionalDerivative` are provided), and `terminate()`. All FMI 2.0 variables are scalar, so `readArray` throws `TypeError` for any of them, and `adjointDerivative` is unsupported (`TypeError('unsupported FMI adjoint derivative')` for valid continuous real variable names).

### TypeScript signatures

```ts
function startFmi2(description: Fmi2Description, unit: Fmi2Instance, settings?: Fmi3Experiment): { canRestore: boolean; read: (name: string) => Fmi3Value; real: (name: string) => number; advance: (dt: number, inputs?: Readonly<Record<string, Fmi3Value | Fmi3Array>>) => { time: number; steps: number; terminateSimulation: boolean; }; snapshot: () => Fmi3Checkpoint; restore: (key: Fmi3Checkpoint) => void; terminate(): void; outputDerivatives(requests: readonly (readonly [name: string, order: number])[]): Float64Array<ArrayBuffer>; directionalDerivative(unknowns: readonly string[], knowns: readonly string[], seed: Seed): Float64Array<ArrayBufferLike>; adjointDerivative(unknowns: readonly string[], knowns: readonly string[], seed: Seed): Float64Array<ArrayBufferLike>; jacobian(unknowns: readonly string[], knowns: readonly string[]): { rows: number; columns: number; data: Float64Array<ArrayBuffer>; }; description: Fmi2Description; checkScalar: (name: string, kind: "input" | "output") => void; dimensions(name: string): readonly number[]; readArray(name: string): Fmi3Value[]; time: number; steps: number; ended: boolean; }
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, createWorld, getLinearVelocity, parseFmi2Description, startFmi2, stepFmiWorld } from '@danielsimonjr/physjs';
```

### Basic Examples

Run a decaying FMI 2.0 co-simulation unit for three 0.25 s steps and verify state progression.

**In[1]:=**
```ts
const nod = (n, a = {}, c = []) => ({ nodeName: n, nodeType: 1, childNodes: c, getAttribute: (k) => a[k] ?? null });
const root = nod('fmiModelDescription', { fmiVersion: '2.0', guid: 'g', modelName: 'Demo', numberOfEventIndicators: '0' }, [
  nod('CoSimulation', { modelIdentifier: 'Demo', canHandleVariableCommunicationStepSize: 'true' }),
  nod('ModelVariables', {}, [nod('ScalarVariable', { name: 'x', valueReference: '1', causality: 'output' }, [nod('Real')])]),
]);
let x = 1;
const ok = () => 'ok';
const unit = { setupExperiment: ok, enterInitializationMode: ok, exitInitializationMode: ok, terminate: ok, reset: ok, getReal: () => Float64Array.of(x), setReal: ok, doStep: (_t, dt) => { x -= dt * x; return 'ok'; } };
const session = startFmi2(parseFmi2Description(root), unit);
session.advance(0.25);
session.advance(0.25);
const res = session.advance(0.25);
assert.equal(res.time, 0.75);
assert.equal(res.steps, 3);
assert.equal(res.terminateSimulation, false);
assert.equal(session.real('x'), 0.421875);
console.log(res.time, res.steps, session.real('x'));
```
**Out[1]=**
```text
0.75 3 0.421875
```

### Scope

Use `snapshot()` and `restore()` on an FMU declaring serialized state to rewind time, step count, and internal state.

**In[2]:=**
```ts
const nod = (n, a = {}, c = []) => ({ nodeName: n, nodeType: 1, childNodes: c, getAttribute: (k) => a[k] ?? null });
const root = nod('fmiModelDescription', { fmiVersion: '2.0', guid: 'g', modelName: 'Demo', numberOfEventIndicators: '0' }, [
  nod('CoSimulation', { modelIdentifier: 'Demo', canHandleVariableCommunicationStepSize: 'true', canGetAndSetFMUstate: 'true', canSerializeFMUstate: '1' }),
  nod('ModelVariables', {}, [nod('ScalarVariable', { name: 'x', valueReference: '1', causality: 'output' }, [nod('Real')])]),
]);
let x = 1;
const ok = () => 'ok';
const unit = { setupExperiment: ok, enterInitializationMode: ok, exitInitializationMode: ok, terminate: ok, reset: ok, getReal: () => Float64Array.of(x), setReal: ok, doStep: (_t, dt) => { x -= dt * x; return 'ok'; }, getFmuState: () => new Uint8Array(Float64Array.of(x).buffer), setFmuState: (b) => { x = new Float64Array(b.slice().buffer)[0]; return 'ok'; } };
const session = startFmi2(parseFmi2Description(root), unit);
session.advance(0.25);
const cp = session.snapshot();
session.advance(0.25);
session.restore(cp);
assert.equal(session.canRestore, true);
assert.equal(session.time, 0.25);
assert.equal(session.steps, 1);
assert.equal(session.real('x'), 0.75);
console.log(session.time, session.steps, session.real('x'));
```
**Out[2]=**
```text
0.25 1 0.75
```

### Properties and Relations

Couple an FMI 2.0 session directly into `stepFmiWorld` to apply a 4 N force to a 2 kg rigid body over 0.1 s.

**In[3]:=**
```ts
const nod = (n, a = {}, c = []) => ({ nodeName: n, nodeType: 1, childNodes: c, getAttribute: (k) => a[k] ?? null });
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 2 });
const root = nod('fmiModelDescription', { fmiVersion: '2.0', guid: 'g', modelName: 'Demo', numberOfEventIndicators: '0' }, [
  nod('CoSimulation', { modelIdentifier: 'Demo', canHandleVariableCommunicationStepSize: 'true', canGetAndSetFMUstate: 'true', canSerializeFMUstate: '1' }),
  nod('ModelVariables', {}, [
    nod('ScalarVariable', { name: 'force', valueReference: '50', causality: 'input' }, [nod('Real')]),
    nod('ScalarVariable', { name: 'load', valueReference: '50', causality: 'output' }, [nod('Real')]),
  ]),
]);
let load = 0;
const ok = () => 'ok';
const unit = { setupExperiment: ok, enterInitializationMode: ok, exitInitializationMode: ok, terminate: ok, reset: ok, getReal: () => Float64Array.of(load), setReal: (_r, v) => { load = v[0]; return 'ok'; }, doStep: ok, getFmuState: () => new Uint8Array(Float64Array.of(load).buffer), setFmuState: (b) => { load = new Float64Array(b.slice().buffer)[0]; return 'ok'; } };
const session = startFmi2(parseFmi2Description(root), unit);
stepFmiWorld(world, 0.1, [{ session, inputs: { force: 4 }, bodies: [{ body, force: ['load', null] }] }]);
const vx = getLinearVelocity(world, body)[0];
assert.ok(Math.abs(vx - 0.2) < 1e-12);
assert.equal(session.real('load'), 4);
console.log(vx.toFixed(2), session.real('load'));
```
**Out[3]=**
```text
0.20 4
```

### Possible Issues

Changing `dt` on a fixed-step FMU throws `RangeError`, and a `'discard'` status without rollback permanently ends the session.

**In[4]:=**
```ts
const nod = (n, a = {}, c = []) => ({ nodeName: n, nodeType: 1, childNodes: c, getAttribute: (k) => a[k] ?? null });
const mk = (varStep) => parseFmi2Description(nod('fmiModelDescription', { fmiVersion: '2.0', guid: 'g', modelName: 'D', numberOfEventIndicators: '0' }, [
  nod('CoSimulation', { modelIdentifier: 'D', canHandleVariableCommunicationStepSize: String(varStep) }),
  nod('ModelVariables', {}, [nod('ScalarVariable', { name: 'x', valueReference: '1', causality: 'output' }, [nod('Real')])]),
]));
const ok = () => 'ok';
const base = { setupExperiment: ok, enterInitializationMode: ok, exitInitializationMode: ok, terminate: ok, reset: ok, getReal: () => Float64Array.of(1), setReal: ok, doStep: ok };
const fixed = startFmi2(mk(false), base);
fixed.advance(0.25);
let e1 = '';
try { fixed.advance(0.5); } catch (e) { e1 = e.name + ': ' + e.message; }
const bad = startFmi2(mk(true), { ...base, doStep: () => 'discard' });
let e2 = '';
try { bad.advance(0.25); } catch (e) { e2 = e.name + ': ' + e.message; }
assert.equal(e1, 'RangeError: FMU requires a fixed communication step');
assert.equal(e2, 'Error: doStep returned FMI status discard');
assert.equal(bad.ended, true);
console.log(e1, '|', bad.ended);
```
**Out[4]=**
```text
RangeError: FMU requires a fixed communication step | true
```

## See Also

See [`parseFmi2Description`](parseFmi2Description.md) for parsing the FMI 2.0 XML, [`startFmi2ModelExchange`](startFmi2ModelExchange.md) for FMI 2.0 Model Exchange, [`startFmi3`](startFmi3.md) for FMI 3.0 CoSimulation, and [`stepFmiWorld`](stepFmiWorld.md) for rigid-world coupling.

[`parseFmi2Description`](parseFmi2Description.md) · [`startFmi2ModelExchange`](startFmi2ModelExchange.md) · [`startFmi3`](startFmi3.md) · [`stepFmiWorld`](stepFmiWorld.md)

## Reference

- [Public API index](../../../API.md)
- [FMI category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/fmi/fmi2.ts#L177`](https://github.com/danielsimonjr/PhysJS/blob/692fe3a3fb4c068cbb22aa6f403f54d03be84a4b/functions/src/fmi/fmi2.ts#L177)

<!-- END GENERATED -->
