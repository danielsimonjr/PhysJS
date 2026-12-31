[PhysJS Reference](../../index.md) / [World](index.md) / setBodyType

# setBodyType

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/mobility.ts:126`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/mobility.ts#L126)

**Usage**

```ts
setBodyType(world, body, type)
```

`setBodyType(world, body, type)` changes a body to `"static"`, `"dynamic"`, `"kinematic-position"` or `"kinematic-velocity"`. The handle and the colliders stay.

## Import

```ts
import { setBodyType } from '@danielsimonjr/physjs';
```

## Details

- A change to `"dynamic"` computes the mass from the current colliders and the additional mass from `setAdditionalMass`. An explicit mass from the body descriptor or from `setMassProperties` is not restored.
- The authored pose of the body stays. With `massFrame: "automatic"`, a change to `"dynamic"` or `"kinematic-position"` can move the solver frame, so `getPosition` can change.
- A change to another type sets the mass and the inertia to `Infinity`.
- A change to `"static"` or `"kinematic-position"` sets both velocities to zero. A change to `"dynamic"` or `"kinematic-velocity"` keeps them.
- The call removes the axis locks, a pending target, the persistent load, the solver options and the waiting one-step loads.
- The body wakes, and its stored contact impulses are cleared.
- A call with the current type does nothing. An unknown name throws a `RangeError`.
- If the mass cannot be computed, for example because the colliders are not balanced, the call throws and the type does not change.
- A body handle holds a slot index and a generation, but no world identity. A handle from another world can name an unrelated live body of `world`. The call then uses that body and does not throw. A handle that names no live body of `world` throws a `RangeError`.

### TypeScript signatures

```ts
function setBodyType(world: World, body: BodyHandle, type: BodyTypeName): void
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, addCollider, createWorld, getAxisLocks, getBodyType, getLinearVelocity, getMass, setAxisLocks, setBodyType, setMassProperties } from '@danielsimonjr/physjs';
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

### Properties and Relations

The colliders give the mass back. The square has 1 kg before and after the change.

**In[3]:=**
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
**Out[3]=**
```text
[1,1]
```

### Possible Issues

A body without colliders does not get its explicit mass of 5 kg back. The mass is `Infinity`. Call `setMassProperties` after the change.

**In[4]:=**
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
**Out[4]=**
```text
["Infinity","5"]
```

The axis locks are removed. Set them again after the change.

**In[5]:=**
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
**Out[5]=**
```text
false
```

A handle carries no world identity. The handle from world `a` changes the unrelated first body of world `b`.

**In[6]:=**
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
**Out[6]=**
```text
["dynamic","static"]
```

## See Also

See [`getBodyType`](getBodyType.md), [`BODY_TYPES`](../core-catalog/BODY_TYPES.md) for the flags, [`setMassProperties`](setMassProperties.md), and [`setBodyEnabled`](setBodyEnabled.md) to pause a body.

[`getBodyType`](getBodyType.md) · [`BODY_TYPES`](../core-catalog/BODY_TYPES.md) · [`setMassProperties`](setMassProperties.md) · [`setBodyEnabled`](setBodyEnabled.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/mobility.ts#L126`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/mobility.ts#L126)

<!-- END GENERATED -->
