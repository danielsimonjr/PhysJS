[PhysJS Reference](../../index.md) / [Dynamics](index.md) / bodyHandles

# bodyHandles

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/dynamics/actions.ts:137`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/dynamics/actions.ts#L137)

**Usage**

```ts
bodyHandles(world)
```

`bodyHandles(world)` returns one handle for every live body in the world, in slot order, as a fresh array. Paused bodies stay listed; removed bodies drop out and their handles can never come back.

## Import

```ts
import { bodyHandles } from '@danielsimonjr/physjs';
```

## Details

- A handle packs one body slot index and the slot's generation counter into the safe integer `generation * 2^24 + slot`. A fresh world has generation 0 for every slot, so the first bodies list as 0, 1, 2, ... and one world holds at most 2^24 bodies.
- The list covers every live allocation of any type: static, kinematic and dynamic. A paused body (created with `enabled: false` or paused with `setBodyEnabled`) keeps its slot and stays listed even though `step` skips it.
- Released slots are skipped. `removeBody` clears the slot's alive flag and bumps its generation, so the removed handle vanishes from the list and stops resolving in every function that takes a handle (`RangeError: body handle N is stale or not from this world`).
- Freed slots are reused last-in first-out. A body added into a reused slot keeps the slot's position in the list but carries a new generation-tagged handle, so the list order is ascending slot index, not strict creation order after removals.
- Each call scans slots 0 up to the high-water mark `world.bodies.size` and allocates a new array, so the result is a snapshot, never a live view, and comparing two calls with `===` gives false.
- Related: `bodyCount` returns `bodyHandles(world).length` without allocating the list; `hasBody` tests one handle; `explode` and the per-step move-event report scan this list internally.

### TypeScript signatures

```ts
function bodyHandles(world: World): BodyHandle[]
```

## Examples

Additional imports for these examples

```ts
import { addBody, bodyCount, bodyHandles, createWorld, getLinearVelocity, hasBody, isBodyEnabled, removeBody, setBodyEnabled, step } from '@danielsimonjr/physjs';
```

### Basic Examples

List the handles of three bodies of different types in a new world.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
addBody(world, { type: 'static' });
addBody(world, { type: 'dynamic', mass: 1 });
addBody(world, { type: 'kinematic-velocity', linearVelocity: [1, 0] });
console.log(JSON.stringify(bodyHandles(world)));
```
**Out[1]=**
```text
[0,1,2]
```

The list length matches bodyCount and the store's live count.

**In[2]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
for (let i = 0; i < 4; i++) addBody(world, { type: 'dynamic', mass: 1 });
console.log(JSON.stringify([bodyHandles(world).length, bodyCount(world), world.bodies.live]));
```
**Out[2]=**
```text
[4,4,4]
```

### Scope

Handles stay valid across steps, and each call returns a fresh snapshot array.

**In[3]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const a = addBody(world, { type: 'dynamic', mass: 1 });
const b = addBody(world, { type: 'static' });
step(world, 0.1);
console.log(JSON.stringify([a, b, bodyHandles(world), bodyHandles(world) === bodyHandles(world)]));
```
**Out[3]=**
```text
[0,1,[0,1],false]
```

A paused body keeps its slot and stays listed even though step skips it.

**In[4]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const paused = addBody(world, { type: 'dynamic', mass: 1 });
setBodyEnabled(world, paused, false);
console.log(JSON.stringify([bodyHandles(world).length, isBodyEnabled(world, paused)]));
```
**Out[4]=**
```text
[1,false]
```

### Properties and Relations

A handle is generation * 2^24 + slot: a body added into a freed slot keeps the slot's position but gets a new generation-tagged handle.

**In[5]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const a = addBody(world, { type: 'dynamic', mass: 1 });
addBody(world, { type: 'dynamic', mass: 1 });
removeBody(world, a);
const b = addBody(world, { type: 'static' });
console.log(JSON.stringify(bodyHandles(world)));
console.log(b === 2 ** 24 + 0);
```
**Out[5]=**
```text
[16777216,1]
true
```

Every handle the list holds resolves in hasBody; a removed handle holds in neither.

**In[6]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const a = addBody(world, { type: 'dynamic', mass: 1 });
addBody(world, { type: 'dynamic', mass: 1 });
removeBody(world, a);
console.log(JSON.stringify(bodyHandles(world).every((h) => hasBody(world, h))));
```
**Out[6]=**
```text
true
```

### Possible Issues

A removed body drops out of the list and its handle goes stale.

**In[7]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const a = addBody(world, { type: 'dynamic', mass: 1 });
removeBody(world, a);
console.log(JSON.stringify(bodyHandles(world)));
try {
  getLinearVelocity(world, a);
} catch (e) {
  console.log(e.name + ': ' + e.message);
}
```
**Out[7]=**
```text
[]
RangeError: body handle 0 is stale or not from this world
```

The list order is slot order, so a mid-slot removal leaves a gap rather than renumbering the later bodies.

**In[8]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
addBody(world, { type: 'dynamic', mass: 1 });
const b = addBody(world, { type: 'dynamic', mass: 1 });
addBody(world, { type: 'dynamic', mass: 1 });
removeBody(world, b);
console.log(JSON.stringify(bodyHandles(world)));
```
**Out[8]=**
```text
[0,2]
```

## See Also

See [`bodyCount`](bodyCount.md) for the count without allocating a list, [`removeBody`](removeBody.md) for how handles go stale, [`hasBody`](hasBody.md) to test one handle, and [`addBody`](addBody.md) for which handles are minted.

[`bodyCount`](../world/bodyCount.md) · [`removeBody`](../world/removeBody.md) · [`hasBody`](../world/hasBody.md) · [`addBody`](../world/addBody.md)

## Reference

- [Public API index](../../../API.md)
- [Dynamics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/dynamics/actions.ts#L137`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/dynamics/actions.ts#L137)

<!-- END GENERATED -->
