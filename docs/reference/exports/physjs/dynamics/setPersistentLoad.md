[PhysJS Reference](../../index.md) / [Dynamics](index.md) / setPersistentLoad

# setPersistentLoad

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/dynamics/persistent-loads.ts:80`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/dynamics/persistent-loads.ts#L80)

**Usage**

```ts
setPersistentLoad(world, body, load, wake?)
```

`setPersistentLoad(world, body, load, wake?)` replaces the persistent force and torque of a dynamic body. Each later `step` applies them while the body is enabled and awake, until they change.

## Import

```ts
import { setPersistentLoad } from '@danielsimonjr/physjs';
```

## Details

- `load` has the optional fields `force` (N), `torque` (N m) and `point` (a world point, m). A missing force or torque becomes zero, so the call replaces both.
- The force acts at the centre of mass. The load is held in world coordinates: it does not turn with the body. Each step that moves the body adds it to gravity and to the one-step loads. A weak load can let the body fall asleep, because the sleep test reads only the speeds. The load then stops acting until the body wakes.
- With `point`, the moment `(point - centre) x force` is computed once, at the call, and stored as torque. A later move or turn of the body does not change it.
- A 2-D world uses `[fx, fy]`, `[tz]` and `[x, y]`. A 3-D world uses 3 components for each field.
- A load of all zeros removes the stored entry.
- `wake` is `true` by default and wakes a sleeping body. With `false`, a sleeping body stays asleep, and the load acts after the body wakes. A disabled body keeps the load, and `step` does not apply it until the body is enabled.
- The load ends when it is replaced, cleared, or when the body is removed or changes to another type.
- A body that is not dynamic throws a `RangeError` (`expected dynamic body`). An unknown field, a `point` without a `force`, or a `wake` value that is not a boolean throws a `TypeError`. A total that is not finite throws a `RangeError` (`persistent load overflow`). The stored load does not change in these cases.
- A body handle holds a slot index and a generation, but no world identity. A handle from another world can name an unrelated live body of `world`. The call then uses that body and does not throw. A handle that names no live body of `world` throws a `RangeError`.

### TypeScript signatures

```ts
function setPersistentLoad(world: World, body: BodyHandle, load: PersistentLoad, wake?: boolean): void
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, applyForce, createWorld, getLinearVelocity, getPersistentLoad, setPersistentLoad, sleepBody, step, wakeBody } from '@danielsimonjr/physjs';
```

### Basic Examples

A force of 2 N on 1 kg acts in each step. After 3 steps of 1 s the speed is 6 m/s.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
setPersistentLoad(world, body, { force: [2, 0] });
for (let i = 0; i < 3; i++) step(world, 1);
const v = getLinearVelocity(world, body);
assert.deepEqual(v, [6, 0]);
console.log(v);
```
**Out[1]=**
```text
[6,0]
```

### Scope

A force of 1 N at a point 2 m from the centre is stored with a torque of 2 N m.

**In[2]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
setPersistentLoad(world, body, { force: [0, 1], point: [2, 0] });
const load = getPersistentLoad(world, body);
assert.deepEqual(load, { force: [0, 1], torque: [2] });
console.log(load);
```
**Out[2]=**
```text
{"force":[0,1],"torque":[2]}
```

### Properties and Relations

The call replaces both parts. A new torque of 5 N m sets the force to zero.

**In[3]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
setPersistentLoad(world, body, { force: [3, 0] });
setPersistentLoad(world, body, { torque: [5] });
const load = getPersistentLoad(world, body);
assert.deepEqual(load, { force: [0, 0], torque: [5] });
console.log(load);
```
**Out[3]=**
```text
{"force":[0,0],"torque":[5]}
```

A one-step force of 1 N adds to the persistent force of 1 N in the first step only. The speeds are 2 m/s and 3 m/s.

**In[4]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
setPersistentLoad(world, body, { force: [1, 0] });
applyForce(world, body, [1, 0]);
step(world, 1);
const first = getLinearVelocity(world, body)[0];
step(world, 1);
const second = getLinearVelocity(world, body)[0];
assert.deepEqual([first, second], [2, 3]);
console.log([first, second]);
```
**Out[4]=**
```text
[2,3]
```

### Possible Issues

With `wake` false, a sleeping body does not move until it wakes. The speed is 0 m/s and then 1 m/s.

**In[5]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
sleepBody(world, body);
setPersistentLoad(world, body, { force: [1, 0] }, false);
step(world, 1);
const asleep = getLinearVelocity(world, body)[0];
wakeBody(world, body);
step(world, 1);
const awake = getLinearVelocity(world, body)[0];
assert.deepEqual([asleep, awake], [0, 1]);
console.log([asleep, awake]);
```
**Out[5]=**
```text
[0,1]
```

A handle carries no world identity. A handle from world `a` loads the unrelated first body of world `b` with 9 N.

**In[6]:=**
```ts
const a = createWorld({ dims: 2 });
const b = createWorld({ dims: 2 });
const fromA = addBody(a, { type: 'dynamic', mass: 1 });
const other = addBody(b, { type: 'dynamic', mass: 1 });
setPersistentLoad(b, fromA, { force: [9, 0] });
const { force } = getPersistentLoad(b, other);
assert.deepEqual(force, [9, 0]);
console.log(force);
```
**Out[6]=**
```text
[9,0]
```

## See Also

See [`addPersistentLoad`](addPersistentLoad.md) to add to the load, [`getPersistentLoad`](getPersistentLoad.md) to read it, [`clearPersistentLoad`](clearPersistentLoad.md) to remove it, and [`applyForce`](applyForce.md) for a load that acts for one step.

[`addPersistentLoad`](addPersistentLoad.md) · [`getPersistentLoad`](getPersistentLoad.md) · [`clearPersistentLoad`](clearPersistentLoad.md) · [`applyForce`](applyForce.md)

## Reference

- [Public API index](../../../API.md)
- [Dynamics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/dynamics/persistent-loads.ts#L80`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/dynamics/persistent-loads.ts#L80)

<!-- END GENERATED -->
