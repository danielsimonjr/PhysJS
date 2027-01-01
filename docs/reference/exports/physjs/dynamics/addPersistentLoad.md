[PhysJS Reference](../../index.md) / [Dynamics](index.md) / addPersistentLoad

# addPersistentLoad

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/dynamics/persistent-loads.ts:90`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/dynamics/persistent-loads.ts#L90)

**Usage**

```ts
addPersistentLoad(world, body, load, wake?)
```

`addPersistentLoad(world, body, load, wake?)` adds a force and a torque to the persistent load of a dynamic body. Each later `step` applies the sum while the body is enabled and awake.

## Import

```ts
import { addPersistentLoad } from '@danielsimonjr/physjs';
```

## Details

- `load` has the optional fields `force` (N), `torque` (N m) and `point` (a world point, m). A missing force or torque adds zero.
- The stored value is one total force and one total torque. The parts are not kept. To remove a part, add the negative of its force and of its torque. With `point`, the torque depends on the centre of mass at the time of each call.
- The force acts at the centre of mass. The load is held in world coordinates: it does not turn with the body. Each step that moves the body adds it to gravity and to the one-step loads. A weak load can let the body fall asleep, because the sleep test reads only the speeds. The load then stops acting until the body wakes.
- With `point`, the moment `(point - centre) x force` is computed once, at the call, and stored as torque. A later move or turn of the body does not change it.
- A total of all zeros removes the stored entry.
- `wake` is `true` by default and wakes a sleeping body. With `false`, a sleeping body stays asleep. A disabled body keeps the load, and `step` does not apply it until the body is enabled.
- A body that is not dynamic throws a `RangeError` (`expected dynamic body`). An unknown field, a `point` without a `force`, or a `wake` value that is not a boolean throws a `TypeError`. A total that is not finite throws a `RangeError` (`persistent load overflow`). The stored load does not change in these cases.
- A body handle holds a slot index and a generation, but no world identity. A handle from another world can name an unrelated live body of `world`. The call then uses that body and does not throw. A handle that names no live body of `world` throws a `RangeError`.

### TypeScript signatures

```ts
function addPersistentLoad(world: World, body: BodyHandle, load: PersistentLoad, wake?: boolean): void
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, addPersistentLoad, createWorld, getLinearVelocity, getPersistentLoad, setPersistentLoad, step } from '@danielsimonjr/physjs';
```

### Basic Examples

Two forces of 1 N and 2 N add up to 3 N.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
addPersistentLoad(world, body, { force: [1, 0] });
addPersistentLoad(world, body, { force: [2, 0] });
const { force } = getPersistentLoad(world, body);
assert.deepEqual(force, [3, 0]);
console.log(force);
```
**Out[1]=**
```text
[3,0]
```

### Scope

In 3-D, a force of 1 N along y at `[1, 0, 0]` adds a torque of 1 N m about z to a stored torque of 1 N m about x.

**In[2]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
addPersistentLoad(world, body, { torque: [1, 0, 0] });
addPersistentLoad(world, body, { force: [0, 1, 0], point: [1, 0, 0] });
const load = getPersistentLoad(world, body);
assert.deepEqual(load, { force: [0, 1, 0], torque: [1, 0, 1] });
console.log(load);
```
**Out[2]=**
```text
{"force":[0,1,0],"torque":[1,0,1]}
```

### Properties and Relations

`setPersistentLoad` replaces the load and `addPersistentLoad` adds to it. The result is 7 N, not 9 N.

**In[3]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
addPersistentLoad(world, body, { force: [2, 0] });
setPersistentLoad(world, body, { force: [4, 0] });
addPersistentLoad(world, body, { force: [3, 0] });
const { force } = getPersistentLoad(world, body);
assert.deepEqual(force, [7, 0]);
console.log(force);
```
**Out[3]=**
```text
[7,0]
```

### Possible Issues

A call in each frame makes the load grow. After 3 frames with 1 N each, the force is 3 N and the speed is 6 m/s.

**In[4]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
for (let i = 0; i < 3; i++) {
  addPersistentLoad(world, body, { force: [1, 0] });
  step(world, 1);
}
const result = { force: getPersistentLoad(world, body).force[0], speed: getLinearVelocity(world, body)[0] };
assert.deepEqual(result, { force: 3, speed: 6 });
console.log(result);
```
**Out[4]=**
```text
{"force":3,"speed":6}
```

A handle carries no world identity. A handle from world `a` adds 9 N to the unrelated first body of world `b`.

**In[5]:=**
```ts
const a = createWorld({ dims: 2 });
const b = createWorld({ dims: 2 });
const fromA = addBody(a, { type: 'dynamic', mass: 1 });
const other = addBody(b, { type: 'dynamic', mass: 1 });
addPersistentLoad(b, fromA, { force: [9, 0] });
const { force } = getPersistentLoad(b, other);
assert.deepEqual(force, [9, 0]);
console.log(force);
```
**Out[5]=**
```text
[9,0]
```

## See Also

See [`setPersistentLoad`](setPersistentLoad.md) to replace the load, [`getPersistentLoad`](getPersistentLoad.md) to read it, [`clearPersistentLoad`](clearPersistentLoad.md) to remove it, and [`applyForceAtPoint`](applyForceAtPoint.md) for a load that acts for one step.

[`setPersistentLoad`](setPersistentLoad.md) · [`getPersistentLoad`](getPersistentLoad.md) · [`clearPersistentLoad`](clearPersistentLoad.md) · [`applyForceAtPoint`](applyForceAtPoint.md)

## Reference

- [Public API index](../../../API.md)
- [Dynamics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/dynamics/persistent-loads.ts#L90`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/dynamics/persistent-loads.ts#L90)

<!-- END GENERATED -->
