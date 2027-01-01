[PhysJS Reference](../../index.md) / [Continuum](index.md) / ancfCableResponse

# ancfCableResponse

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/ancf-cable.ts:987`](https://github.com/danielsimonjr/PhysJS/blob/4d4d39311a0a9e50789e7e63fb135d521469f811/functions/src/continuum/ancf-cable.ts#L987)

**Usage**

```ts
ancfCableResponse(s, u, velocity, contactStep)
```

Evaluate internal forces, energy and independent position and velocity tangents without updating the model. Excludes global mass damping.

## Import

```ts
import { ancfCableResponse } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function ancfCableResponse(s: AncfCable, u?: Float64Array<ArrayBufferLike>, velocity?: Float64Array<ArrayBufferLike>, contactStep?: number): { kinetic: number; tangent: number[][]; dampingMatrix: number[][]; contact: AncfCableContactReport; selfContact: AncfCablePairReport; internal: Float64Array<ArrayBufferLike>; extension: number; bending: number; torsion: number; strainEnergy: number; potential: number; dampingForce: Float64Array<ArrayBufferLike>; materialPower: number; springs: AncfCableSpringResult[]; springEnergy: number; springPower: number; }
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { ancfCableResponse, createAncfCable, createSparseAncfCable, sparseAncfCableResponse } from '@danielsimonjr/physjs';
```

### Basic Examples

Evaluate an unstretched cable and inspect its strain energy and internal force vector.

**In[1]:=**
```ts
const cable = createAncfCable({
  nodes: [
    { position: [0, 0, 0], slope: [1, 0, 0] },
    { position: [2, 0, 0], slope: [1, 0, 0] },
  ],
  elements: [{ nodes: [0, 1], young: 100000, area: 0.01, inertia: 0.0001, density: 500 }],
});

const response = ancfCableResponse(cable);
const internalNorm = Math.hypot(...response.internal);
assert.equal(response.internal.length, 12);
assert.ok(Math.abs(response.strainEnergy) < 1e-12);
assert.ok(internalNorm < 1e-12);
console.log(response.strainEnergy, internalNorm);
```
**Out[1]=**
```text
2.0589583276881078e-29 6.198461723676518e-14
```

### Scope

Pass a trial velocity for uniform translation. The model keeps its stored velocity.

**In[2]:=**
```ts
const cable = createAncfCable({
  nodes: [
    { position: [0, 0, 0], slope: [1, 0, 0] },
    { position: [2, 0, 0], slope: [1, 0, 0] },
  ],
  elements: [{ nodes: [0, 1], young: 100000, area: 0.01, inertia: 0.0001, density: 500 }],
});

const trial = cable.velocity.slice();
trial[1] = trial[7] = 3;
const response = ancfCableResponse(cable, cable.displacement, trial);
assert.ok(Math.abs(response.kinetic - 45) < 1e-10);
assert.ok(cable.velocity.every((entry) => entry === 0));
console.log(response.kinetic.toFixed(3), Math.hypot(...cable.velocity));
```
**Out[2]=**
```text
45.000 0
```

### Properties and Relations

Compare dense and sparse strain energy for the same uniform stretch.

**In[3]:=**
```ts
const options = {
  nodes: [
    { position: [0, 0, 0], slope: [1, 0, 0] },
    { position: [2, 0, 0], slope: [1, 0, 0] },
  ],
  elements: [{ nodes: [0, 1], young: 100000, area: 0.01, inertia: 0.0001, density: 500 }],
};
const cable = createAncfCable(options);
const sparse = createSparseAncfCable(options);

const trial = cable.displacement.slice();
trial[3] = trial[9] = 0.125;
trial[6] = 0.25;
const dense = ancfCableResponse(cable, trial);
const compressed = sparseAncfCableResponse(sparse, trial);
const expectedEnergy = 0.5 * 1000 * 2 * (0.5 * (1.125 ** 2 - 1)) ** 2;
assert.ok(Math.abs(dense.strainEnergy - expectedEnergy) < 1e-10);
assert.ok(Math.abs(compressed.strainEnergy - expectedEnergy) < 1e-10);
assert.ok(Math.abs(compressed.tangent.get(6, 6) - dense.tangent[6]![6]!) < 1e-10);
console.log(dense.strainEnergy.toFixed(6), compressed.strainEnergy.toFixed(6));
```
**Out[3]=**
```text
17.639160 17.639160
```

## See Also

[`AncfCable`](AncfCable.md) · [`AncfCableElement`](AncfCableElement.md) · [`AncfCableNode`](AncfCableNode.md) · [`AncfCableOptions`](AncfCableOptions.md) · [`ancfCablePointLoad`](ancfCablePointLoad.md) · [`ancfCablePointTorque`](ancfCablePointTorque.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/ancf-cable.ts#L987`](https://github.com/danielsimonjr/PhysJS/blob/4d4d39311a0a9e50789e7e63fb135d521469f811/functions/src/continuum/ancf-cable.ts#L987)

<!-- END GENERATED -->
