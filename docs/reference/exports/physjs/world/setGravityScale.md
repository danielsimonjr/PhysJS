[PhysJS Reference](../../index.md) / [World](index.md) / setGravityScale

# setGravityScale

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/mobility.ts:321`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/world/mobility.ts#L321)

**Usage**

```ts
setGravityScale(world, body, scale)
```

`setGravityScale(world, body, scale)` sets the factor by which the gravity of the world acts on one body. The default is 1.

## Import

```ts
import { setGravityScale } from '@danielsimonjr/physjs';
```

## Details

- 0 removes the gravity for the body. A negative value makes it rise. The value can be each finite number.
- The factor does not change the mass, the inertia or the loads.
- Buoyancy from `applyBuoyancy` uses the gravity of the world without this factor.
- The factor has an effect on dynamic bodies only.
- The body wakes. A value that is not finite throws a `RangeError`, and a value that is not a number throws a `TypeError`.
- A body handle holds a slot index and a generation, but no world identity. A handle from another world can name an unrelated live body of `world`. The call then uses that body and does not throw. A handle that names no live body of `world` throws a `RangeError`.

### TypeScript signatures

```ts
function setGravityScale(world: World, body: BodyHandle, scale: number): void
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, applyForce, createWorld, getLinearVelocity, setGravityScale, step } from '@danielsimonjr/physjs';
```

### Basic Examples

With a factor of 0 the body does not fall.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, -10] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
setGravityScale(world, body, 0);
step(world, 1);
const v = getLinearVelocity(world, body).map((x) => x + 0);
assert.deepEqual(v, [0, 0]);
console.log(v);
```
**Out[1]=**
```text
[0,0]
```

### Scope

A factor of -0.5 gives 5 m/s upward after 1 s.

**In[2]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, -10] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
setGravityScale(world, body, -0.5);
step(world, 1);
const v = getLinearVelocity(world, body).map((x) => x + 0);
assert.deepEqual(v, [0, 5]);
console.log(v);
```
**Out[2]=**
```text
[0,5]
```

### Properties and Relations

A factor of 0.25 is equal to a constant upward force of 0.75 of the weight. Both bodies fall at -2.5 m/s after 1 s.

**In[3]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, -10] });
const scaled = addBody(world, { type: 'dynamic', mass: 2 });
const lifted = addBody(world, { type: 'dynamic', mass: 2, position: [9, 0] });
setGravityScale(world, scaled, 0.25);
applyForce(world, lifted, [0, 0.75 * 2 * 10]);
step(world, 1);
const v = [getLinearVelocity(world, scaled)[1], getLinearVelocity(world, lifted)[1]];
assert.deepEqual(v, [-2.5, -2.5]);
console.log(v);
```
**Out[3]=**
```text
[-2.5,-2.5]
```

### Possible Issues

A kinematic body accepts the factor but does not fall. Its velocity stays 0 m/s.

**In[4]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, -10] });
const lift = addBody(world, { type: 'kinematic-velocity' });
setGravityScale(world, lift, 5);
step(world, 1);
const v = getLinearVelocity(world, lift);
assert.deepEqual(v, [0, 0]);
console.log(v);
```
**Out[4]=**
```text
[0,0]
```

A handle carries no world identity. The handle from world `a` removes the gravity of the unrelated first body of world `b`.

**In[5]:=**
```ts
const a = createWorld({ dims: 2, gravity: [0, -10] });
const b = createWorld({ dims: 2, gravity: [0, -10] });
const fromA = addBody(a, { type: 'dynamic', mass: 1 });
const other = addBody(b, { type: 'dynamic', mass: 1 });
setGravityScale(b, fromA, 0);
step(a, 1);
step(b, 1);
const v = [getLinearVelocity(a, fromA)[1], getLinearVelocity(b, other)[1]].map((x) => x + 0);
assert.deepEqual(v, [-10, 0]);
console.log(v);
```
**Out[5]=**
```text
[-10,0]
```

## See Also

See [`setGravity`](setGravity.md) for the world, [`addBody`](addBody.md) for the first value, and [`applyBuoyancy`](../dynamics/applyBuoyancy.md).

[`setGravity`](setGravity.md) · [`addBody`](addBody.md) · [`applyBuoyancy`](../dynamics/applyBuoyancy.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/mobility.ts#L321`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/world/mobility.ts#L321)

<!-- END GENERATED -->
