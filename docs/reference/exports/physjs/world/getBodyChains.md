[PhysJS Reference](../../index.md) / [World](index.md) / getBodyChains

# getBodyChains

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/chains.ts:98`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/chains.ts#L98)

**Usage**

```ts
getBodyChains(world, body)
```

`getBodyChains(world, body)` lists the handles of the one-sided chains attached to a body, in the order they were attached.

## Import

```ts
import { getBodyChains } from '@danielsimonjr/physjs';
```

## Details

- `body` is a `BodyHandle`; the call verifies liveness first and throws `RangeError` (`body handle ... is stale or not from this world`) for a removed body or any non-live number.
- The scan reads the 2D chain store keys whose record satisfies `record.body === body`, so the result covers every chain created with `addChain` and nothing else.
- `ChainHandle` values start at 1 and increase with each `addChain` in a world; the returned array follows the store's insertion order, so entries are the attach order in ascending handle order.
- Returns `[]` for a live body with no chains. A `dims: 3` world never creates the `dims: 2` chain store, so the result there is always `[]`.
- `removeChain` drops an entry, and `removeBody` retires the body's handle, so the next read throws instead of listing stale chains.
- Internally `box-mass` walks this list to re-render a body's chain vertices and endpoint ghosts when a box re-frames its colliders, keeping chains welded to geometry.
- Read each entry with `getChain` / `getChainSegments`, resolve a segment's owner with `getParentChain`, and test a handle with `hasChain`.

### TypeScript signatures

```ts
function getBodyChains(world: World, body: BodyHandle): ChainHandle[]
```

## Examples

Additional imports for these examples

```ts
import { addBody, addChain, createWorld, getBodyChains, getChain, getChainSegments, getParentChain, hasChain, removeBody, removeChain } from '@danielsimonjr/physjs';
```

### Basic Examples

Two chains on one body list in attach order with ascending handles; the entries are the handles addChain returned.

**In[1]:=**
```ts
const world = createWorld({ dims: 2 });
const body = addBody(world, { type: 'static' });
const floor = addChain(world, body, [[4, 0], [0, 0], [-4, 0]]);
const block = addChain(world, body, [[3, 0], [2, 0]]);
const list = getBodyChains(world, body);
console.log(JSON.stringify(list), list.length, list[0] === floor, list[1] === block);
```
**Out[1]=**
```text
[1,2] 2 true true
```

Each body lists only its own chains: a live body with no chains gives an empty list.

**In[2]:=**
```ts
const world = createWorld({ dims: 2 });
const body = addBody(world, { type: 'static' });
const lone = addBody(world, { type: 'static' });
addChain(world, body, [[2, 0], [0, 0]]);
console.log(JSON.stringify(getBodyChains(world, body)), JSON.stringify(getBodyChains(world, lone)));
```
**Out[2]=**
```text
[1] []
```

### Scope

removeChain detaches one chain, and the queried list immediately reflects the removal while untouched chains keep their handles.

**In[3]:=**
```ts
const world = createWorld({ dims: 2 });
const body = addBody(world, { type: 'static' });
const first = addChain(world, body, [[2, 0], [0, 0]]);
const second = addChain(world, body, [[3, 0], [2, 0]]);
removeChain(world, first);
console.log(JSON.stringify(getBodyChains(world, body)), hasChain(world, first), hasChain(world, second));
```
**Out[3]=**
```text
[2] false true
```

Ownership is per body: a chain attached to another body never appears in the queried list.

**In[4]:=**
```ts
const world = createWorld({ dims: 2 });
const a = addBody(world, { type: 'static' });
const b = addBody(world, { type: 'static' });
const floor = addChain(world, a, [[4, 0], [0, 0], [-4, 0]]);
const wall = addChain(world, b, [[0, 0], [0, 2]]);
console.log(JSON.stringify(getBodyChains(world, a)), JSON.stringify(getBodyChains(world, b)));
```
**Out[4]=**
```text
[1] [2]
```

### Properties and Relations

Each entry resolves through getChain to a record whose body matches the query, and getParentChain on the record's segments answers the same owner.

**In[5]:=**
```ts
const world = createWorld({ dims: 2 });
const body = addBody(world, { type: 'static' });
const chain = addChain(world, body, [[2, 0], [0, 0], [-2, 0]]);
const [handle] = getBodyChains(world, body);
const record = getChain(world, handle);
console.log(handle === chain, record.body === body, JSON.stringify(record.handles), getParentChain(world, record.handles[0]) === chain);
```
**Out[5]=**
```text
true true [1,2] true
```

The list complements hasChain: every returned handle is live, and the count matches the number of addChain calls on that body.

**In[6]:=**
```ts
const world = createWorld({ dims: 2 });
const body = addBody(world, { type: 'static' });
addChain(world, body, [[2, 0], [0, 0]]);
addChain(world, body, [[3, 0], [2, 0]]);
const list = getBodyChains(world, body);
console.log(list.every((h) => hasChain(world, h)), list.length);
console.log(list.map((h) => getChain(world, h).body === body).join(' '));
```
**Out[6]=**
```text
true 2
true true
```

### Possible Issues

A non-live body number throws before the scan; nothing partial is written.

**In[7]:=**
```ts
const world = createWorld({ dims: 2 });
const owner = addBody(world, { type: 'static' });
addChain(world, owner, [[2, 0], [0, 0]]);
try {
  getBodyChains(world, 42);
} catch (e) {
  console.log(e.name + ': ' + e.message);
}
```
**Out[7]=**
```text
RangeError: body handle 42 is stale or not from this world
```

removeBody retires the body's handle, so a later read on the same number throws; a dims: 3 world has no chain store and always reports an empty list.

**In[8]:=**
```ts
const world = createWorld({ dims: 2 });
const body = addBody(world, { type: 'static' });
addChain(world, body, [[2, 0], [0, 0]]);
removeBody(world, body);
try {
  getBodyChains(world, body);
} catch (e) {
  console.log(e.name + ': ' + e.message);
}
const flat = createWorld({ dims: 3 });
const inert = addBody(flat, { type: 'static' });
console.log(getBodyChains(flat, inert).length);
```
**Out[8]=**
```text
RangeError: body handle 0 is stale or not from this world
0
```

## See Also

See [`addChain`](addChain.md) to attach a chain, [`getChain`](getChain.md) and [`getChainSegments`](getChainSegments.md) to read one, [`hasChain`](hasChain.md) to test a handle, [`getParentChain`](getParentChain.md) to resolve a segment's owner, and [`removeChain`](removeChain.md) to detach it.

[`addChain`](addChain.md) · [`getChain`](getChain.md) · [`getChainSegments`](getChainSegments.md) · [`hasChain`](hasChain.md) · [`getParentChain`](getParentChain.md) · [`removeChain`](removeChain.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/chains.ts#L98`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/chains.ts#L98)

<!-- END GENERATED -->
