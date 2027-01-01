[PhysJS Reference](../../index.md) / [FMI](index.md) / parseFmi2Description

# parseFmi2Description

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/fmi/fmi2.ts:38`](https://github.com/danielsimonjr/PhysJS/blob/692fe3a3fb4c068cbb22aa6f403f54d03be84a4b/functions/src/fmi/fmi2.ts#L38)

**Usage**

```ts
parseFmi2Description(root, mode?)
```

`parseFmi2Description(root, mode?)` normalizes an FMI 2.0 `fmiModelDescription` XML element tree into a frozen `Fmi2Description` for `startFmi2` and `startFmi2ModelExchange`.

## Import

```ts
import { parseFmi2Description } from '@danielsimonjr/physjs';
```

## Details

- `root` is an `FmiXmlNode` tree supplied by the caller's XML parser; no files are read and no code is loaded. `root.nodeName` must be `'fmiModelDescription'` with `fmiVersion === '2.0'` (`TypeError('expected an FMI 2.0 model description element')`).
- `mode` defaults to `'CoSimulation'` and accepts `'CoSimulation'` or `'ModelExchange'` (`TypeError('invalid FMI 2 interface')` otherwise). The matching `<CoSimulation>` or `<ModelExchange>` element supplies `modelIdentifier` (must match `/^[a-zA-Z_]\w*$/`), state flags, and derivative capabilities.
- Each `<ScalarVariable>` child of `<ModelVariables>` is normalized to a frozen record with `array: false`. The single non-`Annotations` child type element maps `Real` to `'Float64'`, `Integer` and `Enumeration` to `'Int32'`, `Boolean` to `'Boolean'`, and `String` to `'String'`. `causality` defaults to `'local'`, `variability` defaults to `'continuous'` for `Float64` and `'discrete'` otherwise, and `initial` and `unit` default to `null`.
- `guid` populates both `guid` and `instantiationToken`. `eventIndicators` is parsed from the required `numberOfEventIndicators` root attribute. `canSerializeFMUstate` requires `canGetAndSetFMUstate` (`TypeError('serialized FMI state requires get and set state')`). `variableStep` is always `true` in `'ModelExchange'` and read from `canHandleVariableCommunicationStepSize` in `'CoSimulation'`. `maxOutputDerivativeOrder` is included only for `'CoSimulation'`; `needsCompletedStep` is `true` for `'ModelExchange'` unless `completedIntegratorStepNotNeeded` is `'true'`/`'1'`.
- In `'ModelExchange'` mode, `<ModelStructure>` is required; each `<Unknown index="...">` under `<Derivatives>` selects a 1-based `<ScalarVariable>` whose `<Real derivative="...">` 1-based index resolves a continuous `Float64` state variable. State names are frozen into `continuousStates` in `<ModelStructure>` order.

### TypeScript signatures

```ts
function parseFmi2Description(root: FmiXmlNode, mode?: Fmi2Mode): Fmi2Description
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { parseFmi2Description } from '@danielsimonjr/physjs';
```

### Basic Examples

Parse an FMI 2.0 ModelExchange description and inspect the resolved continuous state list and flags.

**In[1]:=**
```ts
const n = (nodeName, attrs = {}, childNodes = []) => ({ nodeName, nodeType: 1, childNodes, getAttribute: (k) => attrs[k] ?? null });
const root = n('fmiModelDescription', { fmiVersion: '2.0', guid: 'abc', modelName: 'Trial', numberOfEventIndicators: '0' }, [
  n('ModelExchange', { modelIdentifier: 'Trial' }),
  n('ModelVariables', {}, [
    n('ScalarVariable', { name: 'x', valueReference: '1' }, [n('Real')]),
    n('ScalarVariable', { name: 'der(x)', valueReference: '2' }, [n('Real', { derivative: '1' })]),
  ]),
  n('ModelStructure', {}, [n('Derivatives', {}, [n('Unknown', { index: '2' })])]),
]);
const model = parseFmi2Description(root, 'ModelExchange');
assert.equal(model.mode, 'ModelExchange');
assert.deepEqual(model.continuousStates, ['x']);
assert.equal(model.eventIndicators, 0);
assert.equal(model.needsCompletedStep, true);
assert.equal(model.variableStep, true);
console.log(model.mode, model.continuousStates.join(','), model.eventIndicators, model.needsCompletedStep);
```
**Out[1]=**
```text
ModelExchange x 0 true
```

### Scope

Parse a CoSimulation description (default mode) and verify type normalization (`Real -> Float64`, `Integer -> Int32`) and capability flags.

**In[2]:=**
```ts
const n = (nodeName, attrs = {}, childNodes = []) => ({ nodeName, nodeType: 1, childNodes, getAttribute: (k) => attrs[k] ?? null });
const root = n('fmiModelDescription', { fmiVersion: '2.0', guid: 'g1', modelName: 'Osc', numberOfEventIndicators: '2' }, [
  n('CoSimulation', { modelIdentifier: 'Osc', canHandleVariableCommunicationStepSize: 'true', canGetAndSetFMUstate: 'true', canSerializeFMUstate: '1', maxOutputDerivativeOrder: '3' }),
  n('ModelVariables', {}, [
    n('ScalarVariable', { name: 'pos', valueReference: '1', causality: 'output' }, [n('Real', { unit: 'm' })]),
    n('ScalarVariable', { name: 'count', valueReference: '2', causality: 'output' }, [n('Integer')]),
  ]),
]);
const model = parseFmi2Description(root);
assert.equal(model.mode, 'CoSimulation');
assert.equal(model.guid, model.instantiationToken);
assert.equal(model.serializedState, true);
assert.equal(model.maxOutputDerivativeOrder, 3);
assert.equal(model.variables[0].type, 'Float64');
assert.equal(model.variables[1].type, 'Int32');
console.log(model.variables[0].type, model.variables[1].type, model.maxOutputDerivativeOrder, model.eventIndicators);
```
**Out[2]=**
```text
Float64 Int32 3 2
```

### Properties and Relations

State ordering in `continuousStates` follows `<ModelStructure><Derivatives>` order rather than `<ModelVariables>` order, and the returned object and records are frozen.

**In[3]:=**
```ts
const n = (nodeName, attrs = {}, childNodes = []) => ({ nodeName, nodeType: 1, childNodes, getAttribute: (k) => attrs[k] ?? null });
const sv = (name, ref, deriv) => n('ScalarVariable', { name, valueReference: String(ref) }, [n('Real', deriv ? { derivative: deriv } : {})]);
const root = n('fmiModelDescription', { fmiVersion: '2.0', guid: 'g', modelName: 'M', numberOfEventIndicators: '0' }, [
  n('ModelExchange', { modelIdentifier: 'M' }),
  n('ModelVariables', {}, [sv('x', 1), sv('der(x)', 2, '1'), sv('y', 3), sv('der(y)', 4, '3')]),
  n('ModelStructure', {}, [n('Derivatives', {}, [n('Unknown', { index: '4' }), n('Unknown', { index: '2' })])]),
]);
const model = parseFmi2Description(root, 'ModelExchange');
assert.deepEqual(model.continuousStates, ['y', 'x']);
assert.equal(Object.isFrozen(model), true);
assert.equal(Object.isFrozen(model.variables[0]), true);
console.log(JSON.stringify(model.continuousStates), Object.isFrozen(model));
```
**Out[3]=**
```text
["y","x"] true
```

### Possible Issues

Wrong `fmiVersion`, unsupported mode, duplicate variable names, or serialized state without get/set state throw `TypeError`.

**In[4]:=**
```ts
const n = (nodeName, attrs = {}, childNodes = []) => ({ nodeName, nodeType: 1, childNodes, getAttribute: (k) => attrs[k] ?? null });
const mk = (attrs, coAttrs, vars) => n('fmiModelDescription', attrs, [n('CoSimulation', coAttrs), n('ModelVariables', {}, vars)]);
const errs = [];
for (const fn of [
  () => parseFmi2Description(mk({ fmiVersion: '3.0', guid: 'g', modelName: 'M', numberOfEventIndicators: '0' }, { modelIdentifier: 'M' }, [])),
  () => parseFmi2Description(mk({ fmiVersion: '2.0', guid: 'g', modelName: 'M', numberOfEventIndicators: '0' }, { modelIdentifier: 'M' }, []), 'ScheduledExecution'),
  () => parseFmi2Description(mk({ fmiVersion: '2.0', guid: 'g', modelName: 'M', numberOfEventIndicators: '0' }, { modelIdentifier: 'M', canSerializeFMUstate: 'true' }, [])),
]) {
  try { fn(); } catch (e) { errs.push(e.name + ': ' + e.message); }
}
assert.deepEqual(errs, [
  'TypeError: expected an FMI 2.0 model description element',
  'TypeError: invalid FMI 2 interface',
  'TypeError: serialized FMI state requires get and set state',
]);
console.log(errs.length, errs[2]);
```
**Out[4]=**
```text
3 TypeError: serialized FMI state requires get and set state
```

## See Also

See [`startFmi2`](startFmi2.md) and [`startFmi2ModelExchange`](startFmi2ModelExchange.md) to run the parsed FMI 2.0 description, and [`parseFmi3Description`](parseFmi3Description.md) and [`parseFmi3ModelExchangeDescription`](parseFmi3ModelExchangeDescription.md) for FMI 3.0.

[`startFmi2`](startFmi2.md) · [`startFmi2ModelExchange`](startFmi2ModelExchange.md) · [`parseFmi3Description`](parseFmi3Description.md) · [`parseFmi3ModelExchangeDescription`](parseFmi3ModelExchangeDescription.md)

## Reference

- [Public API index](../../../API.md)
- [FMI category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/fmi/fmi2.ts#L38`](https://github.com/danielsimonjr/PhysJS/blob/692fe3a3fb4c068cbb22aa6f403f54d03be84a4b/functions/src/fmi/fmi2.ts#L38)

<!-- END GENERATED -->
