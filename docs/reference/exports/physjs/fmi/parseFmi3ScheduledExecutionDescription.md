[PhysJS Reference](../../index.md) / [FMI](index.md) / parseFmi3ScheduledExecutionDescription

# parseFmi3ScheduledExecutionDescription

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/fmi/schedule.ts:49`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/fmi/schedule.ts#L49)

**Usage**

```ts
parseFmi3ScheduledExecutionDescription(root)
```

`parseFmi3ScheduledExecutionDescription(root)` parses the FMI 3.0 `ScheduledExecution` declaration of an `fmiModelDescription` XML tree, producing a frozen `Fmi3ScheduleDescription` with normalized `Clock` records.

## Import

```ts
import { parseFmi3ScheduledExecutionDescription } from '@danielsimonjr/physjs';
```

## Details

- Reuses the shared FMI 3.0 parser against `<ScheduledExecution>`, requiring `fmiVersion === '3.0'`, one `<ScheduledExecution>` element with a valid `modelIdentifier`, and at least one scheduled input clock (`TypeError('expected a scheduled FMI input clock')`).
- Reads `<ClockType>` definitions under `<TypeDefinitions>` (rejecting duplicates with `TypeError('duplicate clock type <name>')`); each `<Clock>` variable may inherit defaults via `declaredType` (`TypeError('unknown clock type <declaredType>')`) and override any timing attribute.
- Validates `intervalVariability` in `['constant', 'fixed', 'tunable', 'changing', 'countdown', 'triggered']` and causality (`'input'`, or `'output'` only when `intervalVariability === 'triggered'`). `priority` (uint32) is required on input clocks and forbidden on output clocks (`TypeError('expected priority on scheduled inputs only')`).
- Periodic kinds (`'constant'`, `'fixed'`, `'tunable'`) declare timing via `intervalDecimal`/`shiftDecimal` (seconds) or a counter grid (`intervalCounter`, optional `shiftCounter`, positive `resolution`, and `supportsFraction` `'true'`/`'1'`), setting `period` and `shift` in seconds plus an exact bigint `grid`. `'constant'` clocks require a positive period. Non-periodic kinds (`'changing'`, `'countdown'`, `'triggered'`) reject interval and shift attributes.

### TypeScript signatures

```ts
function parseFmi3ScheduledExecutionDescription(root: FmiXmlNode): Fmi3ScheduleDescription
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { parseFmi3ScheduledExecutionDescription, startFmi3ScheduledExecution } from '@danielsimonjr/physjs';
```

### Basic Examples

Parse a scheduled-execution description with a constant input clock and a triggered output clock.

**In[1]:=**
```ts
const xml = (name, attrs = {}, kids = []) => ({ nodeName: name, nodeType: 1, childNodes: kids, getAttribute: (k) => attrs[k] ?? null });
const root = xml('fmiModelDescription', { fmiVersion: '3.0', modelName: 'Timing', instantiationToken: 'tok-1' }, [
  xml('ScheduledExecution', { modelIdentifier: 'Timing', canGetAndSetFMUState: 'true', canSerializeFMUState: 'true' }),
  xml('ModelVariables', {}, [
    xml('Clock', { name: 'frame', causality: 'input', priority: '0', intervalVariability: 'constant', intervalDecimal: '1', valueReference: '1001' }),
    xml('Clock', { name: 'pulse', causality: 'output', intervalVariability: 'triggered', valueReference: '1002' }),
    xml('Int32', { name: 'count', causality: 'output', valueReference: '2001' }),
  ]),
]);
const model = parseFmi3ScheduledExecutionDescription(root);
assert.equal(model.mode, 'ScheduledExecution');
assert.equal(model.clocks.length, 2);
assert.equal(model.clocks[0].period, 1);
assert.equal(model.clocks[1].kind, 'triggered');
assert.equal(Object.isFrozen(model.clocks[0]), true);
console.log(model.mode, model.clocks.length, model.clocks[0].period);
```
**Out[1]=**
```text
ScheduledExecution 2 1
```

### Scope

Inherit a rational counter grid from a `<ClockType>` definition and override `intervalCounter` on a specific clock.

**In[2]:=**
```ts
const xml = (name, attrs = {}, kids = []) => ({ nodeName: name, nodeType: 1, childNodes: kids, getAttribute: (k) => attrs[k] ?? null });
const type = xml('ClockType', { name: 'tick', intervalVariability: 'fixed', resolution: '10', intervalCounter: '2', shiftCounter: '1', supportsFraction: 'true' });
const root = xml('fmiModelDescription', { fmiVersion: '3.0', modelName: 'Grid', instantiationToken: 'tok-2' }, [
  xml('ScheduledExecution', { modelIdentifier: 'Grid' }),
  xml('TypeDefinitions', {}, [type]),
  xml('ModelVariables', {}, [
    xml('Clock', { name: 'c1', causality: 'input', priority: '0', valueReference: '1001', declaredType: 'tick' }),
    xml('Clock', { name: 'c2', causality: 'input', priority: '1', valueReference: '1002', declaredType: 'tick', intervalCounter: '5' }),
  ]),
]);
const model = parseFmi3ScheduledExecutionDescription(root);
assert.equal(model.clocks[0].period, 0.2);
assert.equal(model.clocks[0].shift, 0.1);
assert.equal(model.clocks[0].grid.resolution, 10n);
assert.equal(model.clocks[1].period, 0.5);
console.log(model.clocks[0].period, model.clocks[0].shift, model.clocks[1].period);
```
**Out[2]=**
```text
0.2 0.1 0.5
```

### Properties and Relations

Feed the parsed description into `startFmi3ScheduledExecution` to run activations on the declared 0.25 s period.

**In[3]:=**
```ts
const xml = (name, attrs = {}, kids = []) => ({ nodeName: name, nodeType: 1, childNodes: kids, getAttribute: (k) => attrs[k] ?? null });
const root = xml('fmiModelDescription', { fmiVersion: '3.0', modelName: 'Ticker', instantiationToken: 'tok-6' }, [
  xml('ScheduledExecution', { modelIdentifier: 'Ticker' }),
  xml('ModelVariables', {}, [
    xml('Clock', { name: 'c', causality: 'input', priority: '0', intervalVariability: 'constant', intervalDecimal: '0.25', valueReference: '1001' }),
  ]),
]);
const desc = parseFmi3ScheduledExecutionDescription(root);
const session = startFmi3ScheduledExecution(desc, {
  enterInitializationMode: () => 'ok',
  exitInitializationMode: () => 'ok',
  terminate: () => 'ok',
  reset: () => 'ok',
  getFloat64: () => new Float64Array(),
  setFloat64: () => 'ok',
  activateModelPartition: () => 'ok',
});
const trace = session.runUntil(0.75);
assert.deepEqual(trace.map((e) => e.time), [0, 0.25, 0.5, 0.75]);
assert.equal(session.nextTime, 1);
console.log(trace.length, session.nextTime);
```
**Out[3]=**
```text
4 1
```

### Possible Issues

Missing input priority, zero periodic intervals, incomplete counter grids, and schedules with no input clock throw immediately.

**In[4]:=**
```ts
const xml = (name, attrs = {}, kids = []) => ({ nodeName: name, nodeType: 1, childNodes: kids, getAttribute: (k) => attrs[k] ?? null });
const mk = (clocks) => xml('fmiModelDescription', { fmiVersion: '3.0', modelName: 'M', instantiationToken: 't' }, [
  xml('ScheduledExecution', { modelIdentifier: 'M' }),
  xml('ModelVariables', {}, clocks),
]);
const errs = [];
for (const clocks of [
  [xml('Clock', { name: 'b', causality: 'input', valueReference: '1', intervalVariability: 'triggered' })],
  [xml('Clock', { name: 'c', causality: 'input', priority: '0', valueReference: '1', intervalVariability: 'constant', intervalDecimal: '0' })],
  [xml('Clock', { name: 'o', causality: 'output', valueReference: '1', intervalVariability: 'triggered' })],
]) {
  try { parseFmi3ScheduledExecutionDescription(mk(clocks)); } catch (e) { errs.push(e.name + ': ' + e.message); }
}
assert.deepEqual(errs, [
  'TypeError: expected priority on scheduled inputs only',
  'RangeError: invalid periodic interval',
  'TypeError: expected a scheduled FMI input clock',
]);
console.log(errs.length, errs[1]);
```
**Out[4]=**
```text
3 RangeError: invalid periodic interval
```

## See Also

See [`startFmi3ScheduledExecution`](startFmi3ScheduledExecution.md) to execute the parsed clock schedule, and [`parseFmi3Description`](parseFmi3Description.md) and [`parseFmi3ModelExchangeDescription`](parseFmi3ModelExchangeDescription.md) for the other FMI 3.0 interfaces.

[`startFmi3ScheduledExecution`](startFmi3ScheduledExecution.md) · [`parseFmi3Description`](parseFmi3Description.md) · [`parseFmi3ModelExchangeDescription`](parseFmi3ModelExchangeDescription.md)

## Reference

- [Public API index](../../../API.md)
- [FMI category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/fmi/schedule.ts#L49`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/fmi/schedule.ts#L49)

<!-- END GENERATED -->
