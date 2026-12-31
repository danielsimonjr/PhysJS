[PhysJS Reference](../../index.md) / [World](index.md) / removeCollider

# removeCollider

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/colliders.ts:792`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/colliders.ts#L792)

**Usage**

```ts
removeCollider(world, handle)
```

`removeCollider(world, handle)` detaches one collider from its body, re-aggregates the body's compound mass picture first, and retires the collider's cached geometry; the handle is never reused.

## Import

```ts
import { removeCollider } from '@danielsimonjr/physjs';
```

## Details

- `removeCollider(world, handle)` is exactly `removeColliders(world, [handle])` on a one-element array and returns `undefined`. The edit is atomic: every check runs, and the mass remainder is re-aggregated and validated, before the store changes.
- The handle must be live in this world: anything else throws `RangeError: collider handle <h> is not live in this world`. A packed collider of a voxel grid throws `RangeError: edit the parent voxel grid instead of its packed collider` (edit the grid through its voxel API instead), and a chain segment throws `RangeError: remove the parent chain instead of its segment` (edit the chain instead).
- Removing a mass-bearing collider (mass in kg, derived from the geometry with density in kg/m^3) re-aggregates the body's compound before anything mutates. On a default (principal) body a remainder that breaks the origin-centre rule throws `RangeError: compound centre of mass must be the body origin; use addColliders or contributesMass: false` and in 3-D a remainder off the principal axes throws `RangeError: compound axes must be principal inertia axes; use contributesMass: false for explicit inertia`; the world is left unchanged. Removing the last mass-bearing collider of a dynamic body returns it to the Infinity mass placeholder; an earlier explicit mass is not restored, because attaching a mass-bearing collider replaced it.
- On a `massFrame: 'automatic'` body removing mass-bearing parts re-derives the standing pose; when no mass-bearing collider remains, the body returns to its authored position with the Infinity placeholder mass. A `contributesMass: false` collider contributes nothing on removal, so an explicit body mass survives untouched.
- Removal retires the collider's cached geometry: its stored contact impulses are cleared, its broad-phase proxies are dropped, and any cached manifold touching it is deleted, so queries such as `pointQuery` and `raycast` stop reporting it at once.
- A physical collider (enabled, not a sensor) wakes its body and the non-sensor bodies of every touching pair before deletion, so sleeping partners re-evaluate support on the next step; sensors and disabled colliders wake nobody.
- Handles are sequential integers minted from 1 and are never reused: removal does not decrement the counter, so a collider re-attached afterwards gets a fresh handle.
- `removeBody` drops all of a body's colliders implicitly, while `setColliderEnabled(world, handle, false)` is the reversible alternative: it keeps the record and its mass and only skips contacts and queries.

### TypeScript signatures

```ts
function removeCollider(world: World, handle: ColliderHandle): void
```

## Examples

Additional imports for these examples

```ts
import { addBody, addChain, addCollider, addColliders, addVoxelGrid, createWorld, getChainSegments, getCollider, getMass, getPosition, getVoxelColliders, pointQuery, removeBody, removeCollider, removeColliders, setColliderEnabled } from '@danielsimonjr/physjs';
```

### Basic Examples

Detach the colliders of a compound body one at a time and watch the mass re-aggregate.

**In[1]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 1, 1] });
const box = addCollider(world, body, { shape: { type: 'box', halfExtents: [1, 2, 3] }, density: 2 });
const ball = addCollider(world, body, { shape: { type: 'sphere', radius: 1 }, density: 1 });
console.log(getMass(world, body).toPrecision(6));
removeCollider(world, ball);
console.log([String(getCollider(world, ball)), getMass(world, body).toPrecision(6)].join(' '));
removeCollider(world, box);
console.log(String(getMass(world, body)));
```
**Out[1]=**
```text
100.189
undefined 96.0000
Infinity
```

Removing a `contributesMass: false` fixture leaves the explicit body mass and the remaining colliders untouched.

**In[2]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 3 });
const a = addCollider(world, body, { shape: { type: 'circle', radius: 0.5 }, density: 1, contributesMass: false, offset: [2, 0] });
const b = addCollider(world, body, { shape: { type: 'circle', radius: 0.5 }, density: 1, contributesMass: false, offset: [-2, 0] });
removeCollider(world, a);
console.log([getCollider(world, a) ?? 'gone', String(getMass(world, body)), String(pointQuery(world, [-2, 0]).length)].join(' '));
```
**Out[2]=**
```text
gone 3 1
```

### Scope

Handles are minted in sequence and never reused after removal.

**In[3]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
const h1 = addCollider(world, body, { shape: { type: 'circle', radius: 0.5 }, density: 1 });
removeCollider(world, h1);
const h2 = addCollider(world, body, { shape: { type: 'circle', radius: 1 }, density: 1 });
console.log([h1, h2].join(' '));
```
**Out[3]=**
```text
1 2
```

Queries stop reporting a collider as soon as it is removed.

