[PhysJS Reference](../../index.md) / [World](index.md) / removeChain

# removeChain

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/chains.ts:301`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/chains.ts#L301)

**Usage**

```ts
removeChain(world, handle)
```

`removeChain(world, handle)` detaches the chain named by `handle`: every `segment2d` collider the chain owns is removed from the world and the chain record is deleted, while the body's other colliders and chains stay untouched.

## Import

```ts
import { removeChain } from '@danielsimonjr/physjs';
```

## Details

- The detach spans both stores at once: `commitChainSegments` is called with the chain's own collider handles and an empty replacement list, and the record is deleted from the world's chain store, so `hasChain` returns `false`, `getChain` returns `undefined`, and `getChainSegments` throws `RangeError: chain handle ... is not live in this world` afterwards.
- Removal is scoped by ownership: only colliders on the chain's body whose `parentChain` equals `handle` are deleted; other chains attached to the same body and unrelated colliders keep their handles and contacts. The function returns `void`.
- Contacts that involve the removed segments are destroyed and the dependent bodies wake; `contactEnd` events for each destroyed manifold drain on the step after the removal.
- Handles are never reused: neither the chain counter (`chains.next`) nor the collider counter (`colliders.next`) is rewound, so a later `addChain` on the same body returns a higher chain handle than the removed one and its segments receive higher collider handles than the removed segments. A removal and re-add sequence replays deterministically under `snapshot` / `restore`.
- Liveness in the world's chain store is the only check: a stale, foreign or already-removed handle throws `RangeError: chain handle ... is not live in this world`. The handle carries no runtime type information, so a live handle of a different chain removes that chain instead.
- When the chain's body is removed with `removeBody`, its chains are removed with it; calling `removeChain` on one of those handles afterwards throws the same `RangeError`.
- No topology conditions apply before the detach: open chains, closed loops, `box2d` corner policies, endpoint ghosts and per-segment material patches are all removed, and the per-segment settings are discarded with the colliders.

### TypeScript signatures

```ts
function removeChain(world: World, handle: ChainHandle): void
```

## Examples

Additional imports for these examples

```ts
import { addBody, addChain, addCollider, createWorld, drainEvents, getBodyChains, getChain, getChainSegments, getCollider, getParentChain, getPosition, hasChain, removeBody, removeChain, step } from '@danielsimonjr/physjs';
```

### Basic Examples

Removing a chain deletes its record and all of its segment colliders while the other chains on the same body and on a second body stay live, and a second removal throws.

**In[1]:=**
```ts
const world = createWorld({ dims: 2 });
const frame = addBody(world, { type: 'static' });
const other = addBody(world, { type: 'static' });
const chain = addChain(world, frame, [[2, 0], [0, 0], [-2, 0]]);
const second = addChain(world, frame, [[4, 0], [2, 0]]);
addChain(world, other, [[2, 0], [-2, 0]]);
const segments = getChainSegments(world, chain);
console.log(JSON.stringify(segments), JSON.stringify(getBodyChains(world, frame)));
removeChain(world, chain);
console.log(hasChain(world, chain), getChain(world, chain));
console.log(JSON.stringify(getBodyChains(world, frame)), JSON.stringify(segments.map((h) => getCollider(world, h))));
console.log(hasChain(world, second), JSON.stringify(getBodyChains(world, other)));
try {
  removeChain(world, chain);
} catch (e) {
  console.log(e.name + ': ' + e.message);
}
```
**Out[1]=**
```text
[1,2] [1,2]
false undefined
[2] [null,null]
true [3]
RangeError: chain handle 1 is not live in this world
```

A ball overlapping one segment builds one contact manifold; after removal the manifold is destroyed and a contactEnd event drains on the next step.

**In[2]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const frame = addBody(world, { type: 'static' });
const ball = addBody(world, { type: 'dynamic', position: [0, 0.2] });
addCollider(world, ball, { shape: { type: 'circle', radius: 0.25 }, density: 1 });
const chain = addChain(world, frame, [[2, 0], [-2, 0]]);
step(world, 0.001);
console.log(drainEvents(world).filter((e) => e.type === 'contactBegin').length);
removeChain(world, chain);
step(world, 0.001);
console.log(JSON.stringify(drainEvents(world).map((e) => e.type)));
```
**Out[2]=**
```text
1
["contactEnd"]
```

