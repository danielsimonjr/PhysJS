[PhysJS Reference](../../index.md) / [FMI](index.md) / parseFmi3Description

# parseFmi3Description

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/fmi/description.ts:186`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/fmi/description.ts#L186)

**Usage**

```ts
parseFmi3Description(root)
```

`parseFmi3Description(root)` parses the FMI 3.0 `CoSimulation` declaration of an `fmiModelDescription` XML element tree into a frozen `Fmi3Description`, without loading FMU binaries or reading files.

## Import

```ts
import { parseFmi3Description } from '@danielsimonjr/physjs';
```

## Details

- `root` must be an `FmiXmlNode` with `nodeName === 'fmiModelDescription'` and `fmiVersion === '3.0'` (`TypeError('expected an FMI 3.0 model description element')`), containing exactly one `<CoSimulation>` element with a valid `modelIdentifier` matching `/^[a-zA-Z_]\w*$/`.
- Accepts all 15 FMI 3.0 variable element types (`Float32`, `Float64`, `Int8`, `UInt8`, `Int16`, `UInt16`, `Int32`, `UInt32`, `Int64`, `UInt64`, `Enumeration`, `Boolean`, `String`, `Binary`, `Clock`). Value references must be decimal integers in `[0, 2^32 - 1]`; duplicate names or value references throw `TypeError('duplicate FMI variable or value reference')`.
- `causality` defaults to `'local'`; `variability` defaults to `'continuous'` for `Float32`/`Float64` and `'discrete'` otherwise; `unit` and `initial` default to `null`. `intermediateUpdate` requires a continuous `Float32` or `Float64` variable (`TypeError('intermediate updates require continuous FMI variables')`).
- Array variables carry `<Dimension>` children specifying either fixed `start` or `valueReference` (never both; `Clock` variables reject dimensions). Dynamic dimensions resolve to `Number(parameter.extent.start)` of the referenced scalar `UInt64` `structuralParameter` (whose `extent` records `{ start, min, max }` with defaults `min = 0n`, `max = 2^64 - 1n`).
- Co-simulation capability flags default to `false` (or `0` for `maxOutputDerivativeOrder`). `canReturnEarlyAfterIntermediateUpdate` requires `providesIntermediateUpdate`; `canSerializeFMUState` requires `canGetAndSetFMUState`; `fixedInternalStepSize`, when present, must be finite and positive. The returned description, `variables` list, variable records, and `dimensions` arrays are all frozen.

### TypeScript signatures

```ts
function parseFmi3Description(root: FmiXmlNode): Fmi3Description
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { parseFmi3Description, parseFmi3ModelExchangeDescription } from '@danielsimonjr/physjs';
```

### Basic Examples

Parse a co-simulation model description with scalar variables, intermediate-update flag, and a `UInt64` structural parameter.

**In[1]:=**
```ts
const node = (name, attrs = {}, childNodes = []) => ({ nodeType: 1, nodeName: name, getAttribute: (k) => attrs[k] ?? null, childNodes });
const root = node('fmiModelDescription', { modelName: 'Mass', instantiationToken: 'tok', fmiVersion: '3.0' }, [
  node('CoSimulation', { modelIdentifier: 'Mass', canHandleVariableCommunicationStepSize: 'true', providesDirectionalDerivatives: 'true', maxOutputDerivativeOrder: '2' }),
  node('ModelVariables', {}, [
    node('Float64', { name: 'x', valueReference: '1', causality: 'output', unit: 'm' }),
    node('Float64', { name: 'u', valueReference: '2', causality: 'input', intermediateUpdate: 'true' }),
    node('UInt64', { name: 'n', valueReference: '3', causality: 'structuralParameter', variability: 'fixed', start: '4', min: '1', max: '8' }),
  ]),
]);
const d = parseFmi3Description(root);
assert.equal(d.modelName, 'Mass');
assert.equal(d.variableStep, true);
assert.equal(d.maxOutputDerivativeOrder, 2);
assert.equal(d.variables[1].intermediateUpdate, true);
assert.equal(d.variables[2].extent.start, 4n);
console.log(d.modelIdentifier, d.maxOutputDerivativeOrder, String(d.variables[2].extent.start));
```
**Out[1]=**
```text
Mass 2 4
```

### Scope

Resolve array dimensions from both fixed `start` attributes and `UInt64` structural-parameter references.

**In[2]:=**
```ts
const node = (name, attrs = {}, childNodes = []) => ({ nodeType: 1, nodeName: name, getAttribute: (k) => attrs[k] ?? null, childNodes });
const root = node('fmiModelDescription', { modelName: 'Arr', instantiationToken: 't', fmiVersion: '3.0' }, [
  node('CoSimulation', { modelIdentifier: 'Arr' }),
  node('ModelVariables', {}, [
    node('UInt64', { name: 'width', valueReference: '1', causality: 'structuralParameter', variability: 'fixed', start: '3', min: '0', max: '10' }),
    node('Float64', { name: 'mat', valueReference: '2', causality: 'output' }, [node('Dimension', { start: '2' }), node('Dimension', { valueReference: '1' })]),
  ]),
]);
const d = parseFmi3Description(root);
const mat = d.variables[1];
assert.equal(mat.array, true);
assert.deepEqual(mat.dimensions, [2, 3]);
assert.deepEqual(mat.dimensionReferences, [null, 1]);
console.log(JSON.stringify(mat.dimensions), JSON.stringify(mat.dimensionReferences));
```
**Out[2]=**
```text
[2,3] [null,1]
```

### Properties and Relations

A tree declaring both `<CoSimulation>` and `<ModelExchange>` parses independently with `parseFmi3Description` and `parseFmi3ModelExchangeDescription`, and all outputs are frozen.

**In[3]:=**
```ts
const node = (name, attrs = {}, childNodes = []) => ({ nodeType: 1, nodeName: name, getAttribute: (k) => attrs[k] ?? null, childNodes });
const root = node('fmiModelDescription', { modelName: 'Dual', instantiationToken: 't', fmiVersion: '3.0' }, [
  node('CoSimulation', { modelIdentifier: 'Dual' }),
  node('ModelExchange', { modelIdentifier: 'Dual', needsCompletedIntegratorStep: 'true' }),
  node('ModelVariables', {}, [
    node('Float64', { name: 'x', valueReference: '1', causality: 'output' }),
    node('Float64', { name: 'der(x)', valueReference: '2', causality: 'output', derivative: '1' }),
  ]),
  node('ModelStructure', {}, [node('ContinuousStateDerivative', { valueReference: '2' })]),
]);
const cs = parseFmi3Description(root);
const me = parseFmi3ModelExchangeDescription(root);
assert.equal(Object.isFrozen(cs), true);
assert.equal(cs.maxOutputDerivativeOrder, 0);
assert.equal(me.mode, 'ModelExchange');
assert.equal(me.continuousStateCount, 1);
console.log(cs.maxOutputDerivativeOrder, me.mode, me.continuousStateCount);
```
**Out[3]=**
```text
0 ModelExchange 1
```

### Possible Issues

Invalid value references, out-of-range structural parameters, invalid flag dependencies, and non-positive `fixedInternalStepSize` throw before any session starts.

**In[4]:=**
```ts
const node = (name, attrs = {}, childNodes = []) => ({ nodeType: 1, nodeName: name, getAttribute: (k) => attrs[k] ?? null, childNodes });
const mk = (co, vars) => node('fmiModelDescription', { fmiVersion: '3.0', modelName: 'M', instantiationToken: 't' }, [node('CoSimulation', co), node('ModelVariables', {}, vars)]);
const errs = [];
for (const fn of [
  () => parseFmi3Description(mk({ modelIdentifier: 'M' }, [node('Float64', { name: 'x', valueReference: '-1' })])),
  () => parseFmi3Description(mk({ modelIdentifier: 'M', canSerializeFMUState: 'true' }, [])),
  () => parseFmi3Description(mk({ modelIdentifier: 'M', fixedInternalStepSize: '0' }, [])),
]) {
  try { fn(); } catch (e) { errs.push(e.name + ': ' + e.message); }
}
assert.deepEqual(errs, [
  'RangeError: invalid FMI value reference',
  'TypeError: serialized FMI state requires get and set state',
  'RangeError: invalid FMI internal step',
]);
console.log(errs.length, errs[0]);
```
**Out[4]=**
```text
3 RangeError: invalid FMI value reference
```

## See Also

See [`startFmi3`](startFmi3.md) to run a co-simulation session, [`parseFmi3ModelExchangeDescription`](parseFmi3ModelExchangeDescription.md) and [`parseFmi3ScheduledExecutionDescription`](parseFmi3ScheduledExecutionDescription.md) for the other FMI 3.0 interfaces, and [`parseFmi2Description`](parseFmi2Description.md) for FMI 2.0.

[`startFmi3`](startFmi3.md) · [`parseFmi3ModelExchangeDescription`](parseFmi3ModelExchangeDescription.md) · [`parseFmi3ScheduledExecutionDescription`](parseFmi3ScheduledExecutionDescription.md) · [`parseFmi2Description`](parseFmi2Description.md)

## Reference

- [Public API index](../../../API.md)
- [FMI category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/fmi/description.ts#L186`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/fmi/description.ts#L186)

<!-- END GENERATED -->
