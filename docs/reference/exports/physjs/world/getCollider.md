[PhysJS Reference](../../index.md) / [World](index.md) / getCollider

# getCollider

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/colliders.ts:1069`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/world/colliders.ts#L1069)

**Usage**

```ts
getCollider(world, handle)
```

`getCollider(world, handle)` returns the stored record of a collider, or `undefined` when `handle` names no live collider of `world`.

## Import

```ts
import { getCollider } from '@danielsimonjr/physjs';
```

## Details

- The record holds the `body`, the `shape`, the `density`, the `mass` in kg, the `inertia` about the body origin in kg m^2, the material values, and the interaction settings that were set.
- `offset`, `rotation`, `sensor`, `enabled` and the masks are present only when they were set. A missing `enabled` means enabled. On a body with `massFrame: "automatic"`, a collider always has `offset` and `rotation`, relative to the solver frame.
- In a 2-D world the vectors in the record are the stored 3-D form: `offset` has 3 components, and `inertia` is `[Infinity, Infinity, Iz]`.
- The function returns the stored object, not a copy. Do not write to it. Use the setters, which install a new record.
- A record that you keep does not follow later changes, because each setter replaces the object.
- The function does not throw for a handle that is not live.
- A collider handle holds no world identity. A handle from another world can return the record of an unrelated collider.

### TypeScript signatures

```ts
function getCollider(world: World, handle: ColliderHandle): ColliderRecord | undefined
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, addCollider, createWorld, getCollider, setDensity } from '@danielsimonjr/physjs';
```

### Basic Examples

Read the density of 3 kg/m^2 and the mass of 3 kg.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic' });
const h = addCollider(world, body, { shape: { type: 'rectangle', halfExtents: [0.5, 0.5] }, density: 3 });
const { density, mass } = getCollider(world, h);
assert.deepEqual([density, mass], [3, 3]);
console.log([density, mass]);
```
**Out[1]=**
```text
[3,3]
```

### Scope

The default material values are in the record: friction 0.5 and restitution 0.

**In[2]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const h = addCollider(world, addBody(world, { type: 'static' }), { shape: { type: 'circle', radius: 1 }, density: 1 });
const { friction, restitution } = getCollider(world, h);
assert.deepEqual([friction, restitution], [0.5, 0]);
console.log([friction, restitution]);
```
**Out[2]=**
```text
[0.5,0]
```

### Properties and Relations

A setter replaces the record. The record from before the call still shows a density of 1 kg/m^2.

**In[3]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic' });
const h = addCollider(world, body, { shape: { type: 'circle', radius: 1 }, density: 1 });
const before = getCollider(world, h);
setDensity(world, h, 5);
const after = getCollider(world, h);
assert.deepEqual([before.density, after.density], [1, 5]);
console.log([before.density, after.density]);
```
**Out[3]=**
```text
[1,5]
```

### Possible Issues

A handle that is not live gives `undefined`, not an error.

**In[4]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const record = getCollider(world, 99);
assert.equal(record, undefined);
console.log(record === undefined);
```
**Out[4]=**
```text
true
```

A handle carries no world identity. The handle from world `a` returns the record of the unrelated collider of world `b`, which has a radius of 4 m.

**In[5]:=**
```ts
const a = createWorld({ dims: 2, gravity: [0, 0] });
const b = createWorld({ dims: 2, gravity: [0, 0] });
const ca = addCollider(a, addBody(a, { type: 'static' }), { shape: { type: 'circle', radius: 1 }, density: 1 });
addCollider(b, addBody(b, { type: 'static' }), { shape: { type: 'circle', radius: 4 }, density: 1 });
const { radius } = getCollider(b, ca).shape;
assert.equal(radius, 4);
console.log(radius);
```
**Out[5]=**
```text
4
```

## See Also

See [`getColliderPose`](getColliderPose.md) for the world pose, [`getColliderPlacement`](getColliderPlacement.md) for the authored offset, [`setDensity`](setDensity.md) and [`addCollider`](addCollider.md).

[`getColliderPose`](getColliderPose.md) · [`getColliderPlacement`](getColliderPlacement.md) · [`setDensity`](setDensity.md) · [`addCollider`](addCollider.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/colliders.ts#L1069`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/world/colliders.ts#L1069)

<!-- END GENERATED -->
