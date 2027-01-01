[PhysJS Reference](../../index.md) / [FMI](index.md) / startFmi3ScheduledExecution

# startFmi3ScheduledExecution

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/fmi/schedule.ts:202`](https://github.com/danielsimonjr/PhysJS/blob/692fe3a3fb4c068cbb22aa6f403f54d03be84a4b/functions/src/fmi/schedule.ts#L202)

**Usage**

```ts
startFmi3ScheduledExecution(model, unit, settings?)
```

`startFmi3ScheduledExecution(model, unit, settings?)` runs a synchronous FMI 3.0 Scheduled Execution unit over its parsed clock schedule, activating model partitions in priority order up to requested end times.

## Import

```ts
import { startFmi3ScheduledExecution } from '@danielsimonjr/physjs';
```

## Details

- `model` must be an `Fmi3ScheduleDescription` with `mode === 'ScheduledExecution'` (`TypeError('expected scheduled execution')` otherwise). `unit` provides `activateModelPartition(reference, time, clockUpdate)` plus `getClock` when output clocks are declared (`TypeError('missing FMI getClock')`).
- `settings` extends `Fmi3Experiment` with `observe` (non-clock variables sampled after each activation; naming a clock throws `TypeError('observe ticking clocks through activation outputs')`), `maxActivations` (safe integer >= 1, default `100000`), and `intervals` (initial positive periods for externally specified `'fixed'`/`'tunable'` periodic clocks, forwarded via `setIntervalDecimal`).
- `runUntil(end, triggers?)` advances the absolute clock schedule to `end` (rejecting `end < time` or `end > stopTime`), merging periodic ticks, countdown/changing clocks, and caller-supplied `triggers` for `'triggered'` input clocks. Equal-time activations coalesce within `2 * Number.EPSILON * max(|a|, |b|)` and execute in ascending `priority` then XML order, returning `{ time, clock, outputs, values }[]`.
- `setInterval(name, h)` retunes an externally `'tunable'` periodic clock between runs while keeping any already-scheduled first shift and rejecting intervals that would repeat a closed instant (`RangeError('new interval would repeat a closed instant')`).
- When `canRestore` is `true` (`serializedState` plus `getFmuState`/`setFmuState`), `snapshot()`/`restore()` capture both FMU bytes and clock slots, and failed `runUntil`/`setInterval` transactions roll back automatically; without rollback, a failure marks the scheduler unavailable (`ended === true`).

### TypeScript signatures

```ts
function startFmi3ScheduledExecution(model: Fmi3ScheduleDescription, unit: Fmi3ScheduledExecution, settings?: Fmi3ScheduleSettings): { description: Fmi3ScheduleDescription; runUntil: (end: number, triggers?: readonly Fmi3Trigger[]) => Fmi3Activation[]; setInterval: (name: string, h: number) => void; canRestore: boolean; snapshot: () => Fmi3Checkpoint; restore: (key: Fmi3Checkpoint) => void; readonly time: number; readonly steps: number; readonly ended: boolean; readonly nextTime: number; read(name: string): Fmi3Value; readArray(name: string): Fmi3Value[]; terminate(): void; }
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { parseFmi3ScheduledExecutionDescription, startFmi3ScheduledExecution } from '@danielsimonjr/physjs';
```

### Basic Examples

Run a constant 0.25 s clock to `t = 1` s and verify the 5 activations, observed counter, and `nextTime`.

**In[1]:=**
```ts
const nod = (nodeName, attrs = {}, childNodes = []) => ({ nodeName, nodeType: 1, childNodes, getAttribute: (k) => attrs[k] ?? null });
const desc = parseFmi3ScheduledExecutionDescription(nod('fmiModelDescription', { fmiVersion: '3.0', modelName: 'Timing', instantiationToken: 't' }, [
  nod('ScheduledExecution', { modelIdentifier: 'Timing', canGetAndSetFMUState: 'true', canSerializeFMUState: 'true' }),
  nod('ModelVariables', {}, [
    nod('Clock', { name: 'c', valueReference: '1001', causality: 'input', priority: '0', intervalVariability: 'constant', intervalDecimal: '0.25' }),
    nod('Int32', { name: 'n', valueReference: '2001', causality: 'output' }),
  ]),
]));
let count = 0;
const ok = () => 'ok';
const unit = { enterInitializationMode: ok, exitInitializationMode: ok, terminate: ok, reset: ok, getFloat64: () => new Float64Array(0), setFloat64: ok, getInt32: () => Int32Array.of(count), getFmuState: () => new Uint8Array(Int32Array.of(count).buffer), setFmuState: (b) => { count = new Int32Array(b.slice().buffer)[0]; return 'ok'; }, activateModelPartition: () => { count += 1; return 'ok'; } };
const session = startFmi3ScheduledExecution(desc, unit, { observe: ['n'] });
const trace = session.runUntil(1);
assert.equal(trace.length, 5);
assert.equal(session.time, 1);
assert.equal(session.steps, 5);
assert.equal(session.nextTime, 1.25);
assert.equal(session.read('n'), 5);
console.log(trace.length, session.nextTime, session.read('n'));
```
**Out[1]=**
```text
5 1.25 5
```

### Scope

Drive a `'triggered'` input clock with per-trigger input payloads and verify accumulated outputs.

**In[2]:=**
```ts
const nod = (nodeName, attrs = {}, childNodes = []) => ({ nodeName, nodeType: 1, childNodes, getAttribute: (k) => attrs[k] ?? null });
const desc = parseFmi3ScheduledExecutionDescription(nod('fmiModelDescription', { fmiVersion: '3.0', modelName: 'Trig', instantiationToken: 't' }, [
  nod('ScheduledExecution', { modelIdentifier: 'Trig' }),
  nod('ModelVariables', {}, [
    nod('Clock', { name: 'go', valueReference: '1001', causality: 'input', priority: '0', intervalVariability: 'triggered' }),
    nod('Int32', { name: 'u', valueReference: '2001', causality: 'input' }),
    nod('Int32', { name: 'y', valueReference: '2002', causality: 'output' }),
  ]),
]));
let u = 0, y = 0;
const ok = () => 'ok';
const unit = { enterInitializationMode: ok, exitInitializationMode: ok, terminate: ok, reset: ok, getFloat64: () => new Float64Array(0), setFloat64: ok, getInt32: (r) => Int32Array.of(r[0] === 2001 ? u : y), setInt32: (_r, v) => { u = v[0]; return 'ok'; }, activateModelPartition: () => { y += u; return 'ok'; } };
const session = startFmi3ScheduledExecution(desc, unit, { observe: ['y'] });
const trace = session.runUntil(2.5, [{ clock: 'go', time: 1, inputs: { u: 5 } }, { clock: 'go', time: 2.5, inputs: { u: 4 } }]);
assert.deepEqual(trace.map((e) => [e.time, e.values.y]), [[1, 5], [2.5, 9]]);
assert.equal(session.nextTime, Infinity);
console.log(JSON.stringify(trace.map((e) => [e.time, e.values.y])));
```
**Out[2]=**
```text
[[1,5],[2.5,9]]
```

### Properties and Relations

Retune a `'tunable'` clock via `settings.intervals` and `setInterval`, and rewind state + timer slots with `snapshot()`/`restore()`.

**In[3]:=**
```ts
const nod = (nodeName, attrs = {}, childNodes = []) => ({ nodeName, nodeType: 1, childNodes, getAttribute: (k) => attrs[k] ?? null });
const desc = parseFmi3ScheduledExecutionDescription(nod('fmiModelDescription', { fmiVersion: '3.0', modelName: 'Tune', instantiationToken: 't' }, [
  nod('ScheduledExecution', { modelIdentifier: 'Tune', canGetAndSetFMUState: 'true', canSerializeFMUState: 'true' }),
  nod('ModelVariables', {}, [nod('Clock', { name: 'c', valueReference: '1001', causality: 'input', priority: '0', intervalVariability: 'tunable', intervalDecimal: '0.25' })]),
]));
const ok = () => 'ok';
const unit = { enterInitializationMode: ok, exitInitializationMode: ok, terminate: ok, reset: ok, getFloat64: () => new Float64Array(0), setFloat64: ok, setIntervalDecimal: ok, getFmuState: () => new Uint8Array(1), setFmuState: ok, activateModelPartition: ok };
const session = startFmi3ScheduledExecution(desc, unit, { intervals: { c: 0.5 } });
const t1 = session.runUntil(1).map((e) => e.time);
const cp = session.snapshot();
session.setInterval('c', 0.25);
const t2 = session.runUntil(1.5).map((e) => e.time);
session.restore(cp);
assert.deepEqual(t1, [0, 0.5, 1]);
assert.deepEqual(t2, [1.25, 1.5]);
assert.equal(session.nextTime, 1.5);
console.log(JSON.stringify(t1), JSON.stringify(t2), session.nextTime);
```
**Out[3]=**
```text
[0,0.5,1] [1.25,1.5] 1.5
```

### Possible Issues

Observing a clock directly, invalid `maxActivations`, or exceeding `maxActivations` throws (rolling back when `canRestore` is true).

**In[4]:=**
```ts
const nod = (nodeName, attrs = {}, childNodes = []) => ({ nodeName, nodeType: 1, childNodes, getAttribute: (k) => attrs[k] ?? null });
const desc = parseFmi3ScheduledExecutionDescription(nod('fmiModelDescription', { fmiVersion: '3.0', modelName: 'Lim', instantiationToken: 't' }, [
  nod('ScheduledExecution', { modelIdentifier: 'Lim', canGetAndSetFMUState: 'true', canSerializeFMUState: 'true' }),
  nod('ModelVariables', {}, [nod('Clock', { name: 'c', valueReference: '1001', causality: 'input', priority: '0', intervalVariability: 'constant', intervalDecimal: '0.25' })]),
]));
const ok = () => 'ok';
const unit = { enterInitializationMode: ok, exitInitializationMode: ok, terminate: ok, reset: ok, getFloat64: () => new Float64Array(0), setFloat64: ok, getFmuState: () => new Uint8Array(1), setFmuState: ok, activateModelPartition: ok };
const errs = [];
try { startFmi3ScheduledExecution(desc, unit, { maxActivations: 0 }); } catch (e) { errs.push(e.name + ': ' + e.message); }
try { startFmi3ScheduledExecution(desc, unit, { observe: ['c'] }); } catch (e) { errs.push(e.name + ': ' + e.message); }
const s = startFmi3ScheduledExecution(desc, unit, { maxActivations: 2 });
try { s.runUntil(1); } catch (e) { errs.push(e.name + ': ' + e.message); }
assert.deepEqual(errs, [
  'RangeError: invalid clock activation limit',
  'TypeError: observe ticking clocks through activation outputs',
  'RangeError: clock activation limit exceeded',
]);
assert.equal(s.time, 0);
assert.equal(s.ended, false);
console.log(errs.length, s.time, s.ended);
```
**Out[4]=**
```text
3 0 false
```

## See Also

See [`parseFmi3ScheduledExecutionDescription`](parseFmi3ScheduledExecutionDescription.md) for parsing the clock schedule, and [`startFmi3`](startFmi3.md) and [`startFmi3ModelExchange`](startFmi3ModelExchange.md) for the CoSimulation and Model Exchange session drivers.

[`parseFmi3ScheduledExecutionDescription`](parseFmi3ScheduledExecutionDescription.md) · [`startFmi3`](startFmi3.md) · [`startFmi3ModelExchange`](startFmi3ModelExchange.md)

## Reference

- [Public API index](../../../API.md)
- [FMI category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/fmi/schedule.ts#L202`](https://github.com/danielsimonjr/PhysJS/blob/692fe3a3fb4c068cbb22aa6f403f54d03be84a4b/functions/src/fmi/schedule.ts#L202)

<!-- END GENERATED -->
