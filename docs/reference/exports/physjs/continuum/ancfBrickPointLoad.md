[PhysJS Reference](../../index.md) / [Continuum](index.md) / ancfBrickPointLoad

# ancfBrickPointLoad

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/ancf-brick.ts:274`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/continuum/ancf-brick.ts#L274)

**Usage**

```ts
ancfBrickPointLoad(s, index, xi, eta, zeta, force, couple?)
```

Apply a world force and optional spatial couple by virtual translation and half the spatial curl at a material point in the current configuration.

## Import

```ts
import { ancfBrickPointLoad } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function ancfBrickPointLoad(s: Model, index: number, xi: number, eta: number, zeta: number, force: readonly number[], couple?: readonly number[]): Float64Array<ArrayBufferLike>
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { ancfBrickPointLoad, createSparseAncfBrick, ancfBrickPoint, ancfShellResultant } from '@danielsimonjr/physjs';
```

### Basic Examples

Get the generalized load vector for a force at the first corner. Only the translation of the first node receives the load.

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

const load = ancfBrickPointLoad(model, 0, -1, -1, -1, [2, -3, 4]);
assert.equal(load.length, 96);
assert.deepEqual(Array.from(load.slice(0, 3)), [2, -3, 4]);
assert.ok(load.slice(3).every((value) => value === 0));
console.log(JSON.stringify(Array.from(load.slice(0, 3))));
```
**Out[1]=**
```text
[2,-3,4]
```

### Scope

Get the generalized load vector for a pure couple at the brick center. Its resultant has zero force and the specified moment.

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

const position = ancfBrickPoint(model, 0, 0, 0, 0).position;
const load = ancfBrickPointLoad(model, 0, 0, 0, 0, [0, 0, 0], [0, 0, 2]);
const result = ancfShellResultant(model, load, position);
assert.ok(result.force.every((value) => Math.abs(value) < 1e-12));
assert.ok(result.moment.every((value, i) => Math.abs(value - [0, 0, 2][i]!) < 1e-12));
console.log(result.moment.map((value) => value.toFixed(2)).join(' '));
```
**Out[2]=**
```text
0.00 0.00 2.00
```

### Properties and Relations

A force along positive Y at the brick center produces a moment about the world origin. The moment equals the cross product of the application point (0.5, 0.5, 0.5) and the force.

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

const load = ancfBrickPointLoad(model, 0, 0, 0, 0, [0, 2, 0]);
const result = ancfShellResultant(model, load, [0, 0, 0]);
assert.ok(result.force.every((value, i) => Math.abs(value - [0, 2, 0][i]!) < 1e-12));
assert.ok(result.moment.every((value, i) => Math.abs(value - [-1, 0, 1][i]!) < 1e-12));
console.log(result.moment.map((value) => value.toFixed(2)).join(' '));
```
**Out[3]=**
```text
-1.00 0.00 1.00
```

## See Also

[`AncfBrick`](AncfBrick.md) · [`AncfBrickCell`](AncfBrickCell.md) · [`AncfBrickElement`](AncfBrickElement.md) · [`ancfBrickFace`](ancfBrickFace.md) · [`AncfBrickNode`](AncfBrickNode.md) · [`AncfBrickOptions`](AncfBrickOptions.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/ancf-brick.ts#L274`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/continuum/ancf-brick.ts#L274)

<!-- END GENERATED -->
