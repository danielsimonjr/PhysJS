[PhysJS Reference](../../index.md) / [World](index.md) / setBodyType

# setBodyType

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/mobility.ts:181`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/world/mobility.ts#L181)

**Usage**

```ts
setBodyType(world, body, type, options?)
```

`setBodyType(world, body, type, options?)` changes a body to `"static"`, `"dynamic"`, `"kinematic-position"` or `"kinematic-velocity"`. The handle and the colliders stay.

## Import

```ts
import { setBodyType } from '@danielsimonjr/physjs';
```

## Details

- A change to `"dynamic"` computes the mass from the current colliders and the additional mass from `setAdditionalMass`. An explicit mass from the body descriptor or from `setMassProperties` is not restored.
- The authored pose of the body stays. When the body has a mass frame, from `massFrame: "automatic"`, `inertiaTensor` or `setMassProperties`, a change to `"dynamic"` or `"kinematic-position"` can move the solver frame. `getPosition` and `getRotation` can then change.
- A change to another type sets the mass and the inertia to `Infinity`.
- A change to `"static"` or `"kinematic-position"` sets both velocities to zero. A change to `"dynamic"` or `"kinematic-velocity"` keeps them.
- `options` is a `SetBodyTypeOptions` object. `options.preserveLocks` is `false` by default, and the call then removes the axis locks. With `true`, the axis locks stay through the change.
- With `preserveLocks: true`, a change to `"dynamic"` also sets the velocity along and about each locked axis to zero.
- The call removes a pending target, the persistent load, the solver options and the waiting one-step loads. The option does not keep them.
- The call clears the authored inertia tensor of the body. `getBodyMassProperties` then gives no `rawInertiaTensor`. The `preserveLocks` option does not keep the tensor.
- The body wakes, and its stored contact impulses are cleared.
- A call with the current type does nothing: the locks and the authored inertia tensor stay. An unknown type name throws a `RangeError`.
- An unknown option, or a `preserveLocks` value that is not a boolean, throws a `TypeError`.
- If the mass cannot be computed, for example because the colliders are not balanced, the call throws and the type does not change.
- A body handle holds a slot index and a generation, but no world identity. A handle from another world can name an unrelated live body of `world`. The call then uses that body and does not throw. A handle that names no live body of `world` throws `RangeError: body handle <h> is not a live body in this world`.

### TypeScript signatures

```ts
function setBodyType(world: World, body: BodyHandle, type: BodyTypeName, options?: SetBodyTypeOptions): void
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, addCollider, createWorld, getAxisLocks, getBodyMassProperties, getBodyType, getLinearVelocity, getMass, getPosition, setAxisLocks, setBodyType, setLinearVelocity, setMassProperties, step } from '@danielsimonjr/physjs';
```

### Basic Examples

Freeze a moving body. A static body has infinite mass and no velocity.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1, linearVelocity: [3, 0] });
setBodyType(world, body, 'static');
const result = [getBodyType(world, body), getMass(world, body), getLinearVelocity(world, body)[0]];
assert.deepEqual(result, ['static', Infinity, 0]);
console.log(result.map(String));
```
**Out[1]=**
```text
["static","Infinity","0"]
```

### Scope

A change to `"kinematic-velocity"` keeps the velocity of 3 m/s.

**In[2]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1, linearVelocity: [3, 0] });
setBodyType(world, body, 'kinematic-velocity');
const v = getLinearVelocity(world, body);
assert.deepEqual(v, [3, 0]);
console.log(v);
```
**Out[2]=**
```text
[3,0]
```

Keep a lock on y through a change to `"static"` and back. With `preserveLocks: true` the height stays 0 m under gravity. Without the option the lock is gone, and the body falls to -10 m in 1 s.

**In[3]:=**
```ts
const heightAfter = (options) => {
  const world = createWorld({ dims: 2, gravity: [0, -10] });
  const body = addBody(world, { type: 'dynamic' });
  addCollider(world, body, { shape: { type: 'circle', radius: 1 }, density: 1 });
  setAxisLocks(world, body, { translation: [false, true] });
  setBodyType(world, body, 'static', options);
  setBodyType(world, body, 'dynamic', options);
  step(world, 1);
  return getPosition(world, body)[1] + 0;
};
const heights = [heightAfter({ preserveLocks: true }), heightAfter({ preserveLocks: false }), heightAfter()];
assert.deepEqual(heights, [0, -10, -10]);
console.log(heights);
```
**Out[3]=**
```text
[0,-10,-10]
```

### Properties and Relations

The colliders give the mass back. The square has 1 kg before and after the change.

**In[4]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic' });
addCollider(world, body, { shape: { type: 'rectangle', halfExtents: [0.5, 0.5] }, density: 1 });
const before = getMass(world, body);
setBodyType(world, body, 'static');
setBodyType(world, body, 'dynamic');
const after = getMass(world, body);
assert.deepEqual([before, after], [1, 1]);
console.log([before, after]);
```
**Out[4]=**
```text
[1,1]
```

