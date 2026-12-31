[PhysJS Reference](../../index.md) / [World](index.md) / bodyCount

# bodyCount

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/bodies.ts:236`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/bodies.ts#L236)

**Usage**

```ts
bodyCount(world)
```

`bodyCount(world)` returns the number of live bodies in the world: every body slot allocated by `addBody` (or by soft-body creation, which allocates its particles as bodies) that has not been released by `removeBody`.

## Import

```ts
import { bodyCount } from '@danielsimonjr/physjs';
```

## Details

- The count is maintained incrementally on the body store: each slot allocation increments `world.bodies.live` and each release decrements it, so the call is O(1) and never walks the store.
- It counts every live body regardless of type or state: `static`, `kinematic-position`, `kinematic-velocity` and `dynamic` bodies, and disabled (paused) and sleeping bodies, all count. A body disabled with `setBodyEnabled` stays live until `removeBody`.
- A fresh world reports 0. Adds are atomic: a descriptor that fails validation allocates no slot, so a rejected `addBody` leaves the count unchanged.
- `bodyCount(world) === bodyHandles(world).length` holds at every point in a world's life; the two views agree because both read the store's live-slot bookkeeping.
- Removing a body decrements the count immediately (before any `step`), and every handle to that body, including copies, becomes stale. A later `addBody` reuses the freed slot, but counts as a new body; the new handle carries the bumped generation, so the old handle still does not resolve.
- One world holds at most `MAX_BODIES` = 2^24 bodies: slot allocation past the cap throws `RangeError: a world holds at most ${MAX_BODIES} bodies` inside `addBody`, so the count can never exceed 2^24.

### TypeScript signatures

```ts
function bodyCount(world: World): number
```

## Examples

Additional imports for these examples

```ts
import { addBody, bodyCount, bodyHandles, createWorld, hasBody, isBodyEnabled, removeBody, setBodyEnabled } from '@danielsimonjr/physjs';
```

### Basic Examples

A fresh world reports 0, and each successful `addBody` raises the count by one.

**In[1]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
console.log(String(bodyCount(world)));
const a = addBody(world, { type: 'dynamic', mass: 1 });
const b = addBody(world, { type: 'static' });
console.log(JSON.stringify([bodyCount(world), a, b]));
```
**Out[1]=**
```text
0
[2,0,1]
```

`removeBody` lowers the count immediately; the removed handle no longer resolves while the other body stays live.

**In[2]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const a = addBody(world, { type: 'dynamic', mass: 1 });
const b = addBody(world, { type: 'dynamic', mass: 1 });
removeBody(world, a);
console.log(JSON.stringify([bodyCount(world), bodyHandles(world).length, hasBody(world, a), hasBody(world, b)]));
```
**Out[2]=**
```text
[1,1,false,true]
```

### Scope

A body disabled with `setBodyEnabled` stays live: it is still counted, still listed by `bodyHandles`, and `isBodyEnabled` reports false.

**In[3]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const h = addBody(world, { type: 'dynamic', mass: 1 });
setBodyEnabled(world, h, false);
console.log(JSON.stringify([bodyCount(world), bodyHandles(world).length, isBodyEnabled(world, h)]));
```
**Out[3]=**
```text
[1,1,false]
```

The count is dimension-independent: a 2-D world tracks its bodies the same way as a 3-D one.

**In[4]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
addBody(world, { type: 'dynamic', mass: 1, position: [1, 2] });
addBody(world, { type: 'static' });
console.log(String(bodyCount(world)));
```
**Out[4]=**
```text
2
```

### Properties and Relations

`bodyCount` always agrees with `bodyHandles().length`; re-adding after a removal fills the freed slot again, with a new generation-tagged handle.

**In[5]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const a = addBody(world, { type: 'dynamic', mass: 1 });
removeBody(world, a);
const again = addBody(world, { type: 'dynamic', mass: 1 });
console.log(JSON.stringify([bodyCount(world), bodyHandles(world), again, hasBody(world, a)]));
```
**Out[5]=**
```text
[1,[16777216],16777216,false]
```

Each world keeps its own count: bodies added to one world never change another world's count.

**In[6]:=**
```ts
const w1 = createWorld({ dims: 3, gravity: [0, 0, 0] });
const w2 = createWorld({ dims: 3, gravity: [0, 0, 0] });
addBody(w1, { type: 'dynamic', mass: 1 });
addBody(w1, { type: 'dynamic', mass: 1 });
console.log(JSON.stringify([bodyCount(w1), bodyCount(w2)]));
```
**Out[6]=**
```text
[2,0]
```

### Possible Issues

Validation is atomic: a descriptor that fails its checks allocates no slot, so the count stays where it was.

**In[7]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
try {
  addBody(world, { type: 'dynamic', mass: 0 });
} catch (e) {
  console.log(e.name + ': ' + e.message);
}
console.log(String(bodyCount(world)));
```
**Out[7]=**
```text
RangeError: mass must be a finite number > 0; got 0
0
```

After a removal the old handle is stale: a second `removeBody` throws, and the count neither drops below zero nor changes.

**In[8]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const h = addBody(world, { type: 'dynamic', mass: 1 });
removeBody(world, h);
try {
  removeBody(world, h);
} catch (e) {
  console.log(e.name + ': ' + e.message);
}
console.log(String(bodyCount(world)));
```
**Out[8]=**
```text
RangeError: body handle 0 is stale or not from this world
0
```

## See Also

See [`addBody`](addBody.md) for what raises the count, [`removeBody`](removeBody.md) for what lowers it, [`bodyHandles`](bodyHandles.md) for the matching handle list, [`hasBody`](hasBody.md) for one handle's liveness, and [`setBodyEnabled`](setBodyEnabled.md) for pausing a body without changing the count.

[`addBody`](addBody.md) · [`removeBody`](removeBody.md) · [`bodyHandles`](../dynamics/bodyHandles.md) · [`hasBody`](hasBody.md) · [`setBodyEnabled`](setBodyEnabled.md) · [`createWorld`](createWorld.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/bodies.ts#L236`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/bodies.ts#L236)

<!-- END GENERATED -->
