[PhysJS Reference](../../index.md) / [Dynamics](index.md) / velocityAtPoint

# velocityAtPoint

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/dynamics/actions.ts:34`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/dynamics/actions.ts#L34)

**Usage**

```ts
velocityAtPoint(world, body, point)
```

`velocityAtPoint(world, body, point)` returns the world velocity, in m/s, of the material point of `body` at the world point `point`: `v + w x (point - centre)`.

## Import

```ts
import { velocityAtPoint } from '@danielsimonjr/physjs';
```

## Details

- `v` is the linear velocity of the body and `w` is the angular velocity in rad/s. `centre` is the body position in the solver frame. For a dynamic body, it is the centre of mass.
- `point` and the result have 3 components in a 3-D world and 2 components in a 2-D world. In 2-D the angular velocity is about +z, so a positive spin moves a point on the +x side toward +y.
- The function does not check that the point lies on the body. It treats the point as part of the rigid body.
- The function returns a new array and does not change the world. It reads the stored velocities, so it does not include loads that wait for the next step.
- A sleeping body has zero velocity at each point, because sleep sets both velocities to zero.
- A value of the wrong length or type throws a `TypeError`. A component that is not finite throws a `RangeError`.
- A body handle holds a slot index and a generation, but no world identity. A handle from another world can name an unrelated live body of `world`. The call then uses that body and does not throw. A handle that names no live body of `world` throws a `RangeError`.

### TypeScript signatures

```ts
function velocityAtPoint(world: World, body: BodyHandle, point: NumericInput): number[]
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, createWorld, getLinearVelocity, velocityAtPoint } from '@danielsimonjr/physjs';
```

### Basic Examples

A body with 1 m/s along x and 2 rad/s about z. The point 3 m to the right moves at `[1, 6]` m/s.

**In[1]:=**
```ts
const world = createWorld({ dims: 2 });
const body = addBody(world, { type: 'dynamic', mass: 1, linearVelocity: [1, 0], angularVelocity: [2] });
const v = velocityAtPoint(world, body, [3, 0]);
assert.deepEqual(v, [1, 6]);
console.log(v);
```
**Out[1]=**
```text
[1,6]
```

### Scope

In 3-D a spin of 1 rad/s about x moves the point `[0, 1, 0]` along +z at 1 m/s.

**In[2]:=**
```ts
const world = createWorld({ dims: 3 });
const body = addBody(world, { type: 'dynamic', mass: 1, angularVelocity: [1, 0, 0] });
const v = velocityAtPoint(world, body, [0, 1, 0]).map((x) => x + 0);
assert.deepEqual(v, [0, 0, 1]);
console.log(v);
```
**Out[2]=**
```text
[0,0,1]
```

### Properties and Relations

At the centre of mass the result is the linear velocity `[1, 2]`.

**In[3]:=**
```ts
const world = createWorld({ dims: 2 });
const body = addBody(world, { type: 'dynamic', mass: 1, position: [4, 4], linearVelocity: [1, 2], angularVelocity: [5] });
const v = velocityAtPoint(world, body, [4, 4]).map((x) => x + 0);
assert.deepEqual(v, getLinearVelocity(world, body));
assert.deepEqual(v, [1, 2]);
console.log(v);
```
**Out[3]=**
```text
[1,2]
```

A wheel of radius 0.5 m that rolls to the right at 2 m/s has a spin of -4 rad/s. The contact point is at rest: 0 m/s.

**In[4]:=**
```ts
const world = createWorld({ dims: 2 });
const wheel = addBody(world, { type: 'dynamic', mass: 1, position: [0, 0.5], linearVelocity: [2, 0], angularVelocity: [-4] });
const speed = Math.hypot(...velocityAtPoint(world, wheel, [0, 0]));
assert.equal(speed, 0);
console.log(speed);
```
**Out[4]=**
```text
0
```

### Possible Issues

`point` is a world point. For a body at `[10, 0]` with a spin of 1 rad/s, the point `[1, 0]` has an arm of -9 m and moves at -9 m/s.

**In[5]:=**
```ts
const world = createWorld({ dims: 2 });
const body = addBody(world, { type: 'dynamic', mass: 1, position: [10, 0], angularVelocity: [1] });
const v = velocityAtPoint(world, body, [1, 0]).map((x) => x + 0);
assert.deepEqual(v, [0, -9]);
console.log(v);
```
**Out[5]=**
```text
[0,-9]
```

A handle carries no world identity. The handle from world `a` reads the unrelated body of world `b`, which moves at 8 m/s.

**In[6]:=**
```ts
const a = createWorld({ dims: 2 });
const b = createWorld({ dims: 2 });
const fromA = addBody(a, { type: 'dynamic', mass: 1 });
addBody(b, { type: 'dynamic', mass: 1, linearVelocity: [8, 0] });
const v = velocityAtPoint(b, fromA, [0, 0]);
assert.deepEqual(v, [8, 0]);
console.log(v);
```
**Out[6]=**
```text
[8,0]
```

## See Also

See [`getLinearVelocity`](../world/getLinearVelocity.md) and [`getAngularVelocity`](../world/getAngularVelocity.md) for the two parts, [`worldPoint`](worldPoint.md) to convert a body point, and [`applyDrag`](applyDrag.md), which uses this velocity.

[`getLinearVelocity`](../world/getLinearVelocity.md) · [`getAngularVelocity`](../world/getAngularVelocity.md) · [`worldPoint`](worldPoint.md) · [`applyDrag`](applyDrag.md)

## Reference

- [Public API index](../../../API.md)
- [Dynamics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/dynamics/actions.ts#L34`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/dynamics/actions.ts#L34)

<!-- END GENERATED -->
