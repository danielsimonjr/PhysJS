[PhysJS Reference](../../index.md) / [World](index.md) / hasChain

# hasChain

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/chains.ts:83`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/chains.ts#L83)

**Usage**

```ts
hasChain(world, handle)
```

`hasChain(world, handle)` reports whether a chain handle is live in a world: `true` only while a chain attached with that handle is still present, `false` once `removeChain` or `removeBody` has detached it or for any handle never attached.

## Import

```ts
import { hasChain } from '@danielsimonjr/physjs';
```

## Details

- The check is pure numeric membership in the world's chain registry (`world.colliders.chains.byHandle`); it never throws and never mutates world state.
- Returns `false` for a handle never attached, for a handle detached by `removeChain`, and for a chain whose owning body was removed with `removeBody`; the registry itself is left in place, so the query stays correct after any removal.
- The chain registry is created lazily by the first `addChain` in a world, so a world that never attached a chain answers `false` without allocating; the query is valid in `dims: 2` and `dims: 3` worlds alike.
- Contrast with the other chain reads and writes: `getChain` returns `undefined` for a stale handle, while `getChainSegments`, `getChainMaterial`, `setChainVertices`, `spliceChainVertices` and `removeChain` throw `RangeError: chain handle <n> is not live in this world`; `hasChain` is the guard that answers without throwing.
- The argument is not validated against the chain handle space: the test is membership by value, so a body or collider handle whose numeric value equals a live chain handle reports the chain's status rather than an error.

### TypeScript signatures

```ts
function hasChain(world: World, handle: ChainHandle): boolean
```

## Examples

Additional imports for these examples

```ts
import { addBody, addChain, chain2d, createWorld, getChain, getChainSegments, hasChain, removeBody, removeChain } from '@danielsimonjr/physjs';
```

### Basic Examples

An attached chain is live; arbitrary numbers and the registry of a second, chain-free world are not.

**In[1]:=**
```ts
const world = createWorld({ dims: 2 });
const frame = addBody(world, { type: 'static' });
const chain = addChain(world, frame, [[2, 0], [0, 0], [-2, 0]]);
console.log(hasChain(world, chain));
console.log(hasChain(world, 7), hasChain(world, 0));
const fresh = createWorld({ dims: 2 });
console.log(hasChain(fresh, chain));
```
**Out[1]=**
```text
true
false false
false
```

Detaching a chain makes its handle stale immediately, while the next attached chain gets a fresh handle from the monotonically increasing counter.

**In[2]:=**
```ts
const world = createWorld({ dims: 2 });
const frame = addBody(world, { type: 'static' });
const chain = addChain(world, frame, [[2, 0], [0, 0], [-2, 0]]);
removeChain(world, chain);
console.log(hasChain(world, chain));
const next = addChain(world, frame, [[4, 0], [0, 0], [-4, 0]]);
console.log(chain, next, hasChain(world, next));
```
**Out[2]=**
```text
false
1 2 true
```

### Scope

Liveness is per world: a 2D world's live chain is not live when the same numeric handle is queried against a 3D world that never attached a chain.

**In[3]:=**
```ts
const world = createWorld({ dims: 2 });
const frame = addBody(world, { type: 'static' });
const chain = addChain(world, frame, [[4, 0], [0, 0], [-4, 0]]);
console.log(hasChain(world, chain));
const space = createWorld({ dims: 3 });
addBody(space, { type: 'static' });
console.log(hasChain(space, chain));
```
**Out[3]=**
```text
true
false
```

### Properties and Relations

hasChain answers without throwing where the other reads diverge: getChain returns undefined for a stale handle and getChainSegments throws the stale-handle RangeError.

**In[4]:=**
```ts
const world = createWorld({ dims: 2 });
const frame = addBody(world, { type: 'static' });
const chain = addChain(world, frame, [[2, 0], [0, 0], [-2, 0]]);
removeChain(world, chain);
console.log(hasChain(world, chain), getChain(world, chain));
try {
  getChainSegments(world, chain);
} catch (e) {
  console.log(e.name + ': ' + e.message);
}
```
**Out[4]=**
```text
false undefined
RangeError: chain handle 1 is not live in this world
```

chain2d builds segment descriptors without attaching them, so no handle becomes live and hasChain stays false.

**In[5]:=**
```ts
const world = createWorld({ dims: 2 });
addBody(world, { type: 'static' });
const parts = chain2d([[2, 0], [0, 0], [-2, 0]]);
console.log(parts.length, hasChain(world, 1));
```
**Out[5]=**
```text
2 false
```

### Possible Issues

Removing the owning body detaches its chains too: every segment collider disappears and the handle reports false.

**In[6]:=**
```ts
const world = createWorld({ dims: 2 });
const b = addBody(world, { type: 'static' });
const chain = addChain(world, b, [[4, 0], [0, 0], [-4, 0]]);
const segment = getChainSegments(world, chain)[0];
removeBody(world, b);
console.log(hasChain(world, chain), hasChain(world, segment));
```
**Out[6]=**
```text
false false
```

The argument is tested by value only: segment colliders and chains allocate handles from separate counters over the same numbers, so a segment handle can coincide with the live chain handle and answer true, while a body handle of a different value answers false.

**In[7]:=**
```ts
const world = createWorld({ dims: 2 });
const frame = addBody(world, { type: 'static' });
const chain = addChain(world, frame, [[2, 0], [0, 0], [-2, 0]]);
const segment = getChainSegments(world, chain)[0];
console.log(chain, segment, frame);
console.log(hasChain(world, segment), hasChain(world, frame));
```
**Out[7]=**
```text
1 1 0
true false
```

## See Also

See [`addChain`](addChain.md) to attach a chain and obtain a live handle, [`getChain`](getChain.md) and [`getChainSegments`](getChainSegments.md) for reads that return `undefined` or throw on a stale handle, [`getBodyChains`](getBodyChains.md) to list a body's chains, and [`removeChain`](removeChain.md) to detach one.

[`addChain`](addChain.md) · [`getChain`](getChain.md) · [`getChainSegments`](getChainSegments.md) · [`getBodyChains`](getBodyChains.md) · [`removeChain`](removeChain.md) · [`removeBody`](removeBody.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/chains.ts#L83`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/chains.ts#L83)

<!-- END GENERATED -->
