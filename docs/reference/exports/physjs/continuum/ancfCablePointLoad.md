[PhysJS Reference](../../index.md) / [Continuum](index.md) / ancfCablePointLoad

# ancfCablePointLoad

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/ancf-cable.ts:603`](https://github.com/danielsimonjr/PhysJS/blob/4d4d39311a0a9e50789e7e63fb135d521469f811/functions/src/continuum/ancf-cable.ts#L603)

**Usage**

```ts
ancfCablePointLoad(s, index, t, force)
```

Generalized nodal load doing the work of a world point force at fraction t.

## Import

```ts
import { ancfCablePointLoad } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function ancfCablePointLoad(s: Model, index: number, t: number, force: readonly number[]): Float64Array<ArrayBufferLike>
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { ancfCablePointLoad, ancfCableSection, createAncfCable } from '@danielsimonjr/physjs';
```

### Basic Examples

Apply a Y force at the first node. Only its Y position coordinate receives a load.

**In[1]:=**
```ts
const cable = createAncfCable({
  nodes: [
    { position: [0, 0, 0], slope: [1, 0, 0] },
    { position: [2, 0, 0], slope: [1, 0, 0] },
  ],
  elements: [{ nodes: [0, 1], young: 100000, area: 0.01, inertia: 0.0001, density: 500 }],
});

const load = ancfCablePointLoad(cable, 0, 0, [0, 8, 0]);
assert.equal(load.length, 12);
assert.equal(load[1], 8);
assert.ok(load.every((value, i) => i === 1 || value === 0));
console.log(load[1], load.filter((value) => value !== 0).length);
```
**Out[1]=**
```text
8 1
```

### Scope

At the midpoint, both position coordinates receive equal loads. The slope loads have opposite signs.

**In[2]:=**
```ts
const cable = createAncfCable({
  nodes: [
    { position: [0, 0, 0], slope: [1, 0, 0] },
    { position: [2, 0, 0], slope: [1, 0, 0] },
  ],
  elements: [{ nodes: [0, 1], young: 100000, area: 0.01, inertia: 0.0001, density: 500 }],
});

const load = ancfCablePointLoad(cable, 0, 0.5, [0, 8, 0]);
const yLoads = [load[1], load[4], load[7], load[10]];
assert.deepEqual(yLoads, [4, 2, 4, -2]);
assert.throws(() => ancfCablePointLoad(cable, 0, 1.1, [0, 8, 0]), RangeError);
console.log('Y loads:', yLoads);
```
**Out[2]=**
```text
Y loads: [ 4, 2, 4, -2 ]
```

### Properties and Relations

Compare generalized power with the power delivered at the point of application.

**In[3]:=**
```ts
const cable = createAncfCable({
  nodes: [
    { position: [0, 0, 0], slope: [1, 0, 0] },
    { position: [2, 0, 0], slope: [1, 0, 0] },
  ],
  elements: [{ nodes: [0, 1], young: 100000, area: 0.01, inertia: 0.0001, density: 500 }],
});

cable.velocity[7] = 4;
const force = [0, 8, 0];
const load = ancfCablePointLoad(cable, 0, 0.5, force);
const { velocity } = ancfCableSection(cable, 0, 0.5);
const generalizedPower = load.reduce((sum, value, i) => sum + value * cable.velocity[i]!, 0);
const pointPower = force.reduce((sum, value, i) => sum + value * velocity[i]!, 0);
assert.equal(generalizedPower, 16);
assert.equal(pointPower, 16);
console.log(generalizedPower, pointPower);
```
**Out[3]=**
```text
16 16
```

## See Also

[`AncfCable`](AncfCable.md) · [`AncfCableElement`](AncfCableElement.md) · [`AncfCableNode`](AncfCableNode.md) · [`AncfCableOptions`](AncfCableOptions.md) · [`ancfCablePointTorque`](ancfCablePointTorque.md) · [`AncfCableReference`](AncfCableReference.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/ancf-cable.ts#L603`](https://github.com/danielsimonjr/PhysJS/blob/4d4d39311a0a9e50789e7e63fb135d521469f811/functions/src/continuum/ancf-cable.ts#L603)

<!-- END GENERATED -->