The lock on x stays active through both changes. With `preserveLocks: true` the velocity is `[0, 7]` m/s, on the kinematic-velocity body and after the return to dynamic. Without the option it is `[7, 7]` m/s at both times.

**In[5]:=**
```ts
const velocitiesAfter = (options) => {
  const world = createWorld({ dims: 2, gravity: [0, 0] });
  const body = addBody(world, { type: 'dynamic', mass: 1 });
  setAxisLocks(world, body, { translation: [true, false] });
  setBodyType(world, body, 'kinematic-velocity', options);
  setLinearVelocity(world, body, [7, 7]);
  const kinematic = getLinearVelocity(world, body);
  setBodyType(world, body, 'dynamic', options);
  return [kinematic, getLinearVelocity(world, body)];
};
const velocities = [velocitiesAfter({ preserveLocks: true }), velocitiesAfter()];
assert.deepEqual(velocities, [[[0, 7], [0, 7]], [[7, 7], [7, 7]]]);
console.log(velocities);
```
**Out[5]=**
```text
[[[0,7],[0,7]],[[7,7],[7,7]]]
```

### Possible Issues

A body without colliders does not get its explicit mass of 5 kg back. The mass is `Infinity`. Call `setMassProperties` after the change.

**In[6]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 5 });
setBodyType(world, body, 'static');
setBodyType(world, body, 'dynamic');
const lost = getMass(world, body);
setMassProperties(world, body, 5, [1]);
const restored = getMass(world, body);
assert.deepEqual([lost, restored], [Infinity, 5]);
console.log([lost, restored].map(String));
```
**Out[6]=**
```text
["Infinity","5"]
```

By default the axis locks are removed. Set them again after the change, or use `preserveLocks: true`.

**In[7]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
setAxisLocks(world, body, { rotation: true });
setBodyType(world, body, 'static');
setBodyType(world, body, 'dynamic');
const { rotation } = getAxisLocks(world, body);
assert.equal(rotation, false);
console.log(rotation);
```
**Out[7]=**
```text
false
```

The authored inertia tensor does not come back. Its first entry is 1 kg m^2 before the change. After a change to `"static"` and back, `rawInertiaTensor` is `undefined`, also with `preserveLocks: true`.

**In[8]:=**
```ts
const world = createWorld({ dims: 3 });
const inertiaTensor = [1, 0, 0, 0, 3, 1, 0, 1, 3];
const body = addBody(world, { type: 'dynamic', mass: 1, inertiaTensor });
const before = getBodyMassProperties(world, body).rawInertiaTensor;
setBodyType(world, body, 'static', { preserveLocks: true });
setBodyType(world, body, 'dynamic', { preserveLocks: true });
const after = getBodyMassProperties(world, body).rawInertiaTensor;
assert.equal(before[0][0], 1);
assert.equal(after, undefined);
console.log(before[0][0], String(after));
```
**Out[8]=**
```text
1 undefined
```

A handle carries no world identity. The handle from world `a` changes the unrelated first body of world `b`.

**In[9]:=**
```ts
const a = createWorld({ dims: 2, gravity: [0, 0] });
const b = createWorld({ dims: 2, gravity: [0, 0] });
const fromA = addBody(a, { type: 'dynamic', mass: 1 });
const other = addBody(b, { type: 'dynamic', mass: 1 });
setBodyType(b, fromA, 'static');
const types = [getBodyType(a, fromA), getBodyType(b, other)];
assert.deepEqual(types, ['dynamic', 'static']);
console.log(types);
```
**Out[9]=**
```text
["dynamic","static"]
```

## See Also

See [`getBodyType`](getBodyType.md), [`BODY_TYPES`](../core-catalog/BODY_TYPES.md) for the flags, [`setAxisLocks`](setAxisLocks.md) for the locks, [`setMassProperties`](setMassProperties.md), and [`setBodyEnabled`](setBodyEnabled.md) to pause a body.

[`getBodyType`](getBodyType.md) · [`BODY_TYPES`](../core-catalog/BODY_TYPES.md) · [`setAxisLocks`](setAxisLocks.md) · [`setMassProperties`](setMassProperties.md) · [`setBodyEnabled`](setBodyEnabled.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/mobility.ts#L181`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/world/mobility.ts#L181)

<!-- END GENERATED -->
