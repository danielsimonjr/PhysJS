[PhysJS Reference](../../index.md) / [World](index.md) / getCollider

# getCollider

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/colliders.ts:938`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/colliders.ts#L938)

**Usage**

```ts
getCollider(world, handle)
```

`getCollider(world, handle)` returns the live stored `ColliderRecord` for a collider handle, or `undefined` when the handle is not live; it never throws and never validates the input.

## Import

```ts
import { getCollider } from '@danielsimonjr/physjs';
```

## Details

- The lookup is a direct `Map.get` on `world.colliders.byHandle`. Every stored collider, whatever its origin, lives in this map: solids attached by `addCollider`/`addColliders`, packed solids owned by a sparse voxel grid (their records carry a `voxel` field, and edits must go through the parent grid), and `parentChain` segments of an attached chain (edits must go through the chain). Records for all three are returned unchanged.
- The record is the store's own object, not a copy. Editing functions (`setDensity`, `setSensor`, `setColliderEnabled`, `setColliderShape`, and the rest) never mutate it in place: they validate the edit and then store a fresh record under the same handle, so a record fetched earlier silently stops matching the world. Re-fetch after any edit.
- Core fields: `body` (owning `BodyHandle`), `shape` (validated plain-array copy of the shape), `density` (kg/m^3), `mass` (kg, from MathTS `massProperties`), `inertia` (diagonal kg m^2 about the body origin) and the optional `offset` (body-relative metres, always a 3-vector) and `rotation` (body-relative unit quaternion, wxyz). Optional geometry flags include `contributesMass`, `sensor`, `massModel`, `massOverride`, `centroidOffset`, `crossInertia` (upper off-diagonal entries of the inertia about the body origin) and `fixInternalEdges`. Material rules and interaction settings (`activeCollisionTypes`, `activeEvents`, `activeHooks`, `collisionGroups`, `solverGroups`, `contactSkin`) carry through unchanged from the descriptor.
- `undefined` covers every non-live handle in one bucket: a handle that was never minted, a handle after `removeCollider`, and every handle of a body after `removeBody` (which detaches the body's colliders, packed grids and chains). A rejected `addCollider` mints no handle, so `getCollider` also reads `undefined` there.
- Disabled colliders stay in the store with their mass: after `setColliderEnabled(world, handle, false)` the record still reads back, with `enabled: false`, until re-enabled. A `sensor` set with `addCollider` reads back as `sensor: true`.
- getCollider is the same lookup the library's own readers use, with the error branch removed: internal mutators re-fetch through a check that throws `RangeError: collider handle <n> is not live in this world` for exactly the handles getCollider answers `undefined` for. Use the getter when absence is an expected branch, and test its result before dereferencing.
- Handles are sequential integers minted from 1 and never reused after `removeCollider`, so an `undefined` result means that exact handle is not live now and will never come back.

### TypeScript signatures

```ts
function getCollider(world: World, handle: ColliderHandle): ColliderRecord | undefined
```

## Examples

Additional imports for these examples

```ts
import { addBody, addCollider, createWorld, getCollider, getColliderPose, getMass, removeBody, removeCollider, setColliderEnabled, setSensor } from '@danielsimonjr/physjs';
```

### Basic Examples

Read the stored record back: the owning body, the validated shape copy and the geometry-derived mass.

**In[1]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(world, { type: 'dynamic' });
addCollider(world, body, { shape: { type: 'sphere', radius: 0.5 }, density: 2 });
const record = getCollider(world, 1);
console.log([record.body, record.shape.type, record.mass.toPrecision(6)].join(' '));
```
**Out[1]=**
```text
0 sphere 1.04720
```

A handle that is not live reads `undefined` and nothing is thrown.

**In[2]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
console.log(String(getCollider(world, 1)));
```
**Out[2]=**
```text
undefined
```

### Properties and Relations

Edits replace the stored record object: a record fetched before an edit is a snapshot and does not update.

**In[3]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 5 });
const handle = addCollider(world, body, { shape: { type: 'sphere', radius: 1 }, density: 1, sensor: true, contributesMass: false });
console.log(String(getCollider(world, handle).sensor));
setSensor(world, handle, false);
const snapshot = getCollider(world, handle);
setSensor(world, handle, true);
console.log([String(snapshot.sensor), String(getCollider(world, handle).sensor)].join(' '));
```
**Out[3]=**
```text
true
false true
```

