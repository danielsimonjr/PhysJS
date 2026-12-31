[PhysJS Reference](../../index.md) / [World](index.md) / removeBody

# removeBody

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/bodies.ts:209`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/bodies.ts#L209)

**Usage**

```ts
removeBody(world, handle)
```

`removeBody(world, handle)` deletes a live body and every registry entry stored under its handle, then releases the body's slot and bumps its generation so the handle — and every copy of it — stops resolving at once.

## Import

```ts
import { removeBody } from '@danielsimonjr/physjs';
```

## Details

- `requireSlot` runs first: a handle that is not a live body of this world (never issued, negative, fractional, already removed, or issued by another world) throws `RangeError: body handle <handle> is stale or not from this world` before anything is touched.
- After the checks, `releaseSlot` clears the slot's `alive` mark, drops `bodyCount` by one and bumps the slot's generation, so `hasBody` returns `false` and every accessor, setter, second `removeBody` and solver lookup through the stale handle throws the same `RangeError`.
- Everything registered under the body handle is deleted: the paused entry written by `setBodyEnabled(world, handle, false)`, the automatic mass frame of `massFrame: 'automatic'`, kinematic targets and their motion history, axis locks, `setAdditionalMass` additions, `setPersistentLoad` entries, per-body solver options (CCD flags and soft-CCD prediction) and fresh-contact marks.
- `removeBodyColliders` detaches every collider of the body, including the colliders a voxel grid owns and the segments of a collider chain; the old collider handles go stale and `getCollider` returns `undefined` for them.
- `removeBodyJoints` deletes every joint with the body as `bodyA` or `bodyB`; the old joint handles go stale and `getJoint` returns `undefined` for them.
- Voxel topology is repaired on the way out: voxel grids owned by other bodies drop the removed body's grids from their `neighbors` lists, so the surviving grids stay consistent.
- The freed slot goes on the store's free list and is handed out first by the next `addBody` (last freed, first reused). `addBody` rewrites every field of a reused slot from its descriptor, so the replacement body carries no leftover velocity or mass state. Its handle is `generation * 2^24 + slot` with the bumped generation, so it never equals an earlier handle of the same slot.
- Reusing a slot never restores the removed registries: colliders, joints, targets and loads match bodies by generation-tagged handle, not by slot number. A replacement body starts from empty registries (zero additional mass, zero persistent load).

### TypeScript signatures

```ts
function removeBody(world: World, handle: BodyHandle): void
```

## Examples

Additional imports for these examples

```ts
import { addBody, addCollider, addJoint, bodyCount, createWorld, getAdditionalMass, getBodyType, getCollider, getJoint, getLinearVelocity, getMass, getPersistentLoad, getPosition, hasBody, isBodyEnabled, removeBody, setAdditionalMass, setBodyEnabled, setLinearVelocity, setPersistentLoad } from '@danielsimonjr/physjs';
```

### Basic Examples

Remove one of two bodies: the count drops by one and only the removed handle stops resolving.

**In[1]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const a = addBody(world, { type: 'static', position: [1, 0, 0] });
const b = addBody(world, { type: 'dynamic', mass: 1, position: [2, 0, 0] });
console.log(JSON.stringify([bodyCount(world), hasBody(world, a), hasBody(world, b)]));
removeBody(world, b);
console.log(JSON.stringify([bodyCount(world), hasBody(world, a), hasBody(world, b)]));
```
**Out[1]=**
```text
[2,true,true]
[1,true,false]
```

The body's colliders and joints are deleted with it; their handles stop resolving too.

**In[2]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const a = addBody(world, { type: 'dynamic', position: [0, 0, 0] });
const collider = addCollider(world, a, { shape: { type: 'sphere', radius: 0.2 }, density: 1000 });
const b = addBody(world, { type: 'dynamic', position: [1, 0, 0] });
addCollider(world, b, { shape: { type: 'sphere', radius: 0.2 }, density: 1000 });
const j = addJoint(world, { type: 'fixed', bodyA: a, bodyB: b, anchorA: [0.5, 0, 0] });
console.log(JSON.stringify([getCollider(world, collider) !== undefined, getJoint(world, j) !== undefined]));
removeBody(world, a);
console.log(JSON.stringify([getCollider(world, collider) !== undefined, getJoint(world, j) !== undefined, bodyCount(world)]));
```
**Out[2]=**
```text
[true,true]
[false,false,1]
```

### Scope

In a 2-D world removal works identically: the body is gone and reads through its handle throw.

**In[3]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const h = addBody(world, { type: 'dynamic', mass: 1, position: [3, 1] });
removeBody(world, h);
console.log(JSON.stringify([bodyCount(world), hasBody(world, h)]));
try {
  getPosition(world, h);
} catch (e) {
  console.log(e.name + ': ' + e.message);
}
```
**Out[3]=**
```text
[0,false]
RangeError: body handle 0 is stale or not from this world
```

