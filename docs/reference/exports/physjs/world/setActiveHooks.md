[PhysJS Reference](../../index.md) / [World](index.md) / setActiveHooks

# setActiveHooks

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/colliders.ts:880`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/colliders.ts#L880)

**Usage**

```ts
setActiveHooks(world, handle, mask)
```

`setActiveHooks(world, handle, mask)` sets the pair-filter subscription mask of one collider — which `ActiveHooks` decision callbacks the collider's pairs are allowed to invoke during `step` — with `undefined` clearing the subscription.

## Import

```ts
import { setActiveHooks } from '@danielsimonjr/physjs';
```

## Details

- `mask` is a value of the `ActiveHooks` catalog: `NONE` (0), `FILTER_CONTACT_PAIRS` (1), `FILTER_INTERSECTION_PAIRS` (2), or `ALL` (3), combined with bitwise OR. A mask that is not an integer in 0..3 — including `NaN`, fractions and negatives — throws `RangeError` ('activeHooks contains an invalid mask').
- For a pair of solids, if either endpoint's mask has `FILTER_CONTACT_PAIRS` (the two masks OR together) and the step receives a `filterContactPair` callback, the callback runs before the narrowphase and its return decides the pair: `null` drops the pair entirely, `SolverFlags.EMPTY` keeps the contact for transition events but skips the solver, and `SolverFlags.COMPUTE_IMPULSE` uses the normal solver rules.
- A pair involving a sensor invokes only `filterIntersectionPair`, even when both bits are subscribed; the callback must return a boolean and `false` skips overlap detection, so no `sensorBegin` or `sensorEnd` events are produced for that pair.
- `undefined` deletes the stored mask, so the collider's pairs are unsubscribed and the pair-filter callbacks are not called for them. Subscription is opt-in: collider records default to no mask.
- A different mask wakes the collider's body and the bodies of existing touching partners, then clears this collider's cached contact impulses and manifolds, so every pair decision is reconsidered at the next step. A call with the current mask is a no-op: nothing is stored and no body is woken.
- A subscribed pair still resolves through the normal solver rules when the step is called without the `hooks` argument, because the fallback for an omitted callback is `SolverFlags.COMPUTE_IMPULSE`. Subscribed pairs consult the callback at every step, including steps that reuse a cached contact manifold.
- The numeric mask on the record is readable with `getCollider(world, handle).activeHooks`, and the same field can be seeded at construction through the `activeHooks` option of `addCollider` descriptors.
- Errors: a handle that is not live throws `RangeError` ('collider handle N is not live in this world'); the packed collider of a voxel grid rejects edits with `RangeError` ('edit the parent voxel grid instead of its packed collider'). At step time a badly shaped callback return throws `TypeError` (`filterContactPair` must return `null` or a `SolverFlags` value; `filterIntersectionPair` must return a boolean).

### TypeScript signatures

```ts
function setActiveHooks(world: World, handle: ColliderHandle, mask: number | undefined): void
```

## Examples

Additional imports for these examples

```ts
import { ActiveHooks, SolverFlags, addBody, addCollider, createWorld, drainEvents, getCollider, isSleeping, removeCollider, setActiveHooks, sleepBody, step } from '@danielsimonjr/physjs';
```

### Basic Examples

Without a subscription the hook is ignored; after subscribing the callback decides the pair, and a `null` decision drops it.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const left = addBody(world, { type: 'static' });
const right = addBody(world, { type: 'dynamic', position: [0.999, 0] });
const a = addCollider(world, left, { density: 1, shape: { type: 'circle', radius: 0.5 } });
const b = addCollider(world, right, { density: 1, shape: { type: 'circle', radius: 0.5 } });
let calls = 0;
step(world, 0.001, { filterContactPair: () => { calls++; return SolverFlags.COMPUTE_IMPULSE; } });
console.log(JSON.stringify(drainEvents(world).map((e) => e.type)), calls, world.solver.touching.size);
setActiveHooks(world, b, ActiveHooks.FILTER_CONTACT_PAIRS);
step(world, 0.001, { filterContactPair: () => { calls++; return null; } });
console.log(JSON.stringify(drainEvents(world).map((e) => e.type)), calls, world.solver.touching.size);
```
**Out[1]=**
```text
["contactBegin"] 0 1
["contactEnd"] 1 0
```

A `SolverFlags.EMPTY` decision keeps the contact for events without solver response: the pair still begins and counts as touching.

**In[2]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const left = addBody(world, { type: 'static' });
const right = addBody(world, { type: 'dynamic', position: [0.999, 0, 0] });
const a = addCollider(world, left, { density: 1, shape: { type: 'sphere', radius: 0.5 } });
const b = addCollider(world, right, { density: 1, shape: { type: 'sphere', radius: 0.5 } });
setActiveHooks(world, b, ActiveHooks.FILTER_CONTACT_PAIRS);
step(world, 0.001, { filterContactPair: () => SolverFlags.EMPTY });
console.log(JSON.stringify(drainEvents(world).map((e) => e.type)), world.solver.touching.size);
```
**Out[2]=**
```text
["contactBegin"] 1
```

### Scope

One subscribed endpoint is enough for the pair; clearing with `undefined` unsubscribes and the hook stops being called.

**In[3]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const left = addBody(world, { type: 'static' });
const right = addBody(world, { type: 'dynamic', position: [0.999, 0] });
addCollider(world, left, { density: 1, shape: { type: 'circle', radius: 0.5 } });
const b = addCollider(world, right, { density: 1, shape: { type: 'circle', radius: 0.5 } });
setActiveHooks(world, b, ActiveHooks.FILTER_CONTACT_PAIRS);
let calls = 0;
step(world, 0.001, { filterContactPair: () => { calls++; return SolverFlags.COMPUTE_IMPULSE; } });
console.log(calls, world.solver.touching.size);
setActiveHooks(world, b, undefined);
step(world, 0.001, { filterContactPair: () => { calls++; return SolverFlags.COMPUTE_IMPULSE; } });
console.log(calls);
```
**Out[3]=**
```text
1 1
1
```

