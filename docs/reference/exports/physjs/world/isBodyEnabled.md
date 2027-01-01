[PhysJS Reference](../../index.md) / [World](index.md) / isBodyEnabled

# isBodyEnabled

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/bodies.ts:216`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/world/bodies.ts#L216)

**Usage**

```ts
isBodyEnabled(world, body)
```

`isBodyEnabled(world, body)` returns `false` when the body is paused by `setBodyEnabled` or by `enabled: false` in its descriptor, and `true` if not.

## Import

```ts
import { isBodyEnabled } from '@danielsimonjr/physjs';
```

## Details

- A disabled body does not move, does not collide, and is not found by scene queries. It keeps its colliders and its velocities.
- Sleep does not disable a body. A sleeping, enabled body still takes part in collision detection. A call of `setBodyEnabled` that changes the state wakes the body.
- The result is about the body only. A collider can be disabled separately with `setColliderEnabled`.
- A body handle holds a slot index and a generation, but no world identity. A handle from another world can name an unrelated live body of `world`. The call then uses that body and does not throw. A handle that names no live body of `world` throws a `RangeError`.

### TypeScript signatures

```ts
function isBodyEnabled(world: World, body: BodyHandle): boolean
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, createWorld, isBodyEnabled, isSleeping, setBodyEnabled, sleepBody } from '@danielsimonjr/physjs';
```

### Basic Examples

A new body is enabled.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
const enabled = isBodyEnabled(world, body);
assert.equal(enabled, true);
console.log(enabled);
```
**Out[1]=**
```text
true
```

### Scope

Pause the body and read the state.

**In[2]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
setBodyEnabled(world, body, false);
const enabled = isBodyEnabled(world, body);
assert.equal(enabled, false);
console.log(enabled);
```
**Out[2]=**
```text
false
```

### Properties and Relations

Sleep does not disable a body.

**In[3]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
sleepBody(world, body);
const states = { asleep: isSleeping(world, body), enabled: isBodyEnabled(world, body) };
assert.deepEqual(states, { asleep: true, enabled: true });
console.log(states);
```
**Out[3]=**
```text
{"asleep":true,"enabled":true}
```

### Possible Issues

A handle carries no world identity. The handle from world `a` reads the state of the unrelated, disabled body of world `b`.

**In[4]:=**
```ts
const a = createWorld({ dims: 2, gravity: [0, 0] });
const b = createWorld({ dims: 2, gravity: [0, 0] });
const fromA = addBody(a, { type: 'static' });
addBody(b, { type: 'static', enabled: false });
const states = [isBodyEnabled(a, fromA), isBodyEnabled(b, fromA)];
assert.deepEqual(states, [true, false]);
console.log(states);
```
**Out[4]=**
```text
[true,false]
```

## See Also

See [`setBodyEnabled`](setBodyEnabled.md) to change the state, [`isSleeping`](../dynamics/isSleeping.md) for sleep, and [`setColliderEnabled`](setColliderEnabled.md).

[`setBodyEnabled`](setBodyEnabled.md) · [`isSleeping`](../dynamics/isSleeping.md) · [`setColliderEnabled`](setColliderEnabled.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/bodies.ts#L216`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/world/bodies.ts#L216)

<!-- END GENERATED -->
