[PhysJS Reference](../../index.md) / [FMI](index.md) / fmi3IntermediateReferences

# fmi3IntermediateReferences

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/fmi/intermediate.ts:66`](https://github.com/danielsimonjr/PhysJS/blob/692fe3a3fb4c068cbb22aa6f403f54d03be84a4b/functions/src/fmi/intermediate.ts#L66)

**Usage**

```ts
fmi3IntermediateReferences(model, names)
```

`fmi3IntermediateReferences(model, names)` validates and returns the `Uint32Array` of FMI 3 value references for the named intermediate-update variables, in the caller's order, ready for `fmi3InstantiateCoSimulation`.

## Import

```ts
import { fmi3IntermediateReferences } from '@danielsimonjr/physjs';
```

## Details

- `model.providesIntermediateUpdate` must be `true`; otherwise `TypeError('FMU does not provide intermediate updates')` is thrown.
- Every entry in `names` must resolve in `model.variables` to a variable with `intermediateUpdate: true`, `variability: 'continuous'`, type `'Float32'` or `'Float64'`, and causality `'input'` or `'output'`; otherwise `TypeError('expected an intermediate FMI input or output')` is thrown.
- Array variables that satisfy those rules qualify and contribute one value reference regardless of their element count. An empty `names` list returns an empty `Uint32Array`.
- Duplicate names (or distinct names sharing a value reference) throw `TypeError('duplicate intermediate FMI reference')`. `startFmi3` applies the same validator to `binding.references` when starting an intermediate-update session.

### TypeScript signatures

```ts
function fmi3IntermediateReferences(model: Fmi3Description, names: readonly string[]): Uint32Array<ArrayBuffer>
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { fmi3IntermediateReferences, parseFmi3Description } from '@danielsimonjr/physjs';
```

### Basic Examples

Collect intermediate value references in the caller's requested order.

**In[1]:=**
```ts
const node = (nodeName, attrs, childNodes = []) => ({ nodeType: 1, nodeName, getAttribute: (k) => attrs[k] ?? null, childNodes });
const model = parseFmi3Description(
  node('fmiModelDescription', { modelName: 'control', instantiationToken: 'mid', fmiVersion: '3.0' }, [
    node('CoSimulation', { modelIdentifier: 'control', providesIntermediateUpdate: 'true' }),
    node('ModelVariables', {}, [
      node('Float64', { name: 'h', valueReference: '1', causality: 'output', intermediateUpdate: 'true' }),
      node('Float64', { name: 'u', valueReference: '4', causality: 'input', intermediateUpdate: 'true' }),
      node('Float32', { name: 'a', valueReference: '6', causality: 'input', intermediateUpdate: 'true' }),
    ]),
  ])
);
const refs = fmi3IntermediateReferences(model, ['a', 'h', 'u']);
assert.equal(refs instanceof Uint32Array, true);
assert.deepEqual(Array.from(refs), [6, 1, 4]);
console.log(refs.constructor.name, JSON.stringify(Array.from(refs)));
```
**Out[1]=**
```text
Uint32Array [6,1,4]
```

### Scope

Array variables contribute a single reference regardless of width, and an empty name list returns an empty `Uint32Array`.

**In[2]:=**
```ts
const node = (nodeName, attrs, childNodes = []) => ({ nodeType: 1, nodeName, getAttribute: (k) => attrs[k] ?? null, childNodes });
const model = parseFmi3Description(
  node('fmiModelDescription', { modelName: 'control', instantiationToken: 'mid', fmiVersion: '3.0' }, [
    node('CoSimulation', { modelIdentifier: 'control', providesIntermediateUpdate: 'true' }),
    node('ModelVariables', {}, [
      node('Float32', { name: 'vec', valueReference: '7', causality: 'output', intermediateUpdate: 'true' }, [node('Dimension', { start: '3' })]),
    ]),
  ])
);
const one = fmi3IntermediateReferences(model, ['vec']);
const empty = fmi3IntermediateReferences(model, []);
assert.deepEqual(Array.from(one), [7]);
assert.equal(empty.length, 0);
console.log(JSON.stringify(Array.from(one)), empty.length);
```
**Out[2]=**
```text
[7] 0
```

### Properties and Relations

Each entry matches `model.variables.find((v) => v.name === name).reference` in a fresh 4-byte-per-element `Uint32Array`.

**In[3]:=**
```ts
const node = (nodeName, attrs, childNodes = []) => ({ nodeType: 1, nodeName, getAttribute: (k) => attrs[k] ?? null, childNodes });
const model = parseFmi3Description(
  node('fmiModelDescription', { modelName: 'control', instantiationToken: 'mid', fmiVersion: '3.0' }, [
    node('CoSimulation', { modelIdentifier: 'control', providesIntermediateUpdate: 'true' }),
    node('ModelVariables', {}, [
      node('Float64', { name: 'h', valueReference: '1', causality: 'output', intermediateUpdate: 'true' }),
      node('Float64', { name: 'u', valueReference: '4', causality: 'input', intermediateUpdate: 'true' }),
    ]),
  ])
);
const names = ['u', 'h'];
const refs = fmi3IntermediateReferences(model, names);
const expected = names.map((n) => model.variables.find((v) => v.name === n).reference);
assert.deepEqual(Array.from(refs), expected);
assert.equal(refs.byteLength, 8);
console.log(JSON.stringify(Array.from(refs)), refs.byteLength);
```
**Out[3]=**
```text
[4,1] 8
```

### Possible Issues

Non-intermediate variables, duplicates, or a model with `providesIntermediateUpdate: false` throw `TypeError`.

**In[4]:=**
```ts
const node = (nodeName, attrs, childNodes = []) => ({ nodeType: 1, nodeName, getAttribute: (k) => attrs[k] ?? null, childNodes });
const withInt = parseFmi3Description(
  node('fmiModelDescription', { modelName: 'c', instantiationToken: 't', fmiVersion: '3.0' }, [
    node('CoSimulation', { modelIdentifier: 'c', providesIntermediateUpdate: 'true' }),
    node('ModelVariables', {}, [
      node('Float64', { name: 'u', valueReference: '1', causality: 'input', intermediateUpdate: 'true' }),
      node('Float64', { name: 'plain', valueReference: '2', causality: 'input' }),
    ]),
  ])
);
const noInt = parseFmi3Description(
  node('fmiModelDescription', { modelName: 'c', instantiationToken: 't', fmiVersion: '3.0' }, [
    node('CoSimulation', { modelIdentifier: 'c', providesIntermediateUpdate: 'false' }),
    node('ModelVariables', {}, [
      node('Float64', { name: 'u', valueReference: '1', causality: 'input', intermediateUpdate: 'true' }),
    ]),
  ])
);
const errs = [];
for (const fn of [
  () => fmi3IntermediateReferences(withInt, ['plain']),
  () => fmi3IntermediateReferences(withInt, ['u', 'u']),
  () => fmi3IntermediateReferences(noInt, ['u']),
]) {
  try { fn(); } catch (e) { errs.push(e.name + ': ' + e.message); }
}
assert.deepEqual(errs, [
  'TypeError: expected an intermediate FMI input or output',
  'TypeError: duplicate intermediate FMI reference',
  'TypeError: FMU does not provide intermediate updates',
]);
console.log(errs.length, errs[2]);
```
**Out[4]=**
```text
3 TypeError: FMU does not provide intermediate updates
```

## See Also

See [`parseFmi3Description`](parseFmi3Description.md) for parsing the model description and [`startFmi3`](startFmi3.md) for running an FMI 3 co-simulation session with intermediate updates.

[`parseFmi3Description`](parseFmi3Description.md) · [`startFmi3`](startFmi3.md)

## Reference

- [Public API index](../../../API.md)
- [FMI category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/fmi/intermediate.ts#L66`](https://github.com/danielsimonjr/PhysJS/blob/692fe3a3fb4c068cbb22aa6f403f54d03be84a4b/functions/src/fmi/intermediate.ts#L66)

<!-- END GENERATED -->
