[PhysJS Reference](../../index.md) / [World](index.md) / addCollider

# addCollider

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/colliders.ts:830`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/world/colliders.ts#L830)

**Usage**

```ts
addCollider(world, body, descriptor, options?)
```

`addCollider(world, body, descriptor, options?)` attaches one collision shape to `body` and returns the handle of the new collider.

## Import

```ts
import { addCollider } from '@danielsimonjr/physjs';
```

## Details

- `descriptor` needs `shape` and `density` (kg/m^3, greater than 0; in 2-D it is the mass per unit area, kg/m^2). Optional fields set the local pose (`offset`, `rotation`), the material (`friction`, `restitution`, rolling terms, `youngModulus`, `poissonRatio`, `adhesion`, `userMaterialId`), and the interaction settings.
- By default, a mass-bearing collider on a dynamic body replaces the explicit `mass` and `inertia` of the body. The new values are the sum over all mass-bearing colliders, plus an additional mass from `setAdditionalMass`.
- This calculation includes a check. For a dynamic body without `massFrame: "automatic"`, the mass-bearing colliders must keep their common centre of mass at the body origin. In 3-D their common axes must also be principal axes. If not, the function throws a `RangeError` and the world does not change.
- A body with `massFrame: "automatic"` accepts each layout. By default, the solver frame moves to the new centre of mass and the authored frame stays.
- A collider with `contributesMass: false` adds no mass and can have each offset.
- `options.updateMass` is `true` by default. With `{ updateMass: false }`, the call attaches the collider and does no mass work: the mass, the inertia and the automatic mass frame of the body stay, and there is no check of the centre of mass or the axes. The next collider edit that computes the mass of the body, or a call of `applyMassFromShapes`, uses all the mass-bearing colliders and does the check then. An unknown option field throws a `TypeError`, and so does an `updateMass` value that is not a boolean.
- The shape must have the dimension of the world: for example `circle` and `rectangle` in 2-D, `sphere` and `box` in 3-D. A shape of the other dimension throws a `RangeError`.
- The default friction is 0.5 and the default restitution is 0.
- Smooth contact (SMC) needs a finite `youngModulus` (Pa) on one or both colliders of a pair. Without it, the contact is rigid. In smooth contact, `poissonRatio` defaults to 0.3 and `adhesion` to 0. `userMaterialId` is a non-negative safe integer for your own mixing code, with a default of 0.
- `fixInternalEdges` is for a box, a rectangle, a polygon, a convex polyhedron or a triangle. `oneSided` is for a `segment2d` or a triangle.
- A new solid, enabled collider wakes the body. A sensor or a disabled collider does not, with one exception: a mass-bearing collider on a body with `massFrame: "automatic"` also wakes it when the call updates the mass, because the frame is computed again.
- An unknown field throws a `TypeError`. The function copies the shape, so a later change of the descriptor has no effect.
- A body handle holds a slot index and a generation, but no world identity. A handle from another world can name an unrelated live body of `world`. The call then uses that body and does not throw. A handle that names no live body of `world` throws `RangeError: body handle <h> is not a live body in this world`.

### TypeScript signatures

```ts
function addCollider(world: World, body: BodyHandle, descriptor: ColliderDescriptor, options?: MassUpdateOptions): ColliderHandle
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, addCollider, applyMassFromShapes, createWorld, getCollider, getMass, removeBody } from '@danielsimonjr/physjs';
```

### Basic Examples

A circle of radius 1 m and density 2 kg/m^2 gives the body a mass of 2 pi = 6.283185 kg.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic' });
addCollider(world, body, { shape: { type: 'circle', radius: 1 }, density: 2 });
const mass = getMass(world, body);
assert.ok(Math.abs(mass - 2 * Math.PI) < 1e-9);
console.log(mass.toFixed(6));
```
**Out[1]=**
```text
6.283185
```

### Scope

In 3-D, a box with half sizes of 0.5 m and a density of 1000 kg/m^3 has a mass of 1000 kg.

**In[2]:=**
```ts
const world = createWorld({ dims: 3 });
const body = addBody(world, { type: 'dynamic' });
addCollider(world, body, { shape: { type: 'box', halfExtents: [0.5, 0.5, 0.5] }, density: 1000 });
const mass = getMass(world, body);
assert.ok(Math.abs(mass - 1000) < 1e-9);
console.log(mass.toFixed(3));
```
**Out[2]=**
```text
1000.000
```

