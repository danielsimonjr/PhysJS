[PhysJS Reference](../../index.md) / [World](index.md) / setBodyEnabled

# setBodyEnabled

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/bodies.ts:222`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/world/bodies.ts#L222)

**Usage**

```ts
setBodyEnabled(world, body, enabled)
```

`setBodyEnabled(world, body, enabled)` pauses or resumes one body. A paused body keeps its colliders, joints, velocities and handle.

## Import

```ts
import { setBodyEnabled } from '@danielsimonjr/physjs';
```

## Details

- A paused body does not move, has no contacts, and is not found by scene queries.
- After the body is enabled again, it continues with the velocities that it had.
- One-step loads that were applied before or during the pause stay, and act in the first step after the body is enabled.
- The body wakes on each change. The bodies that touch it, and enabled bodies that are joined to it, also wake.
- A call with the current state does nothing. A value that is not a boolean throws a `TypeError`.
- A body handle holds a slot index and a generation, but no world identity. A handle from another world can name an unrelated live body of `world`. The call then uses that body and does not throw. A handle that names no live body of `world` throws a `RangeError`.

### TypeScript signatures

```ts
function setBodyEnabled(world: World, body: BodyHandle, enabled: boolean): void
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, addCollider, applyForce, createWorld, getLinearVelocity, getPosition, isBodyEnabled, raycast, setBodyEnabled, step } from '@danielsimonjr/physjs';
```

### Basic Examples

A paused body with 2 m/s does not move. After it resumes, it moves 2 m in 1 s.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1, linearVelocity: [2, 0] });
setBodyEnabled(world, body, false);
step(world, 1);
const paused = getPosition(world, body)[0];
setBodyEnabled(world, body, true);
step(world, 1);
const resumed = getPosition(world, body)[0];
assert.deepEqual([paused, resumed], [0, 2]);
console.log([paused, resumed]);
```
**Out[1]=**
```text
[0,2]
```

### Scope

A ray does not hit the collider of a paused body.

**In[2]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'static', position: [5, 0] });
addCollider(world, body, { shape: { type: 'circle', radius: 1 }, density: 1 });
setBodyEnabled(world, body, false);
const hit = raycast(world, [0, 0], [1, 0]);
assert.equal(hit, undefined);
console.log(hit === undefined);
```
**Out[2]=**
```text
true
```

### Properties and Relations

The velocity stays 2 m/s during the pause.

**In[3]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1, linearVelocity: [2, 0] });
setBodyEnabled(world, body, false);
step(world, 1);
const v = getLinearVelocity(world, body);
assert.deepEqual(v, [2, 0]);
console.log(v);
```
**Out[3]=**
```text
[2,0]
```

### Possible Issues

A force that was applied during the pause acts after it. The speed becomes 5 m/s.

**In[4]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1, enabled: false });
applyForce(world, body, [5, 0]);
step(world, 1);
setBodyEnabled(world, body, true);
step(world, 1);
const v = getLinearVelocity(world, body);
assert.deepEqual(v, [5, 0]);
console.log(v);
```
**Out[4]=**
```text
[5,0]
```

A handle carries no world identity. The handle from world `a` pauses the unrelated first body of world `b`.

**In[5]:=**
```ts
const a = createWorld({ dims: 2, gravity: [0, 0] });
const b = createWorld({ dims: 2, gravity: [0, 0] });
const fromA = addBody(a, { type: 'static' });
const other = addBody(b, { type: 'static' });
setBodyEnabled(b, fromA, false);
const states = [isBodyEnabled(a, fromA), isBodyEnabled(b, other)];
assert.deepEqual(states, [true, false]);
console.log(states);
```
**Out[5]=**
```text
[true,false]
```

## See Also

See [`isBodyEnabled`](isBodyEnabled.md), [`sleepBody`](sleepBody.md) for sleep, [`setColliderEnabled`](setColliderEnabled.md) for one collider, and [`removeBody`](removeBody.md).

[`isBodyEnabled`](isBodyEnabled.md) · [`sleepBody`](sleepBody.md) · [`setColliderEnabled`](setColliderEnabled.md) · [`removeBody`](removeBody.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/bodies.ts#L222`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/world/bodies.ts#L222)

<!-- END GENERATED -->
