[PhysJS Reference](../../index.md) / [Continuum](index.md) / ancfCablePointTorque

# ancfCablePointTorque

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/ancf-cable.ts:612`](https://github.com/danielsimonjr/PhysJS/blob/4d4d39311a0a9e50789e7e63fb135d521469f811/functions/src/continuum/ancf-cable.ts#L612)

**Usage**

```ts
ancfCablePointTorque(s, index, t, torque)
```

Generalized nodal load doing the work of an axial point torque (N m) at fraction t on a 7-DOF torsional cable.

## Import

```ts
import { ancfCablePointTorque } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function ancfCablePointTorque(s: Model, index: number, t: number, torque: number): Float64Array<ArrayBufferLike>
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { ancfCablePointTorque, ancfCableSection, createAncfCable } from '@danielsimonjr/physjs';
```

### Basic Examples

Distribute 8 N·m at a quarter of the span to the two twist coordinates.

**In[1]:=**
```ts
const cable = createAncfCable({
  nodes: [
    { position: [0, 0, 0], slope: [1, 0, 0] },
    { position: [2, 0, 0], slope: [1, 0, 0] },
  ],
  elements: [{ nodes: [0, 1], young: 100000, area: 0.01, inertia: 0.0001, density: 500, shear: 1000, torsion: 0.002 }],
});

const load = ancfCablePointTorque(cable, 0, 0.25, 8);
assert.deepEqual(Array.from(load), [0, 0, 0, 0, 0, 0, 6, 0, 0, 0, 0, 0, 0, 2]);
console.log(load[6], load[13]);
```
**Out[1]=**
```text
6 2
```

### Scope

A cable without twist coordinates rejects a point torque.

**In[2]:=**
```ts
const cable = createAncfCable({
  nodes: [
    { position: [0, 0, 0], slope: [1, 0, 0] },
    { position: [2, 0, 0], slope: [1, 0, 0] },
  ],
  elements: [{ nodes: [0, 1], young: 100000, area: 0.01, inertia: 0.0001, density: 500 }],
});

assert.equal(cable.dofsPerNode, 6);
assert.throws(() => ancfCablePointTorque(cable, 0, 0.25, 8), RangeError);
console.log('Point torque rejected for', cable.dofsPerNode, 'coordinates per node');
```
**Out[2]=**
```text
Point torque rejected for 6 coordinates per node
```

### Properties and Relations

Compare the power in the nodal twist coordinates with the power at the loaded section.

**In[3]:=**
```ts
const cable = createAncfCable({
  nodes: [
    { position: [0, 0, 0], slope: [1, 0, 0] },
    { position: [2, 0, 0], slope: [1, 0, 0] },
  ],
  elements: [{ nodes: [0, 1], young: 100000, area: 0.01, inertia: 0.0001, density: 500, shear: 1000, torsion: 0.002 }],
});

cable.velocity[6] = 1;
cable.velocity[13] = 5;
const torque = 8;
const load = ancfCablePointTorque(cable, 0, 0.25, torque);
const { twistRate } = ancfCableSection(cable, 0, 0.25);
const generalizedPower = load.reduce((power, value, i) => power + value * cable.velocity[i]!, 0);
assert.equal(twistRate, 2);
assert.equal(torque * twistRate, 16);
assert.equal(generalizedPower, 16);
console.log(twistRate, generalizedPower);
```
**Out[3]=**
```text
2 16
```

## See Also

[`AncfCable`](AncfCable.md) · [`AncfCableElement`](AncfCableElement.md) · [`AncfCableNode`](AncfCableNode.md) · [`AncfCableOptions`](AncfCableOptions.md) · [`ancfCablePointLoad`](ancfCablePointLoad.md) · [`AncfCableReference`](AncfCableReference.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/ancf-cable.ts#L612`](https://github.com/danielsimonjr/PhysJS/blob/4d4d39311a0a9e50789e7e63fb135d521469f811/functions/src/continuum/ancf-cable.ts#L612)

<!-- END GENERATED -->
