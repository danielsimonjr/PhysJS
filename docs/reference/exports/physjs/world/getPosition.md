[PhysJS Reference](../../index.md) / [World](index.md) / getPosition

# getPosition

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/bodies.ts:347`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/world/bodies.ts#L347)

**Usage**

```ts
getPosition(world, handle, out?)
```

`getPosition(world, handle, out?)` returns the world position of a body in metres: `[x, y, z]` in 3-D or `[x, y]` in 2-D.

## Import

```ts
import { getPosition } from '@danielsimonjr/physjs';
```

## Details

- Without `out`, the result is a new array. A change of it does not move the body.
- With `out`, the function writes into that array and returns it, so it allocates no result array for the caller. `out` can be an array or a typed array. An `out` that is too short throws a `TypeError`.
- For a dynamic or kinematic-position body with `massFrame: "automatic"`, the value is the position of the centre of mass, from the colliders and the additional mass. `getBodyOriginPose` gives the authored origin.
- The value is the current stored position. Steps, pose setters and changes of an automatic mass frame update it.
- A body handle holds a slot index and a generation, but no world identity. A handle from another world can name an unrelated live body of `world`. The call then uses that body and does not throw. A handle that names no live body of `world` throws a `RangeError`.

### TypeScript signatures

```ts
function getPosition(world: World, handle: BodyHandle): number[]
function getPosition<T extends NumericOutput>(world: World, handle: BodyHandle, out: T): T
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, addCollider, createWorld, getBodyOriginPose, getPosition, step } from '@danielsimonjr/physjs';
```

### Basic Examples

Read a position.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'static', position: [3, 4] });
const p = getPosition(world, body);
assert.deepEqual(p, [3, 4]);
console.log(p);
```
**Out[1]=**
```text
[3,4]
```

### Scope

Use one array again for each read. The function returns the same array.

**In[2]:=**
```ts
const world = createWorld({ dims: 3 });
const body = addBody(world, { type: 'static', position: [1, 2, 3] });
const out = new Float64Array(3);
const same = getPosition(world, body, out) === out;
assert.equal(same, true);
assert.deepEqual([...out], [1, 2, 3]);
console.log(same, [...out]);
```
**Out[2]=**
```text
true [1,2,3]
```

### Properties and Relations

With a constant velocity of 2 m/s, the position after 3 steps of 0.5 s is 3 m.

**In[3]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1, linearVelocity: [2, 0] });
for (let i = 0; i < 3; i++) step(world, 0.5);
const p = getPosition(world, body);
assert.deepEqual(p, [3, 0]);
console.log(p);
```
**Out[3]=**
```text
[3,0]
```

### Possible Issues

With an automatic mass frame, the result is the centre of mass `[2, 0]`, not the authored origin `[0, 0]`.

**In[4]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', massFrame: 'automatic' });
addCollider(world, body, { shape: { type: 'circle', radius: 1 }, density: 1, offset: [2, 0] });
const centre = getPosition(world, body);
const origin = getBodyOriginPose(world, body).position;
assert.deepEqual(centre, [2, 0]);
assert.deepEqual(origin, [0, 0]);
console.log(centre, origin);
```
**Out[4]=**
```text
[2,0] [0,0]
```

A handle carries no world identity. The handle from world `a` reads the position `[7, 7]` of the unrelated first body of world `b`.

**In[5]:=**
```ts
const a = createWorld({ dims: 2, gravity: [0, 0] });
const b = createWorld({ dims: 2, gravity: [0, 0] });
const fromA = addBody(a, { type: 'static' });
addBody(b, { type: 'static', position: [7, 7] });
const p = getPosition(b, fromA);
assert.deepEqual(p, [7, 7]);
console.log(p);
```
**Out[5]=**
```text
[7,7]
```

## See Also

See [`setPosition`](setPosition.md) to move a body, [`getRotation`](getRotation.md), [`getBodyOriginPose`](getBodyOriginPose.md) for the authored origin, and [`worldPoint`](../dynamics/worldPoint.md).

[`setPosition`](setPosition.md) · [`getRotation`](getRotation.md) · [`getBodyOriginPose`](getBodyOriginPose.md) · [`worldPoint`](../dynamics/worldPoint.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/bodies.ts#L347`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/world/bodies.ts#L347)

<!-- END GENERATED -->
