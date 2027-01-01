[PhysJS Reference](../../index.md) / [World](index.md) / hasChain

# hasChain

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/chains.ts:89`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/world/chains.ts#L89)

**Usage**

```ts
hasChain(world, handle)
```

`hasChain(world, handle)` returns `true` when `handle` names a live chain of `world`, and `false` if not.

## Import

```ts
import { hasChain } from '@danielsimonjr/physjs';
```

## Details

- The function does not throw. It returns `false` for a world without chains.
- The result becomes `false` after `removeChain`, and after the removal of the body that owns the chain.
- A removed handle is not used again, because the counter only increases. `restore` sets the counter back to the saved value.
- A chain handle and a collider handle are different counters. A collider handle can be equal to a live chain handle by chance.
- A chain handle holds no world identity. The function returns `true` for a handle from another world when `world` has a live chain with the same number.

### TypeScript signatures

```ts
function hasChain(world: World, handle: ChainHandle): boolean
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, addChain, createWorld, hasChain, removeBody, removeChain } from '@danielsimonjr/physjs';
```

### Basic Examples

Test a new chain.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const ground = addBody(world, { type: 'static' });
const chain = addChain(world, ground, [[4, 0], [2, 0], [0, 0], [-2, 0]]);
const live = hasChain(world, chain);
assert.equal(live, true);
console.log(live);
```
**Out[1]=**
```text
true
```

### Scope

The result is `false` after the removal of the chain.

**In[2]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const ground = addBody(world, { type: 'static' });
const chain = addChain(world, ground, [[4, 0], [2, 0], [0, 0], [-2, 0]]);
removeChain(world, chain);
const live = hasChain(world, chain);
assert.equal(live, false);
console.log(live);
```
**Out[2]=**
```text
false
```

### Properties and Relations

The removal of the owner body also removes the chain.

**In[3]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const ground = addBody(world, { type: 'static' });
const chain = addChain(world, ground, [[4, 0], [2, 0], [0, 0], [-2, 0]]);
removeBody(world, ground);
const live = hasChain(world, chain);
assert.equal(live, false);
console.log(live);
```
**Out[3]=**
```text
false
```

### Possible Issues

A handle from world `a` gives `true` in world `b`, because `b` has a live chain with the same number 1.

**In[4]:=**
```ts
const a = createWorld({ dims: 2, gravity: [0, 0] });
const b = createWorld({ dims: 2, gravity: [0, 0] });
const ha = addChain(a, addBody(a, { type: 'static' }), [[1, 0], [0, 0]]);
const hb = addChain(b, addBody(b, { type: 'static' }), [[3, 0], [2, 0], [0, 0]]);
const live = hasChain(b, ha);
assert.equal(ha, 1);
assert.equal(live, true);
console.log(ha, live);
```
**Out[4]=**
```text
1 true
```

## See Also

See [`getChain`](getChain.md) for the topology, [`addChain`](addChain.md) and [`removeChain`](removeChain.md).

[`getChain`](getChain.md) · [`addChain`](addChain.md) · [`removeChain`](removeChain.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/chains.ts#L89`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/world/chains.ts#L89)

<!-- END GENERATED -->
