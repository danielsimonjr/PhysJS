[PhysJS Reference](../../index.md) / [Continuum](index.md) / ancfCableSection

# ancfCableSection

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/ancf-cable.ts:528`](https://github.com/danielsimonjr/PhysJS/blob/4d4d39311a0a9e50789e7e63fb135d521469f811/functions/src/continuum/ancf-cable.ts#L528)

**Usage**

```ts
ancfCableSection(s, index, t)
```

Section state at fraction t of the element's material length, from node A to B.

## Import

```ts
import { ancfCableSection } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function ancfCableSection(s: Model, index: number, t: number): { position: number[]; velocity: number[]; slope: number[]; tangent: number[]; stretch: number; strain: number; curvatureVector: number[]; curvature: number; strainRate: number; curvatureRate: number; referenceStrain: number; referenceCurvature: number; axialForce: number; bendingMoment: number; viscousAxialForce: number; viscousBendingMoment: number; twist: number; twistRate: number; torsionStrain: number; torsionStrainRate: number; referenceTorsion: number; torsionalMoment: number; viscousTorsionalMoment: number; }
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { ancfCableSection, createAncfCable } from '@danielsimonjr/physjs';
```

### Basic Examples

Query the position and unit tangent a quarter of the way along a straight cable.

**In[1]:=**
```ts
const cable = createAncfCable({
  nodes: [
    { position: [0, 0, 0], slope: [1, 0, 0] },
    { position: [2, 0, 0], slope: [1, 0, 0] },
  ],
  elements: [{ nodes: [0, 1], young: 100000, area: 0.01, inertia: 0.0001, density: 500 }],
});

const { position, tangent } = ancfCableSection(cable, 0, 0.25);
assert.deepEqual(position, [0.5, 0, 0]);
assert.deepEqual(tangent, [1, 0, 0]);
console.log(position, tangent);
```
**Out[1]=**
```text
[ 0.5, 0, 0 ] [ 1, 0, 0 ]
```

### Scope

Use both endpoints of the closed material interval. A fraction beyond an endpoint throws.

**In[2]:=**
```ts
const cable = createAncfCable({
  nodes: [
    { position: [0, 0, 0], slope: [1, 0, 0] },
    { position: [2, 0, 0], slope: [1, 0, 0] },
  ],
  elements: [{ nodes: [0, 1], young: 100000, area: 0.01, inertia: 0.0001, density: 500 }],
});

const first = ancfCableSection(cable, 0, 0).position[0];
const last = ancfCableSection(cable, 0, 1).position[0];
assert.deepEqual([first, last], [0, 2]);
assert.throws(() => ancfCableSection(cable, 0, 1.01), RangeError);
console.log(first, last);
```
**Out[2]=**
```text
0 2
```

### Properties and Relations

Stretch the element uniformly. Axial force equals axial stiffness times Green strain.

**In[3]:=**
```ts
const cable = createAncfCable({
  nodes: [
    { position: [0, 0, 0], slope: [1, 0, 0] },
    { position: [2, 0, 0], slope: [1, 0, 0] },
  ],
  elements: [{ nodes: [0, 1], young: 100000, area: 0.01, inertia: 0.0001, density: 500 }],
});

cable.displacement[3] = cable.displacement[9] = 0.125;
cable.displacement[6] = 0.25;
const { stretch, strain, axialForce } = ancfCableSection(cable, 0, 0.5);
assert.ok(Math.abs(stretch - 1.125) < 1e-12);
assert.ok(Math.abs(strain - 0.1328125) < 1e-12);
assert.ok(Math.abs(axialForce - 132.8125) < 1e-10);
console.log(stretch.toFixed(3), strain.toFixed(7), axialForce.toFixed(4));
```
**Out[3]=**
```text
1.125 0.1328125 132.8125
```

## See Also

[`AncfCable`](AncfCable.md) · [`AncfCableElement`](AncfCableElement.md) · [`AncfCableNode`](AncfCableNode.md) · [`AncfCableOptions`](AncfCableOptions.md) · [`ancfCablePointLoad`](ancfCablePointLoad.md) · [`ancfCablePointTorque`](ancfCablePointTorque.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/ancf-cable.ts#L528`](https://github.com/danielsimonjr/PhysJS/blob/4d4d39311a0a9e50789e7e63fb135d521469f811/functions/src/continuum/ancf-cable.ts#L528)

<!-- END GENERATED -->
