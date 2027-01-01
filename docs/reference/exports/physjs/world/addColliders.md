[PhysJS Reference](../../index.md) / [World](index.md) / addColliders

# addColliders

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/colliders.ts:766`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/world/colliders.ts#L766)

**Usage**

```ts
addColliders(world, body, descriptors, options?)
```

`addColliders(world, body, descriptors, options?)` attaches a list of shapes to `body` in one operation and returns their handles in the same order.

## Import

```ts
import { addColliders } from '@danielsimonjr/physjs';
```

## Details

- By default, the call computes the mass of the body again. The mass check applies to the complete set. Each part can be off the centre when the whole set is balanced.
- For a dynamic body without `massFrame: "automatic"`, the mass-bearing colliders must keep their common centre of mass at the body origin. In 3-D their common axes must also be principal axes. If not, the function throws a `RangeError` and the world does not change.
- A body with `massFrame: "automatic"` accepts each layout. By default, the solver frame moves to the new centre of mass and the authored frame stays.
- The operation is atomic. If one descriptor is not valid, or the total does not pass the mass check, no collider is attached.
- `options.updateMass` is `true` by default. With `{ updateMass: false }`, the call attaches the colliders and does no mass work: the mass, the inertia and the automatic mass frame of the body stay, and there is no check of the total. The next collider edit that computes the mass of the body, or a call of `applyMassFromShapes`, uses all the mass-bearing colliders and does the check then. An unknown option field throws a `TypeError`, and so does an `updateMass` value that is not a boolean.
- Each descriptor has the fields of `addCollider`. `principalCompound` can compute balanced offsets.
- An empty list returns an empty array and changes nothing. A value that is not an array throws a `TypeError`.
- A new solid, enabled collider wakes the body.
- A body handle holds a slot index and a generation, but no world identity. A handle from another world can name an unrelated live body of `world`. The call then uses that body and does not throw. A handle that names no live body of `world` throws `RangeError: body handle <h> is not a live body in this world`.

### TypeScript signatures

```ts
function addColliders(world: World, body: BodyHandle, descriptors: readonly ColliderDescriptor[], options?: MassUpdateOptions): ColliderHandle[]
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, addColliders, applyMassFromShapes, createWorld, getBodyMassProperties, getCollider, getMass, principalCompound } from '@danielsimonjr/physjs';
```

### Basic Examples

A dumbbell from 2 squares of 1 kg at x = -1 m and x = 1 m. The mass is 2 kg.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic' });
const shape = { type: 'rectangle', halfExtents: [0.5, 0.5] };
const handles = addColliders(world, body, [
  { shape, density: 1, offset: [-1, 0] },
  { shape, density: 1, offset: [1, 0] },
]);
const mass = getMass(world, body);
assert.equal(handles.length, 2);
assert.equal(mass, 2);
console.log(handles.length, mass);
```
**Out[1]=**
```text
2 2
```

### Scope

`principalCompound` balances parts that are not centred. The body of 3 kg is then placed at `[2, 0]`.

**In[2]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const shape = { type: 'rectangle', halfExtents: [0.5, 0.5] };
const fit = principalCompound(world, [
  { shape, density: 1, offset: [0, 0] },
  { shape, density: 2, offset: [3, 0] },
]);
const body = addBody(world, { type: 'dynamic', position: fit.position, rotation: fit.rotation });
addColliders(world, body, fit.colliders);
const result = { position: fit.position.map((x) => Math.round(x * 1e9) / 1e9), mass: getMass(world, body) };
assert.deepEqual(result, { position: [2, 0], mass: 3 });
console.log(result);
```
**Out[2]=**
```text
{"position":[2,0],"mass":3}
```

### Properties and Relations

The moment of inertia follows the parallel axis theorem: 2 (1/6 + 1) = 2.333333 kg m^2.

**In[3]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic' });
const shape = { type: 'rectangle', halfExtents: [0.5, 0.5] };
addColliders(world, body, [-1, 1].map((x) => ({ shape, density: 1, offset: [x, 0] })));
const [moment] = getBodyMassProperties(world, body).principalInertia;
assert.ok(Math.abs(moment - 7 / 3) < 1e-12);
console.log(moment.toFixed(6));
```
**Out[3]=**
```text
2.333333
```

With `updateMass: false`, the explicit mass of 5 kg stays. `applyMassFromShapes` then computes 2 kg from the 2 colliders.

**In[4]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 5 });
const shape = { type: 'rectangle', halfExtents: [0.5, 0.5] };
const parts = [-1, 1].map((x) => ({ shape, density: 1, offset: [x, 0] }));
const handles = addColliders(world, body, parts, { updateMass: false });
const before = getMass(world, body);
applyMassFromShapes(world, body);
const after = getMass(world, body);
assert.equal(handles.length, 2);
assert.deepEqual([before, after], [5, 2]);
console.log([before, after]);
```
**Out[4]=**
```text
[5,2]
```

### Possible Issues

A set that is not balanced throws, and the number of colliders stays 0.

**In[5]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic' });
const shape = { type: 'circle', radius: 1 };
let threw = false;
try {
  addColliders(world, body, [
    { shape, density: 1 },
    { shape, density: 1, offset: [2, 0] },
  ]);
} catch (error) {
  threw = error instanceof RangeError;
}
const count = world.colliders.byHandle.size;
assert.equal(threw, true);
assert.equal(count, 0);
console.log(threw, count);
```
**Out[5]=**
```text
true 0
```

`updateMass: false` only delays the check. The set that is not balanced is attached, so the number of colliders is 2, and `applyMassFromShapes` throws.

**In[6]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic' });
const shape = { type: 'circle', radius: 1 };
addColliders(world, body, [{ shape, density: 1 }, { shape, density: 1, offset: [2, 0] }], { updateMass: false });
const count = world.colliders.byHandle.size;
let threw = false;
try {
  applyMassFromShapes(world, body);
} catch (error) {
  threw = error instanceof RangeError;
}
assert.equal(count, 2);
assert.equal(threw, true);
console.log(count, threw);
```
**Out[6]=**
```text
2 true
```

A body handle carries no world identity. With a handle from world `a`, the 2 colliders go to the unrelated first body of world `b`.

**In[7]:=**
```ts
const a = createWorld({ dims: 2, gravity: [0, 0] });
const b = createWorld({ dims: 2, gravity: [0, 0] });
const fromA = addBody(a, { type: 'static' });
const other = addBody(b, { type: 'static' });
const shape = { type: 'circle', radius: 1 };
const handles = addColliders(b, fromA, [{ shape, density: 1 }, { shape, density: 1 }]);
const owners = handles.map((h) => getCollider(b, h).body === other);
assert.deepEqual(owners, [true, true]);
console.log(owners);
```
**Out[7]=**
```text
[true,true]
```

## See Also

See [`addCollider`](addCollider.md) for one shape, [`principalCompound`](principalCompound.md) to balance the parts, [`removeColliders`](removeColliders.md) to remove a set, and [`addBody`](addBody.md).

[`addCollider`](addCollider.md) · [`principalCompound`](principalCompound.md) · [`removeColliders`](removeColliders.md) · [`addBody`](addBody.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/colliders.ts#L766`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/world/colliders.ts#L766)

<!-- END GENERATED -->