### Scope

Only the named chain stops colliding: a ball that rested on a surviving chain stays supported while a ball whose support was removed falls through.

**In[3]:=**
```ts
const world = createWorld({ dims: 2 });
const frame = addBody(world, { type: 'static' });
const kept = addChain(world, frame, [[2, 0], [0, 0]]);
const broken = addChain(world, frame, [[4, 0], [2, 0]]);
const drops = [1, 3].map((x) => {
  const b = addBody(world, { type: 'dynamic', position: [x, 1] });
  addCollider(world, b, { shape: { type: 'circle', radius: 0.25 }, density: 1 });
  return b;
});
for (let i = 0; i < 60; i++) step(world, 1 / 60);
console.log(getPosition(world, drops[0])[1] > 0.2, getPosition(world, drops[1])[1] > 0.2);
removeChain(world, broken);
for (let i = 0; i < 120; i++) step(world, 1 / 60);
console.log(getPosition(world, drops[0])[1] > -0.9, getPosition(world, drops[1])[1] < -1);
```
**Out[3]=**
```text
true true
true true
```

### Properties and Relations

Handles are never reused: after removal the next addChain on the same body returns a higher chain handle and its segments receive higher collider handles than the removed ones.

**In[4]:=**
```ts
const world = createWorld({ dims: 2 });
const frame = addBody(world, { type: 'static' });
const chain = addChain(world, frame, [[2, 0], [-2, 0]]);
const segments = getChainSegments(world, chain);
removeChain(world, chain);
const fresh = addChain(world, frame, [[2, 0], [-2, 0]]);
console.log(chain, fresh, fresh > chain);
const freshSegments = getChainSegments(world, fresh);
console.log(JSON.stringify(freshSegments), freshSegments[0] > Math.max(...segments));
console.log(hasChain(world, chain), getParentChain(world, freshSegments[0]));
```
**Out[4]=**
```text
1 2 true
[2] true
false 2
```

### Possible Issues

A removed handle, a stale segment collider handle and the handle of a chain whose body was removed all throw the same RangeError.

**In[5]:=**
```ts
const world = createWorld({ dims: 2 });
const frame = addBody(world, { type: 'static' });
const chain = addChain(world, frame, [[2, 0], [0, 0], [-2, 0]]);
const segments = getChainSegments(world, chain);
removeChain(world, chain);
const attempt = (handle) => {
  try {
    removeChain(world, handle);
  } catch (e) {
    console.log(e.name + ': ' + e.message);
  }
};
attempt(chain);
attempt(segments[1]);
removeBody(world, frame);
attempt(chain);
```
**Out[5]=**
```text
RangeError: chain handle 1 is not live in this world
RangeError: chain handle 2 is not live in this world
RangeError: chain handle 1 is not live in this world
```

## See Also

See [`addChain`](addChain.md) to attach a chain, [`hasChain`](hasChain.md) and [`getChain`](getChain.md) to read its liveness and record, [`getBodyChains`](getBodyChains.md) to list the chains of a body, [`removeBody`](removeBody.md) for the body-wide removal that takes the chains with it, and [`drainEvents`](drainEvents.md) for the `contactEnd` events that follow a detachment.

[`addChain`](addChain.md) · [`hasChain`](hasChain.md) · [`getChain`](getChain.md) · [`getChainSegments`](getChainSegments.md) · [`getBodyChains`](getBodyChains.md) · [`removeBody`](removeBody.md) · [`drainEvents`](drainEvents.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/chains.ts#L301`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/chains.ts#L301)

<!-- END GENERATED -->
