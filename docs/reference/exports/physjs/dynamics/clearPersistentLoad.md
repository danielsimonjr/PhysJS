[PhysJS Reference](../../index.md) / [Dynamics](index.md) / clearPersistentLoad

# clearPersistentLoad

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/dynamics/persistent-loads.ts:100`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/dynamics/persistent-loads.ts#L100)

**Usage**

```ts
clearPersistentLoad(world, body, component?, wake?)
```

`clearPersistentLoad(world, body, component?, wake?)` sets the persistent force, the persistent torque, or both to zero on a dynamic body.

## Import

```ts
import { clearPersistentLoad } from '@danielsimonjr/physjs';
```

## Details

- `component` is `"force"`, `"torque"` or `"both"`. The default is `"both"`.
- The other component keeps its value. A torque that came from the `point` of a force is part of the torque, so `"force"` does not clear it.
- One-step loads from `applyForce` and `applyTorque` stay. The call does not remove them.
- The velocity of the body does not change.
- `wake` is `true` by default and wakes a sleeping body.
- A body that is not dynamic throws a `RangeError`. An unknown component name throws a `TypeError`.
- A body handle holds a slot index and a generation, but no world identity. A handle from another world can name an unrelated live body of `world`. The call then uses that body and does not throw. A handle that names no live body of `world` throws a `RangeError`.

### TypeScript signatures

```ts
function clearPersistentLoad(world: World, body: BodyHandle, component?: "force" | "torque" | "both", wake?: boolean): void
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, clearPersistentLoad, createWorld, getLinearVelocity, getPersistentLoad, setPersistentLoad, step } from '@danielsimonjr/physjs';
```

### Basic Examples

Clear both parts. The load becomes zero.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
setPersistentLoad(world, body, { force: [3, 0], torque: [4] });
clearPersistentLoad(world, body);
const load = getPersistentLoad(world, body);
assert.deepEqual(load, { force: [0, 0], torque: [0] });
console.log(load);
```
**Out[1]=**
```text
{"force":[0,0],"torque":[0]}
```

### Scope

Clear only the force. The torque of 4 N m stays.

**In[2]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
setPersistentLoad(world, body, { force: [3, 0], torque: [4] });
clearPersistentLoad(world, body, 'force');
const load = getPersistentLoad(world, body);
assert.deepEqual(load, { force: [0, 0], torque: [4] });
console.log(load);
```
**Out[2]=**
```text
{"force":[0,0],"torque":[4]}
```

### Properties and Relations

The velocity stays. After the load of 1 N ends, the body continues at 1 m/s.

**In[3]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
setPersistentLoad(world, body, { force: [1, 0] });
step(world, 1);
clearPersistentLoad(world, body);
step(world, 1);
const v = getLinearVelocity(world, body);
assert.deepEqual(v, [1, 0]);
console.log(v);
```
**Out[3]=**
```text
[1,0]
```

### Possible Issues

The moment of a force with a point is stored as torque. The clear of `force` leaves the 2 N m.

**In[4]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
setPersistentLoad(world, body, { force: [0, 1], point: [2, 0] });
clearPersistentLoad(world, body, 'force');
const load = getPersistentLoad(world, body);
assert.deepEqual(load, { force: [0, 0], torque: [2] });
console.log(load);
```
**Out[4]=**
```text
{"force":[0,0],"torque":[2]}
```

A handle carries no world identity. A handle from world `a` clears the load of the unrelated first body of world `b`, which becomes 0 N.

**In[5]:=**
```ts
const a = createWorld({ dims: 2 });
const b = createWorld({ dims: 2 });
const fromA = addBody(a, { type: 'dynamic', mass: 1 });
const other = addBody(b, { type: 'dynamic', mass: 1 });
setPersistentLoad(b, other, { force: [9, 0] });
clearPersistentLoad(b, fromA);
const { force } = getPersistentLoad(b, other);
assert.deepEqual(force, [0, 0]);
console.log(force);
```
**Out[5]=**
```text
[0,0]
```

## See Also

See [`setPersistentLoad`](setPersistentLoad.md), [`addPersistentLoad`](addPersistentLoad.md) and [`getPersistentLoad`](getPersistentLoad.md).

[`setPersistentLoad`](setPersistentLoad.md) · [`addPersistentLoad`](addPersistentLoad.md) · [`getPersistentLoad`](getPersistentLoad.md)

## Reference

- [Public API index](../../../API.md)
- [Dynamics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/dynamics/persistent-loads.ts#L100`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/dynamics/persistent-loads.ts#L100)

<!-- END GENERATED -->