### Properties and Relations

The collider replaces an explicit mass of 50 kg. A second collider with `contributesMass: false` changes nothing: the mass is 1 kg.

**In[3]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 50 });
const square = { type: 'rectangle', halfExtents: [0.5, 0.5] };
addCollider(world, body, { shape: square, density: 1 });
addCollider(world, body, { shape: square, density: 7, offset: [3, 0], contributesMass: false });
const mass = getMass(world, body);
assert.equal(mass, 1);
console.log(mass);
```
**Out[3]=**
```text
1
```

With `updateMass: false`, two parts that do not balance alone can be attached one at a time. The mass stays 50 kg until `applyMassFromShapes` computes 2 kg.

**In[4]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 50 });
const shape = { type: 'rectangle', halfExtents: [0.5, 0.5] };
addCollider(world, body, { shape, density: 1, offset: [-1, 0] }, { updateMass: false });
addCollider(world, body, { shape, density: 1, offset: [1, 0] }, { updateMass: false });
const before = getMass(world, body);
applyMassFromShapes(world, body);
const after = getMass(world, body);
assert.deepEqual([before, after], [50, 2]);
console.log([before, after]);
```
**Out[4]=**
```text
[50,2]
```

### Possible Issues

An offset on the only mass-bearing collider moves the centre of mass from the body origin, and the call throws. Use `massFrame: "automatic"`, `principalCompound` or `updateMass: false`.

**In[5]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic' });
let message = '';
try {
  addCollider(world, body, { shape: { type: 'circle', radius: 1 }, density: 1, offset: [1, 0] });
} catch (error) {
  message = error.name + ': ' + error.message;
}
assert.equal(message, 'RangeError: compound centre of mass must be the body origin; use addColliders or contributesMass: false');
console.log(message);
```
**Out[5]=**
```text
RangeError: compound centre of mass must be the body origin; use addColliders or contributesMass: false
```

A 3-D shape in a 2-D world throws.

**In[6]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'static' });
let message = '';
try {
  addCollider(world, body, { shape: { type: 'sphere', radius: 1 }, density: 1 });
} catch (error) {
  message = error.message;
}
assert.equal(message, 'sphere is a 3-D shape; this world is 2-D');
console.log(message);
```
**Out[6]=**
```text
sphere is a 3-D shape; this world is 2-D
```

The handle of a removed body is not live, and the call throws.

**In[7]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'static' });
removeBody(world, body);
let message = '';
try {
  addCollider(world, body, { shape: { type: 'circle', radius: 1 }, density: 1 });
} catch (error) {
  message = error.name + ': ' + error.message;
}
assert.equal(message, 'RangeError: body handle 0 is not a live body in this world');
console.log(message);
```
**Out[7]=**
```text
RangeError: body handle 0 is not a live body in this world
```

A body handle carries no world identity. With a handle from world `a`, the collider goes to the unrelated first body of world `b`, which gets 1 collider.

**In[8]:=**
```ts
const a = createWorld({ dims: 2, gravity: [0, 0] });
const b = createWorld({ dims: 2, gravity: [0, 0] });
const fromA = addBody(a, { type: 'static' });
const other = addBody(b, { type: 'static' });
const h = addCollider(b, fromA, { shape: { type: 'circle', radius: 1 }, density: 1 });
const owner = getCollider(b, h).body;
assert.equal(owner, other);
const count = b.colliders.byHandle.size;
assert.equal(count, 1);
console.log(owner === other, count);
```
**Out[8]=**
```text
true 1
```

## See Also

See [`addColliders`](addColliders.md) for more than one shape, [`principalCompound`](principalCompound.md) to centre a compound, [`removeCollider`](removeCollider.md), [`getCollider`](getCollider.md) and [`setDensity`](setDensity.md).

[`addColliders`](addColliders.md) · [`principalCompound`](principalCompound.md) · [`removeCollider`](removeCollider.md) · [`getCollider`](getCollider.md) · [`setDensity`](setDensity.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/colliders.ts#L830`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/world/colliders.ts#L830)

<!-- END GENERATED -->
