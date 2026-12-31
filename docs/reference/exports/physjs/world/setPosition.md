[PhysJS Reference](../../index.md) / [World](index.md) / setPosition

# setPosition

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/bodies.ts:299`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/bodies.ts#L299)

**Usage**

```ts
setPosition(world, handle, value)
```

`setPosition(world, handle, value)` puts a body at a world position in metres and wakes it. The move is a jump: the velocity does not change.

## Import

```ts
import { setPosition } from '@danielsimonjr/physjs';
```

## Details

- `value` is `[x, y, z]` in a 3-D world and `[x, y]` in a 2-D world.
- The body can be of each type. Bodies between the old and the new position are not touched.
- The jump gives no velocity to contacts. To move a platform that carries bodies, use `setKinematicTarget`.
- The new position can overlap other bodies. Later steps then push an awake dynamic body out of the overlap gradually. Two bodies that are not dynamic stay in the overlap.
- For a dynamic or kinematic-position body with `massFrame: "automatic"`, the value is the position of the centre of mass, from the colliders and the additional mass. `getBodyOriginPose` gives the authored origin.
- A value of the wrong length or type throws a `TypeError`. A component that is not finite throws a `RangeError`. The body does not change in these cases.
- A body handle holds a slot index and a generation, but no world identity. A handle from another world can name an unrelated live body of `world`. The call then uses that body and does not throw. A handle that names no live body of `world` throws a `RangeError`.

### TypeScript signatures

```ts
function setPosition(world: World, handle: BodyHandle, value: NumericInput): void
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, createWorld, getLinearVelocity, getPosition, isSleeping, setPosition, sleepBody } from '@danielsimonjr/physjs';
```

### Basic Examples

Move a body to `[4, 2]`.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
setPosition(world, body, [4, 2]);
const p = getPosition(world, body);
assert.deepEqual(p, [4, 2]);
console.log(p);
```
**Out[1]=**
```text
[4,2]
```

### Scope

A static body can also be moved. In 3-D the value has 3 components.

**In[2]:=**
```ts
const world = createWorld({ dims: 3 });
const body = addBody(world, { type: 'static' });
setPosition(world, body, new Float64Array([1, 2, 3]));
const p = getPosition(world, body);
assert.deepEqual(p, [1, 2, 3]);
console.log(p);
```
**Out[2]=**
```text
[1,2,3]
```

### Properties and Relations

The velocity stays 3 m/s after the jump.

**In[3]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1, linearVelocity: [3, 0] });
setPosition(world, body, [100, 0]);
const v = getLinearVelocity(world, body);
assert.deepEqual(v, [3, 0]);
console.log(v);
```
**Out[3]=**
```text
[3,0]
```

A sleeping body wakes.

**In[4]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
sleepBody(world, body);
setPosition(world, body, [1, 0]);
const asleep = isSleeping(world, body);
assert.equal(asleep, false);
console.log(asleep);
```
**Out[4]=**
```text
false
```

### Possible Issues

A component that is not finite throws, and the body stays at `[1, 1]`.

**In[5]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'static', position: [1, 1] });
let message = '';
try {
  setPosition(world, body, [NaN, 0]);
} catch (error) {
  message = error.name + ': ' + error.message;
}
const p = getPosition(world, body);
assert.equal(message, 'RangeError: position[0] must be a finite number; got NaN');
assert.deepEqual(p, [1, 1]);
console.log(message, p);
```
**Out[5]=**
```text
RangeError: position[0] must be a finite number; got NaN [1,1]
```

A handle carries no world identity. The handle from world `a` moves the unrelated first body of world `b` to `[9, 0]`.

**In[6]:=**
```ts
const a = createWorld({ dims: 2, gravity: [0, 0] });
const b = createWorld({ dims: 2, gravity: [0, 0] });
const fromA = addBody(a, { type: 'static' });
const other = addBody(b, { type: 'static' });
setPosition(b, fromA, [9, 0]);
const p = [getPosition(a, fromA), getPosition(b, other)];
assert.deepEqual(p, [[0, 0], [9, 0]]);
console.log(p);
```
**Out[6]=**
```text
[[0,0],[9,0]]
```

## See Also

See [`getPosition`](getPosition.md), [`setRotation`](setRotation.md), [`setBodyOriginPose`](setBodyOriginPose.md) for the authored frame, and [`setKinematicTarget`](setKinematicTarget.md) for a move with contact velocity.

[`getPosition`](getPosition.md) · [`setRotation`](setRotation.md) · [`setBodyOriginPose`](setBodyOriginPose.md) · [`setKinematicTarget`](setKinematicTarget.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/bodies.ts#L299`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/bodies.ts#L299)

<!-- END GENERATED -->
