[PhysJS Reference](../../index.md) / [World](index.md) / getLinearVelocity

# getLinearVelocity

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/bodies.ts:351`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/world/bodies.ts#L351)

**Usage**

```ts
getLinearVelocity(world, handle, out?)
```

`getLinearVelocity(world, handle, out?)` returns the world velocity of the position of a body in m/s. For a dynamic body, this is the velocity of the centre of mass. The form is `[vx, vy, vz]` in 3-D or `[vx, vy]` in 2-D.

## Import

```ts
import { getLinearVelocity } from '@danielsimonjr/physjs';
```

## Details

- Without `out`, the result is a new array. A change of it does not change the body.
- With `out`, the function writes into that array and returns it, so it allocates no result array for the caller. `out` can be an array or a typed array. An `out` that is too short throws a `TypeError`.
- The value does not include loads that wait for the next step.
- For another point of the body, use `velocityAtPoint`, which adds the effect of the spin.
- The step sets the velocity of a kinematic-position body to zero after it reaches its target. Use `getKinematicMotion` for the motion of an origin target.
- A body handle holds a slot index and a generation, but no world identity. A handle from another world can name an unrelated live body of `world`. The call then uses that body and does not throw. A handle that names no live body of `world` throws a `RangeError`.

### TypeScript signatures

```ts
function getLinearVelocity(world: World, handle: BodyHandle): number[]
function getLinearVelocity<T extends NumericOutput>(world: World, handle: BodyHandle, out: T): T
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, createWorld, getLinearVelocity, getPosition, setKinematicTarget, step } from '@danielsimonjr/physjs';
```

### Basic Examples

Read a velocity of 3 m/s.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1, linearVelocity: [3, 0] });
const v = getLinearVelocity(world, body);
assert.deepEqual(v, [3, 0]);
console.log(v);
```
**Out[1]=**
```text
[3,0]
```

### Scope

Write into a `Float64Array` in a 3-D world.

**In[2]:=**
```ts
const world = createWorld({ dims: 3 });
const body = addBody(world, { type: 'dynamic', mass: 1, linearVelocity: [1, 2, 3] });
const out = new Float64Array(3);
getLinearVelocity(world, body, out);
const v = [...out];
assert.deepEqual(v, [1, 2, 3]);
console.log(v);
```
**Out[2]=**
```text
[1,2,3]
```

### Properties and Relations

Gravity of 10 m/s^2 for 0.5 s gives -5 m/s.

**In[3]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, -10] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
step(world, 0.5);
const v = getLinearVelocity(world, body);
assert.deepEqual(v, [0, -5]);
console.log(v);
```
**Out[3]=**
```text
[0,-5]
```

### Possible Issues

A kinematic-position body that moved 1 m in the last step has a velocity of 0 m/s after the step.

**In[4]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const lift = addBody(world, { type: 'kinematic-position' });
setKinematicTarget(world, lift, [1, 0]);
step(world, 0.1);
const result = { x: getPosition(world, lift)[0], v: getLinearVelocity(world, lift)[0] };
assert.deepEqual(result, { x: 1, v: 0 });
console.log(result);
```
**Out[4]=**
```text
{"x":1,"v":0}
```

A handle carries no world identity. The handle from world `a` reads the 8 m/s of the unrelated first body of world `b`.

**In[5]:=**
```ts
const a = createWorld({ dims: 2, gravity: [0, 0] });
const b = createWorld({ dims: 2, gravity: [0, 0] });
const fromA = addBody(a, { type: 'static' });
addBody(b, { type: 'dynamic', mass: 1, linearVelocity: [8, 0] });
const v = getLinearVelocity(b, fromA);
assert.deepEqual(v, [8, 0]);
console.log(v);
```
**Out[5]=**
```text
[8,0]
```

## See Also

See [`setLinearVelocity`](setLinearVelocity.md), [`getAngularVelocity`](getAngularVelocity.md) for the spin, [`velocityAtPoint`](../dynamics/velocityAtPoint.md), and [`getKinematicMotion`](getKinematicMotion.md).

[`setLinearVelocity`](setLinearVelocity.md) · [`getAngularVelocity`](getAngularVelocity.md) · [`velocityAtPoint`](../dynamics/velocityAtPoint.md) · [`getKinematicMotion`](getKinematicMotion.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/bodies.ts#L351`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/world/bodies.ts#L351)

<!-- END GENERATED -->
