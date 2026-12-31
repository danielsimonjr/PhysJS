[PhysJS Reference](../../index.md) / [World](index.md) / hasBody

# hasBody

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/bodies.ts:231`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/bodies.ts#L231)

**Usage**

```ts
hasBody(world, handle)
```

`hasBody(world, handle)` returns whether `handle` names a live body of `world`: `true` when the handle resolves to an allocated, not-yet-released slot of this world's body store, and `false` otherwise.

## Import

```ts
import { hasBody } from '@danielsimonjr/physjs';
```

## Details

- A handle packs a slot index and the slot's generation into one safe integer, `generation * 2^24 + slotIndex`. `hasBody` returns `true` only when the slot index is inside the body store, `alive[index]` is 1, and the handle's generation equals the slot's current generation; any mismatch makes the handle stale and returns `false`.
- It never throws. Numbers that were never live handles of this world — negative, fractional, non-safe-integer, `NaN`, or any number whose slot index is outside the store, including numbers beyond `MAX_BODIES` = 2^24 — return `false`, unlike the other body accessors (`getBodyType`, `getPosition`, `removeBody`), which throw a `RangeError` on the same inputs.
- Handles are world-local: the body store owns its generation counters, so the same number can be live in one world and stale in another. A handle is only meaningful together with the world it came from.
- A body disabled with `setBodyEnabled` is still live: `hasBody` reports `true`. Only `removeBody` retires a handle — it bumps the slot's generation, so the handle, and every copy of it, stop resolving immediately, before any `step`.
- A later `addBody` reuses the freed slot at the bumped generation, so the old handle keeps resolving to `false`; the new handle carries the new generation and resolves to `true`.
- Relations: `bodyCount(world)` is the number of live bodies, `bodyHandles(world)` lists their handles, and `hasBody` is the O(1) point check those views imply. Every accessor that takes a handle performs the same slot resolution internally and throws `RangeError: body handle <n> is stale or not from this world` exactly when `hasBody` would return `false`.

### TypeScript signatures

```ts
function hasBody(world: World, handle: BodyHandle): boolean
```

## Examples

Additional imports for these examples

```ts
import { addBody, bodyCount, bodyHandles, createWorld, getBodyType, getPosition, hasBody, removeBody, setBodyEnabled } from '@danielsimonjr/physjs';
```

### Basic Examples

A fresh world has no live handles; adding a body makes its handle live.

**In[1]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
console.log(String(hasBody(world, 0)));
const h = addBody(world, { type: 'dynamic', mass: 1 });
console.log(String(hasBody(world, h)));
console.log(String(hasBody(world, 1)));
```
**Out[1]=**
```text
false
true
false
```

`removeBody` retires the handle at once, and every other live handle keeps resolving.

**In[2]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const a = addBody(world, { type: 'dynamic', mass: 1 });
const b = addBody(world, { type: 'dynamic', mass: 1 });
removeBody(world, a);
console.log(JSON.stringify([hasBody(world, a), hasBody(world, b)]));
```
**Out[2]=**
```text
[false,true]
```

### Scope

A body disabled with `setBodyEnabled` stays live: `hasBody` still reports `true`.

**In[3]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const h = addBody(world, { type: 'dynamic', mass: 1 });
setBodyEnabled(world, h, false);
console.log(String(hasBody(world, h)));
```
**Out[3]=**
```text
true
```

Staleness survives slot reuse: the freed slot returns at the bumped generation under a new handle.

**In[4]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const a = addBody(world, { type: 'dynamic', mass: 1 });
removeBody(world, a);
const b = addBody(world, { type: 'dynamic', mass: 1 });
console.log(JSON.stringify([a, b, hasBody(world, a), hasBody(world, b)]));
```
**Out[4]=**
```text
[0,16777216,false,true]
```

### Properties and Relations

`hasBody` is the accessor gate: the accessors that take a handle throw `RangeError` exactly where `hasBody` returns `false`.

**In[5]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const a = addBody(world, { type: 'dynamic', mass: 1 });
const b = addBody(world, { type: 'dynamic', mass: 1 });
removeBody(world, a);
try {
  getBodyType(world, a);
} catch (e) {
  console.log(e.name + ' while hasBody: ' + hasBody(world, a));
}
console.log(getBodyType(world, b) + ' while hasBody: ' + hasBody(world, b));
```
**Out[5]=**
```text
RangeError while hasBody: false
dynamic while hasBody: true
```

`bodyCount` and `bodyHandles` agree with `hasBody`: every listed handle is live, and the count is their number.

**In[6]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
addBody(world, { type: 'dynamic', mass: 1 });
addBody(world, { type: 'dynamic', mass: 1 });
console.log(JSON.stringify([bodyCount(world), bodyHandles(world).every((h) => hasBody(world, h))]));
```
**Out[6]=**
```text
[2,true]
```

### Possible Issues

`hasBody` returns a boolean and never throws; handles are world-local, so a live handle of one world is `false` in another, and numbers that were never handles are `false` everywhere.

**In[7]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const h = addBody(world, { type: 'dynamic', mass: 1 });
const other = createWorld({ dims: 3, gravity: [0, 0, 0] });
console.log(JSON.stringify([hasBody(world, h), hasBody(other, h), hasBody(world, 12345), hasBody(world, 1.5), hasBody(world, NaN)]));
```
**Out[7]=**
```text
[true,false,false,false,false]
```

`hasBody` returning `false` means the accessors and `removeBody` will throw `RangeError`; guard a second removal with `hasBody` instead of removing a stale handle again.

**In[8]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const h = addBody(world, { type: 'dynamic', mass: 1 });
removeBody(world, h);
console.log(String(hasBody(world, h)));
try {
  removeBody(world, h);
} catch (e) {
  console.log(e.name + ': ' + e.message);
}
```
**Out[8]=**
```text
false
RangeError: body handle 0 is stale or not from this world
```

## See Also

See [`addBody`](addBody.md) for what makes a handle live, [`removeBody`](removeBody.md) for what retires it, [`bodyHandles`](bodyHandles.md) for every live handle, [`bodyCount`](bodyCount.md) for how many there are, and [`setBodyEnabled`](setBodyEnabled.md) for the disabled state that `hasBody` still counts as live.

[`addBody`](addBody.md) · [`removeBody`](removeBody.md) · [`bodyHandles`](../dynamics/bodyHandles.md) · [`bodyCount`](bodyCount.md) · [`setBodyEnabled`](setBodyEnabled.md) · [`getBodyType`](getBodyType.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/bodies.ts#L231`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/bodies.ts#L231)

<!-- END GENERATED -->