A freed slot is reused by the next `addBody` with a new generation: its handle is `generation * 2^24 + slot`, never an earlier handle of that slot.

**In[4]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const a = addBody(world, { type: 'static' });
const b = addBody(world, { type: 'static' });
const c = addBody(world, { type: 'static' });
removeBody(world, b);
const d = addBody(world, { type: 'static' });
console.log(JSON.stringify([a, b, c, d]));
```
**Out[4]=**
```text
[0,1,2,16777217]
```

### Properties and Relations

`addBody` rewrites every field of a recycled slot, so the replacement carries no leftover state.

**In[5]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const a = addBody(world, { type: 'dynamic', mass: 1, linearVelocity: [1, 2, 3] });
removeBody(world, a);
const b = addBody(world, { type: 'dynamic', mass: 1 });
console.log(JSON.stringify([b === a, getLinearVelocity(world, b), bodyCount(world)]));
```
**Out[5]=**
```text
[false,[0,0,0],1]
```

Handle-keyed registries are deleted with the body; a replacement body starts with zero additional mass and a zero persistent load.

**In[6]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const a = addBody(world, { type: 'dynamic', mass: 2 });
addCollider(world, a, { shape: { type: 'sphere', radius: 1 }, density: 1 });
setAdditionalMass(world, a, 5);
setPersistentLoad(world, a, { force: [0, 1, 0] });
removeBody(world, a);
const b = addBody(world, { type: 'dynamic', mass: 2 });
console.log(JSON.stringify([getAdditionalMass(world, b), getPersistentLoad(world, b).force]));
```
**Out[6]=**
```text
[0,[0,0,0]]
```

Pausing with `setBodyEnabled` keeps the body, its handles and its registries; `removeBody` is the destructive counterpart.

**In[7]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const a = addBody(world, { type: 'dynamic', mass: 1 });
setBodyEnabled(world, a, false);
console.log(JSON.stringify([bodyCount(world), hasBody(world, a), isBodyEnabled(world, a)]));
setBodyEnabled(world, a, true);
console.log(JSON.stringify([bodyCount(world), hasBody(world, a), getMass(world, a)]));
```
**Out[7]=**
```text
[1,true,false]
[1,true,1]
```

### Possible Issues

Every access through a stale handle throws — including a second `removeBody`. Only `hasBody` returns `false` instead of throwing.

**In[8]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const h = addBody(world, { type: 'dynamic', mass: 1 });
removeBody(world, h);
const attempt = (action) => {
  try {
    action();
  } catch (e) {
    console.log(e.name + ': ' + e.message);
  }
};
attempt(() => removeBody(world, h));
attempt(() => getPosition(world, h));
attempt(() => getBodyType(world, h));
attempt(() => setLinearVelocity(world, h, [1, 0, 0]));
```
**Out[8]=**
```text
RangeError: body handle 0 is stale or not from this world
RangeError: body handle 0 is stale or not from this world
RangeError: body handle 0 is stale or not from this world
RangeError: body handle 0 is stale or not from this world
```

Slot recycling never restores the removed registries: a replacement body with the recycled slot does not bring back the deleted joint.

**In[9]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const a = addBody(world, { type: 'dynamic', position: [0, 0, 0] });
addCollider(world, a, { shape: { type: 'sphere', radius: 0.2 }, density: 1000 });
const b = addBody(world, { type: 'dynamic', position: [1, 0, 0] });
addCollider(world, b, { shape: { type: 'sphere', radius: 0.2 }, density: 1000 });
const j = addJoint(world, { type: 'fixed', bodyA: a, bodyB: b, anchorA: [0.5, 0, 0] });
removeBody(world, b);
const replacement = addBody(world, { type: 'dynamic', mass: 1 });
console.log(JSON.stringify([replacement === b, hasBody(world, b), getJoint(world, j) !== undefined]));
```
**Out[9]=**
```text
[false,false,false]
```

## See Also

See [`addBody`](addBody.md) for the slot allocation and handle packing `removeBody` undoes, [`setBodyEnabled`](setBodyEnabled.md) for pausing a body without destroying its colliders, joints or motion, [`getJoint`](getJoint.md) for the joint registry a removal clears, and [`hasBody`](hasBody.md) and [`bodyCount`](bodyCount.md) for checking what is live.

[`addBody`](addBody.md) · [`setBodyEnabled`](setBodyEnabled.md) · [`addCollider`](addCollider.md) · [`addJoint`](../joints/addJoint.md) · [`getJoint`](../joints/getJoint.md) · [`getAdditionalMass`](getAdditionalMass.md) · [`getPersistentLoad`](../dynamics/getPersistentLoad.md) · [`hasBody`](hasBody.md) · [`bodyCount`](bodyCount.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/bodies.ts#L209`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/bodies.ts#L209)

<!-- END GENERATED -->