A disabled collider stays in the store with its mass and reads back with `enabled: false`.

**In[4]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(world, { type: 'dynamic' });
const handle = addCollider(world, body, { shape: { type: 'sphere', radius: 0.5 }, density: 2 });
setColliderEnabled(world, handle, false);
const record = getCollider(world, handle);
console.log([String(record.enabled), record.mass.toPrecision(6)].join(' '));
```
**Out[4]=**
```text
false 1.04720
```

getCollider is the internal lookup with the error branch removed: what reads `undefined` here makes a mutator throw.

**In[5]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
console.log(String(getCollider(world, 3)));
try {
  setColliderEnabled(world, 3, false);
} catch (e) {
  console.log(e.name + ': ' + e.message);
}
```
**Out[5]=**
```text
undefined
RangeError: collider handle 3 is not live in this world
```

### Scope

In a 2-D world the stored `offset` is still a 3-vector, padded with a zero z component.

**In[6]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const mover = addBody(world, { type: 'kinematic-velocity' });
const handle = addCollider(world, mover, { shape: { type: 'circle', radius: 0.5 }, density: 1, offset: [2, 3] });
const pose = getColliderPose(world, handle);
console.log([String(getMass(world, mover)), pose.position.join(','), getCollider(world, handle).offset.join(',')].join(' '));
```
**Out[6]=**
```text
Infinity 2,3 2,3,0
```

`removeCollider` deletes the record, so the handle reads `undefined` afterwards.

**In[7]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
const handle = addCollider(world, body, { shape: { type: 'sphere', radius: 0.5 }, density: 1 });
removeCollider(world, handle);
console.log(String(getCollider(world, handle)));
```
**Out[7]=**
```text
undefined
```

`removeBody` detaches every collider of the body, packed grids and chains included, so all of its handles read `undefined`.

**In[8]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
const handle = addCollider(world, body, { shape: { type: 'sphere', radius: 0.5 }, density: 1 });
removeBody(world, body);
console.log(String(getCollider(world, handle)));
```
**Out[8]=**
```text
undefined
```

### Possible Issues

getCollider accepts any input and answers `undefined`; only the handle actually minted will ever read back.

**In[9]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
console.log([String(getCollider(world, 0)), String(getCollider(world, -1)), String(getCollider(world, 2))].join(' '));
```
**Out[9]=**
```text
undefined undefined undefined
```

A rejected `addCollider` mints no handle, so nothing reads back and no record leaks into the store.

**In[10]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
try {
  addCollider(world, body, { shape: { type: 'sphere', radius: 0 }, density: 1 });
} catch (e) {
  console.log(e.name + ': ' + e.message);
}
console.log(String(getCollider(world, 1)));
```
**Out[10]=**
```text
RangeError: sphere.radius must be a finite number > 0; got 0
undefined
```

Handles are never reused: after a removal the next collider takes the next integer, so a stale handle stays permanently dead.

**In[11]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
const a = addCollider(world, body, { shape: { type: 'sphere', radius: 0.5 }, density: 1 });
removeCollider(world, a);
const b = addCollider(world, body, { shape: { type: 'sphere', radius: 0.5 }, density: 1 });
console.log([String(getCollider(world, a)), a, b].join(' '));
```
**Out[11]=**
```text
undefined 1 2
```

## See Also

See [`addCollider`](addCollider.md) and [`addColliders`](addColliders.md) for what goes into the record, [`removeCollider`](removeCollider.md) and [`removeBody`](removeBody.md) for what empties it, [`setColliderEnabled`](setColliderEnabled.md) and [`setSensor`](setSensor.md) for flags visible in the record, and [`getColliderPose`](getColliderPose.md) and [`getColliderPlacement`](getColliderPlacement.md) for derived pose reads.

[`addCollider`](addCollider.md) · [`addColliders`](addColliders.md) · [`removeCollider`](removeCollider.md) · [`removeBody`](removeBody.md) · [`setColliderEnabled`](setColliderEnabled.md) · [`setSensor`](setSensor.md) · [`getColliderPose`](getColliderPose.md) · [`getColliderPlacement`](getColliderPlacement.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/colliders.ts#L938`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/colliders.ts#L938)

<!-- END GENERATED -->