A sensor pair consults the intersection filter only, even under `ActiveHooks.ALL`; a `false` return skips overlap detection, so no sensor events appear.

**In[4]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const left = addBody(world, { type: 'static' });
const right = addBody(world, { type: 'dynamic', position: [0.999, 0] });
const a = addCollider(world, left, { density: 1, shape: { type: 'circle', radius: 0.5 }, sensor: true });
const b = addCollider(world, right, { density: 1, shape: { type: 'circle', radius: 0.5 } });
setActiveHooks(world, a, ActiveHooks.ALL);
let contacts = 0, intersections = 0;
step(world, 0.001, {
  filterContactPair: () => { contacts++; return SolverFlags.COMPUTE_IMPULSE; },
  filterIntersectionPair: () => { intersections++; return false; },
});
console.log(contacts, intersections, JSON.stringify(drainEvents(world)));
```
**Out[4]=**
```text
0 1 []
```

### Properties and Relations

The mask is a plain number on the record: it can be seeded by the `addCollider` descriptor option, replaced here, and read back from `getCollider`.

**In[5]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic' });
const a = addCollider(world, body, {
  density: 1,
  shape: { type: 'circle', radius: 0.5 },
  activeHooks: ActiveHooks.FILTER_CONTACT_PAIRS,
});
console.log(getCollider(world, a).activeHooks);
setActiveHooks(world, a, ActiveHooks.ALL);
console.log(getCollider(world, a).activeHooks);
setActiveHooks(world, a, undefined);
console.log(getCollider(world, a).activeHooks);
```
**Out[5]=**
```text
1
3
undefined
```

Changing the mask wakes a sleeping body, while re-sending the current mask is a no-op that leaves it asleep.

**In[6]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
const col = addCollider(world, body, { density: 1, shape: { type: 'circle', radius: 0.5 } });
sleepBody(world, body);
setActiveHooks(world, col, ActiveHooks.ALL);
console.log(isSleeping(world, body));
sleepBody(world, body);
setActiveHooks(world, col, ActiveHooks.ALL);
console.log(isSleeping(world, body));
```
**Out[6]=**
```text
false
true
```

### Possible Issues

Only masks in 0..3 are accepted; negatives, values above `ALL`, fractions and NaN throw.

**In[7]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic' });
const col = addCollider(world, body, { density: 1, shape: { type: 'circle', radius: 0.5 } });
for (const mask of [-1, 4, 1.5, NaN]) {
  try {
    setActiveHooks(world, col, mask);
  } catch (e) {
    console.log(e.name + ': ' + e.message);
  }
}
```
**Out[7]=**
```text
RangeError: activeHooks contains an invalid mask
RangeError: activeHooks contains an invalid mask
RangeError: activeHooks contains an invalid mask
RangeError: activeHooks contains an invalid mask
```

Subscribing without passing callbacks to `step` changes nothing: the pair resolves with the normal solver rules.

**In[8]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const left = addBody(world, { type: 'static' });
const right = addBody(world, { type: 'dynamic', position: [0.999, 0] });
const a = addCollider(world, left, { density: 1, shape: { type: 'circle', radius: 0.5 } });
const b = addCollider(world, right, { density: 1, shape: { type: 'circle', radius: 0.5 } });
setActiveHooks(world, b, ActiveHooks.FILTER_CONTACT_PAIRS);
step(world, 0.001);
console.log(JSON.stringify(drainEvents(world).map((e) => e.type)), world.solver.touching.size);
```
**Out[8]=**
```text
["contactBegin"] 1
```

A removed or never-created handle is not live; the call names the handle and stores nothing.

**In[9]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic' });
const col = addCollider(world, body, { density: 1, shape: { type: 'circle', radius: 0.5 } });
removeCollider(world, col);
for (const stale of [col, 99]) {
  try {
    setActiveHooks(world, stale, ActiveHooks.ALL);
  } catch (e) {
    console.log(e.name + ': ' + e.message);
  }
}
```
**Out[9]=**
```text
RangeError: collider handle 1 is not live in this world
RangeError: collider handle 99 is not live in this world
```

## See Also

See [`setActiveEvents`](setActiveEvents.md) for the paired event-subscription setter, [`setActiveCollisionTypes`](setActiveCollisionTypes.md) for body-type pair admission, [`setSensor`](setSensor.md) for switching a collider to intersection pairs, and [`addCollider`](addCollider.md) for seeding the mask at construction.

[`setActiveEvents`](setActiveEvents.md) · [`setActiveCollisionTypes`](setActiveCollisionTypes.md) · [`setSensor`](setSensor.md) · [`addCollider`](addCollider.md) · [`getCollider`](getCollider.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/colliders.ts#L880`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/colliders.ts#L880)

<!-- END GENERATED -->
