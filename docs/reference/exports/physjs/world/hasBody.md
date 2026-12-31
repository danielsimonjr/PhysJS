[PhysJS Reference](../../index.md) / [World](index.md) / hasBody

# hasBody

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/bodies.ts:231`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/bodies.ts#L231)

**Usage**

```ts
hasBody(world, handle)
```

`hasBody(world, handle)` returns `true` when `handle` names a live body of `world`, and `false` if not.

## Import

```ts
import { hasBody } from '@danielsimonjr/physjs';
```

## Details

- The function does not throw. A negative number, a fraction, `NaN` or a stale handle gives `false`.
- A disabled body and a sleeping body are live, so the result is `true`.
- The generation in the handle makes the result `false` after a removal, also when a new body uses the same slot.
- A handle holds no world identity. The function returns `true` for a handle from another world when `world` has a live body with the same slot and generation.

### TypeScript signatures

```ts
function hasBody(world: World, handle: BodyHandle): boolean
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, createWorld, hasBody, isBodyEnabled, removeBody } from '@danielsimonjr/physjs';
```

### Basic Examples

Test a live body.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'static' });
const live = hasBody(world, body);
assert.equal(live, true);
console.log(live);
```
**Out[1]=**
```text
true
```

### Scope

A stale handle gives `false`, also after a new body uses the slot.

**In[2]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const old = addBody(world, { type: 'static' });
removeBody(world, old);
const next = addBody(world, { type: 'static' });
const result = [hasBody(world, old), hasBody(world, next)];
assert.deepEqual(result, [false, true]);
console.log(result);
```
**Out[2]=**
```text
[false,true]
```

### Properties and Relations

A disabled body is still live.

**In[3]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1, enabled: false });
const result = [hasBody(world, body), isBodyEnabled(world, body)];
assert.deepEqual(result, [true, false]);
console.log(result);
```
**Out[3]=**
```text
[true,false]
```

### Possible Issues

The function cannot tell to which world a handle belongs. The handle 0 from world `a` gives `true` in world `b`.

**In[4]:=**
```ts
const a = createWorld({ dims: 2, gravity: [0, 0] });
const b = createWorld({ dims: 2, gravity: [0, 0] });
const fromA = addBody(a, { type: 'static' });
addBody(b, { type: 'static' });
const live = hasBody(b, fromA);
assert.equal(fromA, 0);
assert.equal(live, true);
console.log(fromA, live);
```
**Out[4]=**
```text
0 true
```

## See Also

See [`bodyHandles`](../dynamics/bodyHandles.md) for all live handles, [`bodyCount`](bodyCount.md), [`addBody`](addBody.md) and [`removeBody`](removeBody.md).

[`bodyHandles`](../dynamics/bodyHandles.md) · [`bodyCount`](bodyCount.md) · [`addBody`](addBody.md) · [`removeBody`](removeBody.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/bodies.ts#L231`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/bodies.ts#L231)

<!-- END GENERATED -->
