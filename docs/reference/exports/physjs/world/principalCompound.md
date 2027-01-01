[PhysJS Reference](../../index.md) / [World](index.md) / principalCompound

# principalCompound

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/colliders.ts:651`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/world/colliders.ts#L651)

**Usage**

```ts
principalCompound(world, descriptors)
```

`principalCompound(world, descriptors)` computes the centre of mass and, in 3-D, the principal axes of a set of collider descriptors. It returns `{ position, rotation, colliders }` for `addBody` and `addColliders`.

## Import

```ts
import { principalCompound } from '@danielsimonjr/physjs';
```

## Details

- `position` is the common centre of mass in the frame of the descriptors, in metres. `rotation` is a unit quaternion `[w, x, y, z]` that gives the principal axes in 3-D. In 2-D it is `[0]`.
- `colliders` are the same descriptors with a new `offset` relative to the centre. In 3-D they also have a new `rotation` relative to the principal axes.
- Put `position` and `rotation` in the body descriptor. The shapes then stay at their first world pose, and the body meets the balance rule of `addColliders`.
- The function does not change the world. It reads only the dimension of the world.
- Parts with `contributesMass: false` do not change the centre, but they get new offsets.
- When principal moments are equal, their axes are not unique.
- A set without a finite positive mass throws a `RangeError` (`compound needs finite positive mass`). Each descriptor is checked as in `addCollider`.

### TypeScript signatures

```ts
function principalCompound(world: World, descriptors: readonly ColliderDescriptor[]): PrincipalCompound
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, addColliders, createWorld, getColliderPose, getMass, principalCompound } from '@danielsimonjr/physjs';
```

### Basic Examples

Two equal squares at x = 0 m and x = 2 m have their centre at `[1, 0]`. The new offsets are -1 m and 1 m.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const shape = { type: 'rectangle', halfExtents: [0.5, 0.5] };
const fit = principalCompound(world, [
  { shape, density: 1 },
  { shape, density: 1, offset: [2, 0] },
]);
const offsets = fit.colliders.map((c) => c.offset[0]);
assert.deepEqual(fit.position, [1, 0]);
assert.deepEqual(offsets, [-1, 1]);
console.log(fit.position, offsets);
```
**Out[1]=**
```text
[1,0] [-1,1]
```

### Scope

Attach an L-shaped set to a body. The mass is 3 kg, and the first part stays at the world point `[0, 0]`.

**In[2]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const shape = { type: 'rectangle', halfExtents: [0.5, 0.5] };
const fit = principalCompound(world, [
  { shape, density: 1 },
  { shape, density: 1, offset: [1, 0] },
  { shape, density: 1, offset: [0, 1] },
]);
const body = addBody(world, { type: 'dynamic', position: fit.position, rotation: fit.rotation });
const [first] = addColliders(world, body, fit.colliders);
const mass = getMass(world, body);
const { position } = getColliderPose(world, first);
assert.ok(Math.abs(mass - 3) < 1e-12);
assert.ok(position.every((x) => Math.abs(x) < 1e-12));
console.log(mass.toFixed(6), position.map((x) => Math.abs(x).toFixed(6)));
```
**Out[2]=**
```text
3.000000 ["0.000000","0.000000"]
```

### Properties and Relations

In 3-D the frame removes the products of inertia. The rotation has unit length, and the 2 boxes attach without an error.

**In[3]:=**
```ts
const world = createWorld({ dims: 3 });
const shape = { type: 'box', halfExtents: [0.5, 0.5, 0.5] };
const fit = principalCompound(world, [
  { shape, density: 1, offset: [1, 1, 0] },
  { shape, density: 1, offset: [-1, -1, 0] },
]);
const norm = Math.hypot(...fit.rotation);
const body = addBody(world, { type: 'dynamic', position: fit.position, rotation: fit.rotation });
const count = addColliders(world, body, fit.colliders).length;
assert.ok(Math.abs(norm - 1) < 1e-12);
assert.equal(count, 2);
console.log(norm.toFixed(6), count);
```
**Out[3]=**
```text
1.000000 2
```

### Possible Issues

The result is a description only. The world still has 0 colliders after the call.

**In[4]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
principalCompound(world, [{ shape: { type: 'rectangle', halfExtents: [0.5, 0.5] }, density: 1 }]);
const count = world.colliders.byHandle.size;
assert.equal(count, 0);
console.log(count);
```
**Out[4]=**
```text
0
```

A set without mass throws.

**In[5]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
let message = '';
try {
  principalCompound(world, [{ shape: { type: 'rectangle', halfExtents: [0.5, 0.5] }, density: 1, contributesMass: false }]);
} catch (error) {
  message = error.message;
}
assert.equal(message, 'compound needs finite positive mass');
console.log(message);
```
**Out[5]=**
```text
compound needs finite positive mass
```

## See Also

See [`addColliders`](addColliders.md) to attach the result, [`addBody`](addBody.md) with `massFrame: "automatic"` for a frame that follows each edit, and [`getBodyMassFrame`](getBodyMassFrame.md).

[`addColliders`](addColliders.md) · [`addBody`](addBody.md) · [`getBodyMassFrame`](getBodyMassFrame.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/colliders.ts#L651`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/world/colliders.ts#L651)

<!-- END GENERATED -->
