[PhysJS Reference](../../index.md) / [Dynamics](index.md) / getPersistentLoad

# getPersistentLoad

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/dynamics/persistent-loads.ts:33`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/dynamics/persistent-loads.ts#L33)

**Usage**

```ts
getPersistentLoad(world, body)
```

`getPersistentLoad(world, body)` returns `{ force, torque }`: copies of the persistent world-frame force, in N, and torque, in N m, of `body`.

## Import

```ts
import { getPersistentLoad } from '@danielsimonjr/physjs';
```

## Details

- In a 3-D world both arrays have 3 components. In a 2-D world `force` is `[fx, fy]` and `torque` is `[tz]`, the moment about +z.
- A body without a persistent load gives zeros. This includes static and kinematic bodies.
- The result does not include gravity, or loads from `applyForce` and `applyTorque`.
- The torque includes the moment of a force that was set with `point`. The point itself is not stored.
- The arrays are copies. A change of them does not change the world.
- A body handle holds a slot index and a generation, but no world identity. A handle from another world can name an unrelated live body of `world`. The call then uses that body and does not throw. A handle that names no live body of `world` throws a `RangeError`.

### TypeScript signatures

```ts
function getPersistentLoad(world: World, body: BodyHandle): { force: number[]; torque: number[]; }
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, applyForce, createWorld, getPersistentLoad, setPersistentLoad, step } from '@danielsimonjr/physjs';
```

### Basic Examples

Read a load of 3 N and 4 N m.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
setPersistentLoad(world, body, { force: [3, 0], torque: [4] });
const load = getPersistentLoad(world, body);
assert.deepEqual(load, { force: [3, 0], torque: [4] });
console.log(load);
```
**Out[1]=**
```text
{"force":[3,0],"torque":[4]}
```

### Scope

A body without a load gives zeros. In 3-D each part has 3 components.

**In[2]:=**
```ts
const world = createWorld({ dims: 3 });
const body = addBody(world, { type: 'static' });
const load = getPersistentLoad(world, body);
assert.deepEqual(load, { force: [0, 0, 0], torque: [0, 0, 0] });
console.log(load);
```
**Out[2]=**
```text
{"force":[0,0,0],"torque":[0,0,0]}
```

### Properties and Relations

The load stays after a step. A one-step force of 5 N does not show in the result, which stays 1 N.

**In[3]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
setPersistentLoad(world, body, { force: [1, 0] });
applyForce(world, body, [5, 0]);
step(world, 1);
const { force } = getPersistentLoad(world, body);
assert.deepEqual(force, [1, 0]);
console.log(force);
```
**Out[3]=**
```text
[1,0]
```

### Possible Issues

The result is a copy. A write to it does not change the stored force of 1 N.

**In[4]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
setPersistentLoad(world, body, { force: [1, 0] });
const copy = getPersistentLoad(world, body);
copy.force[0] = 99;
const { force } = getPersistentLoad(world, body);
assert.deepEqual(force, [1, 0]);
console.log(force);
```
**Out[4]=**
```text
[1,0]
```

A handle carries no world identity. A handle from world `a` reads the load of 9 N of the unrelated first body of world `b`.

**In[5]:=**
```ts
const a = createWorld({ dims: 2 });
const b = createWorld({ dims: 2 });
const fromA = addBody(a, { type: 'dynamic', mass: 1 });
const other = addBody(b, { type: 'dynamic', mass: 1 });
setPersistentLoad(b, other, { force: [9, 0] });
const { force } = getPersistentLoad(b, fromA);
assert.deepEqual(force, [9, 0]);
console.log(force);
```
**Out[5]=**
```text
[9,0]
```

## See Also

See [`setPersistentLoad`](setPersistentLoad.md), [`addPersistentLoad`](addPersistentLoad.md) and [`clearPersistentLoad`](clearPersistentLoad.md) to change the load.

[`setPersistentLoad`](setPersistentLoad.md) · [`addPersistentLoad`](addPersistentLoad.md) · [`clearPersistentLoad`](clearPersistentLoad.md)

## Reference

- [Public API index](../../../API.md)
- [Dynamics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/dynamics/persistent-loads.ts#L33`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/dynamics/persistent-loads.ts#L33)

<!-- END GENERATED -->