**In[4]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const ground = addBody(world, { type: 'static' });
const h = addCollider(world, ground, { shape: { type: 'rectangle', halfExtents: [5, 0.5] }, density: 1 });
console.log(JSON.stringify(pointQuery(world, [0, 0])));
removeCollider(world, h);
console.log(JSON.stringify(pointQuery(world, [0, 0])));
```
**Out[4]=**
```text
[1]
[]
```

On a `massFrame: 'automatic'` body, removing the only mass-bearing collider restores the authored position and the Infinity placeholder mass.

**In[5]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', massFrame: 'automatic', position: [1, 2] });
const h = addCollider(world, body, { shape: { type: 'circle', radius: 1 }, density: 1, offset: [2, 0] });
console.log(getPosition(world, body).join(','));
removeCollider(world, h);
console.log([String(getMass(world, body)), getPosition(world, body).join(',')].join(' '));
```
**Out[5]=**
```text
3,2
Infinity 1,2
```

### Properties and Relations

`removeCollider` is the one-element form of `removeColliders`; both delete the record from the store.

**In[6]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const a = addBody(world, { type: 'static' });
const b = addBody(world, { type: 'static' });
const ha = addCollider(world, a, { shape: { type: 'rectangle', halfExtents: [1, 1] }, density: 1 });
const hb = addCollider(world, b, { shape: { type: 'rectangle', halfExtents: [1, 1] }, density: 1 });
removeCollider(world, ha);
removeColliders(world, [hb]);
console.log(JSON.stringify([getCollider(world, ha), getCollider(world, hb)]));
```
**Out[6]=**
```text
[null,null]
```

`removeBody` drops the body's colliders implicitly; no explicit `removeCollider` call is needed.

**In[7]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(world, { type: 'dynamic' });
const h = addCollider(world, body, { shape: { type: 'sphere', radius: 1 }, density: 1 });
removeBody(world, body);
console.log(getCollider(world, h) ?? 'gone');
```
**Out[7]=**
```text
gone
```

`setColliderEnabled(false)` keeps the record; `removeCollider` deletes it.

**In[8]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const ground = addBody(world, { type: 'static' });
const h = addCollider(world, ground, { shape: { type: 'rectangle', halfExtents: [2, 0.5] }, density: 1 });
setColliderEnabled(world, h, false);
console.log(getCollider(world, h) !== undefined);
removeCollider(world, h);
console.log(getCollider(world, h) ?? 'gone');
```
**Out[8]=**
```text
true
gone
```

### Possible Issues

A handle that is not live in this world throws before anything changes.

**In[9]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
try {
  removeCollider(world, 9999);
} catch (e) {
  console.log(e.name + ': ' + e.message);
}
```
**Out[9]=**
```text
RangeError: collider handle 9999 is not live in this world
```

On a default (principal) body removing one part of a balanced compound leaves an unbalanced remainder: the validation throws and the world stays unchanged.

**In[10]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(world, { type: 'dynamic' });
const parts = addColliders(world, body, [
  { shape: { type: 'sphere', radius: 1 }, density: 1, offset: [-3, 0, 0] },
  { shape: { type: 'sphere', radius: 1 }, density: 1, offset: [3, 0, 0] },
]);
try {
  removeCollider(world, parts[0]);
} catch (e) {
  console.log(e.name + ': ' + e.message);
}
console.log([getCollider(world, parts[0]) !== undefined, getMass(world, body).toPrecision(7)].join(' '));
```
**Out[10]=**
```text
RangeError: compound centre of mass must be the body origin; use addColliders or contributesMass: false
true 8.377580
```

A chain segment is owned by its chain and rejects direct removal.

**In[11]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const bob = addBody(world, { type: 'dynamic', mass: 1 });
const chain = addChain(world, bob, [[0, 2], [0, 1], [0, 0]]);
const segment = getChainSegments(world, chain)[0];
try {
  removeCollider(world, segment);
} catch (e) {
  console.log(e.name + ': ' + e.message);
}
```
**Out[11]=**
```text
RangeError: remove the parent chain instead of its segment
```

A packed voxel collider is owned by its voxel grid and rejects direct removal.

**In[12]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'static' });
const grid = addVoxelGrid(world, body, [[0, 0]], [1, 1]);
const packed = getVoxelColliders(world, grid)[0];
try {
  removeCollider(world, packed);
} catch (e) {
  console.log(e.name + ': ' + e.message);
}
```
**Out[12]=**
```text
RangeError: edit the parent voxel grid instead of its packed collider
```

## See Also

See [`removeColliders`](removeColliders.md) for the multi-handle form, [`addCollider`](addCollider.md) and [`addColliders`](addColliders.md) for attaching parts, [`setColliderEnabled`](setColliderEnabled.md) for the reversible exclusion that keeps mass, [`removeBody`](removeBody.md) for dropping a body and its colliders together, and [`addVoxelGrid`](addVoxelGrid.md) and [`addChain`](addChain.md) for owned colliders that reject direct removal.

[`removeColliders`](removeColliders.md) · [`addCollider`](addCollider.md) · [`addColliders`](addColliders.md) · [`setColliderEnabled`](setColliderEnabled.md) · [`removeBody`](removeBody.md) · [`addVoxelGrid`](addVoxelGrid.md) · [`addChain`](addChain.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/colliders.ts#L792`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/colliders.ts#L792)

<!-- END GENERATED -->
