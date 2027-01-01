[PhysJS Reference](../../index.md) / [Continuum](index.md) / ancfBrickPoint

# ancfBrickPoint

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/ancf-shell.ts:514`](https://github.com/danielsimonjr/PhysJS/blob/4d4d39311a0a9e50789e7e63fb135d521469f811/functions/src/continuum/ancf-shell.ts#L514)

**Usage**

```ts
ancfBrickPoint(s, index, xi, eta, zeta)
```

Query a 3843 volume point in normalized coordinates in [-1,1]³. referenceJacobian is the reference volume per unit normalized volume.

## Import

```ts
import { ancfBrickPoint } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function ancfBrickPoint(s: Model, index: number, xi: number, eta: number, zeta: number): { referenceJacobian: number; cauchyVonMises: number; position: number[]; velocity: number[]; referenceStrain: number[][]; referenceStress: number[][]; layer: number; z: number; weights: V; basis: V[]; deformation: number[][]; jacobian: number; cauchy: number[][]; strain: number[][]; strainRate: number[][]; stress: number[][]; vonMises: number; }
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { ancfBrickPoint, createSparseAncfBrick } from '@danielsimonjr/physjs';
```

### Basic Examples

Read the position and reference Jacobian at the center of an undeformed unit cube.

**In[1]:=**
```ts
const sites = [
  [0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0],
  [0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1],
];
const nodes = sites.map((position) => ({
  position, gradientX: [1, 0, 0], gradientY: [0, 1, 0], gradientZ: [0, 0, 1],
}));
const cell = {
  nodes: [0, 1, 2, 3, 4, 5, 6, 7], lengthX: 1, lengthY: 1, lengthZ: 1,
  density: 7, young: 1024, poisson: 0,
};

const model = createSparseAncfBrick({ family: '3843', nodes, bricks: [cell] });

const point = ancfBrickPoint(model, 0, 0, 0, 0);
assert.deepEqual(point.position, [0.5, 0.5, 0.5]);
assert.ok(Math.abs(point.referenceJacobian - 0.125) < 1e-12);
console.log(JSON.stringify({ position: point.position, jacobian: point.referenceJacobian }));
```
**Out[1]=**
```text
{"position":[0.5,0.5,0.5],"jacobian":0.125}
```

### Scope

Query the positive corner of the natural coordinate domain. A coordinate beyond the corner is rejected.

**In[2]:=**
```ts
const sites = [
  [0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0],
  [0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1],
];
const nodes = sites.map((position) => ({
  position, gradientX: [1, 0, 0], gradientY: [0, 1, 0], gradientZ: [0, 0, 1],
}));
const cell = {
  nodes: [0, 1, 2, 3, 4, 5, 6, 7], lengthX: 1, lengthY: 1, lengthZ: 1,
  density: 7, young: 1024, poisson: 0,
};

const model = createSparseAncfBrick({ family: '3843', nodes, bricks: [cell] });

const point = ancfBrickPoint(model, 0, 1, 1, 1);
assert.deepEqual(point.position, [1, 1, 1]);
assert.throws(() => ancfBrickPoint(model, 0, 1, 1, 1.01), RangeError);
console.log(JSON.stringify(point.position));
```
**Out[2]=**
```text
[1,1,1]
```

### Properties and Relations

Extend the cube uniformly along X. The axial Green strain is half the difference between the squared stretch and one.

**In[3]:=**
```ts
const sites = [
  [0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0],
  [0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1],
];
const nodes = sites.map((position) => ({
  position, gradientX: [1, 0, 0], gradientY: [0, 1, 0], gradientZ: [0, 0, 1],
}));
const cell = {
  nodes: [0, 1, 2, 3, 4, 5, 6, 7], lengthX: 1, lengthY: 1, lengthZ: 1,
  density: 7, young: 1024, poisson: 0,
};

const model = createSparseAncfBrick({ family: '3843', nodes, bricks: [cell] });

const stretch = 1.125;
for (let i = 0; i < model.rest.length; i += 3) {
  model.displacement[i] = (stretch - 1) * model.rest[i]!;
}
const point = ancfBrickPoint(model, 0, 0, 0, 0);
const strain = point.referenceStrain[0]![0]!;
assert.ok(Math.abs(point.position[0]! - 0.5625) < 1e-12);
assert.ok(Math.abs(strain - (stretch ** 2 - 1) / 2) < 1e-12);
console.log(point.position[0]!.toFixed(4), strain.toFixed(7));
```
**Out[3]=**
```text
0.5625 0.1328125
```

## See Also

[`AncfShell`](AncfShell.md) · [`AncfShell3423Node`](AncfShell3423Node.md) · [`AncfShell3423Options`](AncfShell3423Options.md) · [`AncfShell3833Node`](AncfShell3833Node.md) · [`AncfShell3833Options`](AncfShell3833Options.md) · [`ancfShellContactResponse`](ancfShellContactResponse.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/ancf-shell.ts#L514`](https://github.com/danielsimonjr/PhysJS/blob/4d4d39311a0a9e50789e7e63fb135d521469f811/functions/src/continuum/ancf-shell.ts#L514)

<!-- END GENERATED -->
