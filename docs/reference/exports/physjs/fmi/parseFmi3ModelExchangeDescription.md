[PhysJS Reference](../../index.md) / [FMI](index.md) / parseFmi3ModelExchangeDescription

# parseFmi3ModelExchangeDescription

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/fmi/description.ts:308`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/fmi/description.ts#L308)

**Usage**

```ts
parseFmi3ModelExchangeDescription(root)
```

`parseFmi3ModelExchangeDescription(root)` parses the FMI 3.0 `ModelExchange` declaration and `<ModelStructure>` of an `fmiModelDescription` XML tree into a frozen `Fmi3ExchangeDescription` with resolved continuous states and event indicators.

## Import

```ts
import { parseFmi3ModelExchangeDescription } from '@danielsimonjr/physjs';
```

## Details

- Reuses the FMI 3.0 variable parser against `<ModelExchange>`, requiring `fmiVersion === '3.0'`, one `<ModelExchange>` element, one `<ModelVariables>` element, and one `<ModelStructure>` element.
- Each `<ContinuousStateDerivative valueReference="...">` in `<ModelStructure>` selects a continuous `Float64` variable whose `derivative` attribute names the state variable's `valueReference` (also continuous `Float64`). State and derivative must have identical fixed dimensions and `dimensionReferences` (`TypeError('different FMI state and derivative dimensions')`), and duplicate states throw `TypeError('duplicate FMI 3 state')`.
- Each `<EventIndicator valueReference="...">` selects a continuous `Float64` variable; duplicates throw `TypeError('duplicate FMI 3 event indicator')`. `continuousStates` and `indicatorVariables` preserve `<ModelStructure>` order, and `continuousStateCount` and `eventIndicators` sum the flattened scalar widths (`valueCount`) of those variables (including array variables resolved via `UInt64` structural parameters).
- `mode` is `'ModelExchange'`, `variableStep` is always `true`, and `needsCompletedStep` reflects the `<ModelExchange>` `needsCompletedIntegratorStep` attribute. CoSimulation-only fields (`hasEventMode`, `maxOutputDerivativeOrder`, etc.) are omitted.

### TypeScript signatures

```ts
function parseFmi3ModelExchangeDescription(root: FmiXmlNode): Fmi3ExchangeDescription
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { parseFmi3Description, parseFmi3ModelExchangeDescription } from '@danielsimonjr/physjs';
```

### Basic Examples

Parse a one-state FMI 3.0 ModelExchange tree and inspect `continuousStates`, `indicatorVariables`, and scalar counts.

**In[1]:=**
```ts
const xml = (name, attrs = {}, kids = []) => ({ nodeName: name, nodeType: 1, childNodes: kids, getAttribute: (k) => attrs[k] ?? null });
const root = xml('fmiModelDescription', { fmiVersion: '3.0', modelName: 'Decay', instantiationToken: 'tok-1' }, [
  xml('ModelExchange', { modelIdentifier: 'Decay' }),
  xml('ModelVariables', {}, [
    xml('Float64', { name: 'der(x)', valueReference: '3', derivative: '15' }),
    xml('Float64', { name: 'x', valueReference: '15', causality: 'output' }),
  ]),
  xml('ModelStructure', {}, [
    xml('ContinuousStateDerivative', { valueReference: '3' }),
    xml('EventIndicator', { valueReference: '15' }),
  ]),
]);
const model = parseFmi3ModelExchangeDescription(root);
assert.equal(model.mode, 'ModelExchange');
assert.equal(model.continuousStateCount, 1);
assert.equal(model.eventIndicators, 1);
assert.deepEqual(model.continuousStates, ['x']);
assert.deepEqual(model.indicatorVariables, ['x']);
console.log(model.mode, model.continuousStateCount, model.eventIndicators, JSON.stringify(model.continuousStates));
```
**Out[1]=**
```text
ModelExchange 1 1 ["x"]
```

### Scope

Array states and event indicators sized by a `UInt64` structural parameter contribute their full resolved width to `continuousStateCount` and `eventIndicators`.

**In[2]:=**
```ts
const xml = (name, attrs = {}, kids = []) => ({ nodeName: name, nodeType: 1, childNodes: kids, getAttribute: (k) => attrs[k] ?? null });
const root = xml('fmiModelDescription', { fmiVersion: '3.0', modelName: 'Spring', instantiationToken: 'tok-2' }, [
  xml('ModelExchange', { modelIdentifier: 'Spring' }),
  xml('ModelVariables', {}, [
    xml('UInt64', { name: 'n', causality: 'structuralParameter', variability: 'tunable', start: '2', valueReference: '1' }),
    xml('Float64', { name: 'der(x)', valueReference: '2', derivative: '3' }, [xml('Dimension', { valueReference: '1' })]),
    xml('Float64', { name: 'x', valueReference: '3', causality: 'output' }, [xml('Dimension', { valueReference: '1' })]),
    xml('Float64', { name: 'e', valueReference: '4' }, [xml('Dimension', { valueReference: '1' })]),
  ]),
  xml('ModelStructure', {}, [
    xml('ContinuousStateDerivative', { valueReference: '2' }),
    xml('EventIndicator', { valueReference: '4' }),
  ]),
]);
const model = parseFmi3ModelExchangeDescription(root);
assert.equal(model.continuousStateCount, 2);
assert.equal(model.eventIndicators, 2);
assert.deepEqual(model.variables.find((v) => v.name === 'x').dimensions, [2]);
console.log(model.continuousStateCount, model.eventIndicators);
```
**Out[2]=**
```text
2 2
```

### Properties and Relations

States follow `<ModelStructure>` order, and CoSimulation-only fields remain absent on the exchange description.

**In[3]:=**
```ts
const xml = (name, attrs = {}, kids = []) => ({ nodeName: name, nodeType: 1, childNodes: kids, getAttribute: (k) => attrs[k] ?? null });
const root = xml('fmiModelDescription', { fmiVersion: '3.0', modelName: 'Two', instantiationToken: 'tok-3' }, [
  xml('CoSimulation', { modelIdentifier: 'Two' }),
  xml('ModelExchange', { modelIdentifier: 'Two', needsCompletedIntegratorStep: 'true' }),
  xml('ModelVariables', {}, [
    xml('Float64', { name: 'der(z)', valueReference: '1', derivative: '2' }),
    xml('Float64', { name: 'z', valueReference: '2', causality: 'output' }),
    xml('Float64', { name: 'der(y)', valueReference: '3', derivative: '4' }),
    xml('Float64', { name: 'y', valueReference: '4', causality: 'output' }),
  ]),
  xml('ModelStructure', {}, [
    xml('ContinuousStateDerivative', { valueReference: '3' }),
    xml('ContinuousStateDerivative', { valueReference: '1' }),
  ]),
]);
const cs = parseFmi3Description(root);
const me = parseFmi3ModelExchangeDescription(root);
assert.deepEqual(me.continuousStates, ['y', 'z']);
assert.equal(me.needsCompletedStep, true);
assert.equal('hasEventMode' in me, false);
assert.equal('hasEventMode' in cs, true);
console.log(JSON.stringify(me.continuousStates), me.needsCompletedStep, 'hasEventMode' in me);
```
**Out[3]=**
```text
["y","z"] true false
```

### Possible Issues

Mismatched state/derivative dimensions, unknown derivative references, and duplicate states throw `TypeError`.

**In[4]:=**
```ts
const xml = (name, attrs = {}, kids = []) => ({ nodeName: name, nodeType: 1, childNodes: kids, getAttribute: (k) => attrs[k] ?? null });
const mk = (vars, struct) => xml('fmiModelDescription', { fmiVersion: '3.0', modelName: 'M', instantiationToken: 't' }, [
  xml('ModelExchange', { modelIdentifier: 'M' }),
  xml('ModelVariables', {}, vars),
  xml('ModelStructure', {}, struct),
]);
const errs = [];
for (const tree of [
  mk([xml('Float64', { name: 'dx', valueReference: '1', derivative: '99' })], [xml('ContinuousStateDerivative', { valueReference: '1' })]),
  mk([xml('Float64', { name: 'dx', valueReference: '1', derivative: '2' }, [xml('Dimension', { start: '3' })]), xml('Float64', { name: 'x', valueReference: '2' }, [xml('Dimension', { start: '2' })])], [xml('ContinuousStateDerivative', { valueReference: '1' })]),
  mk([xml('Float64', { name: 'dx', valueReference: '1', derivative: '2' }), xml('Float64', { name: 'x', valueReference: '2' })], [xml('ContinuousStateDerivative', { valueReference: '1' }), xml('ContinuousStateDerivative', { valueReference: '1' })]),
]) {
  try { parseFmi3ModelExchangeDescription(tree); } catch (e) { errs.push(e.name + ': ' + e.message); }
}
assert.deepEqual(errs, [
  'TypeError: invalid FMI 3 derivative',
  'TypeError: different FMI state and derivative dimensions',
  'TypeError: duplicate FMI 3 state',
]);
console.log(errs.length, errs[1]);
```
**Out[4]=**
```text
3 TypeError: different FMI state and derivative dimensions
```

## See Also

See [`startFmi3ModelExchange`](startFmi3ModelExchange.md) to integrate the parsed model, [`exportFmi3ModelExchange`](exportFmi3ModelExchange.md) to export a PhysJS scenario as Model Exchange, and [`parseFmi3Description`](parseFmi3Description.md) for CoSimulation.

[`startFmi3ModelExchange`](startFmi3ModelExchange.md) · [`exportFmi3ModelExchange`](exportFmi3ModelExchange.md) · [`parseFmi3Description`](parseFmi3Description.md) · [`parseFmi2Description`](parseFmi2Description.md)

## Reference

- [Public API index](../../../API.md)
- [FMI category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/fmi/description.ts#L308`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/fmi/description.ts#L308)

<!-- END GENERATED -->
