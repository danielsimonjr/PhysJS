[PhysJS Reference](../../index.md) / [Continuum](index.md) / ancfBrickFace

# ancfBrickFace

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/ancf-brick.ts:258`](https://github.com/danielsimonjr/PhysJS/blob/4d4d39311a0a9e50789e7e63fb135d521469f811/functions/src/continuum/ancf-brick.ts#L258)

**Usage**

```ts
ancfBrickFace(s, brick, face)
```

Index in elements, followerPressure and the contact and surface load lists. An interior interface has no exposed face and returns undefined.

## Import

```ts
import { ancfBrickFace } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function ancfBrickFace(s: Model, brick: number, face: number): number
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { ancfBrickFace, createSparseAncfBrick, ancfShellPoint } from '@danielsimonjr/physjs';
```

### Basic Examples

Get the surface element index for face 1, the positive X face of the right brick.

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

const extra = [1, 2, 5, 6].map((i) => ({
  ...nodes[i]!, position: [2, ...nodes[i]!.position.slice(1)],
}));
const right = { ...cell, nodes: [1, 8, 9, 2, 5, 10, 11, 6] };
const model = createSparseAncfBrick({ family: '3843', nodes: [...nodes, ...extra], bricks: [cell, right] });

const face = ancfBrickFace(model, 1, 1);
assert.equal(face, 5);
console.log(face);
```
**Out[1]=**
```text
5
```

### Scope

Look up both sides of the shared interface. Neither side is an exposed face.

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

const extra = [1, 2, 5, 6].map((i) => ({
  ...nodes[i]!, position: [2, ...nodes[i]!.position.slice(1)],
}));
const right = { ...cell, nodes: [1, 8, 9, 2, 5, 10, 11, 6] };
const model = createSparseAncfBrick({ family: '3843', nodes: [...nodes, ...extra], bricks: [cell, right] });

const left = ancfBrickFace(model, 0, 1);
const rightInterface = ancfBrickFace(model, 1, 0);
assert.equal(left, undefined);
assert.equal(rightInterface, undefined);
console.log(left, rightInterface);
```
**Out[2]=**
```text
undefined undefined
```

### Properties and Relations

Use the exposed face index with ancfShellPoint. The queried point lies on the plane x = 2.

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

const extra = [1, 2, 5, 6].map((i) => ({
  ...nodes[i]!, position: [2, ...nodes[i]!.position.slice(1)],
}));
const right = { ...cell, nodes: [1, 8, 9, 2, 5, 10, 11, 6] };
const model = createSparseAncfBrick({ family: '3843', nodes: [...nodes, ...extra], bricks: [cell, right] });

const face = ancfBrickFace(model, 1, 1);
assert.equal(face, 5);
const point = ancfShellPoint(model, face, 0.2, -0.6);
assert.ok(Math.abs(point.position[0]! - 2) < 1e-12);
assert.ok(Math.abs(point.position[1]! - 0.6) < 1e-12);
assert.ok(Math.abs(point.position[2]! - 0.2) < 1e-12);
console.log(point.position.map((value) => value.toFixed(1)).join(' '));
```
**Out[3]=**
```text
2.0 0.6 0.2
```

## See Also

[`AncfBrick`](AncfBrick.md) · [`AncfBrickCell`](AncfBrickCell.md) · [`AncfBrickElement`](AncfBrickElement.md) · [`AncfBrickNode`](AncfBrickNode.md) · [`AncfBrickOptions`](AncfBrickOptions.md) · [`ancfBrickPointLoad`](ancfBrickPointLoad.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/ancf-brick.ts#L258`](https://github.com/danielsimonjr/PhysJS/blob/4d4d39311a0a9e50789e7e63fb135d521469f811/functions/src/continuum/ancf-brick.ts#L258)

<!-- END GENERATED -->
