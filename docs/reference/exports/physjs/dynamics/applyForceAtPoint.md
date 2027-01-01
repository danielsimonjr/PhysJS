[PhysJS Reference](../../index.md) / [Dynamics](index.md) / applyForceAtPoint

# applyForceAtPoint

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/dynamics/actions.ts:76`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/dynamics/actions.ts#L76)

**Usage**

```ts
applyForceAtPoint(world, body, force, point)
```

`applyForceAtPoint(world, body, force, point)` adds a world-frame force in newtons at the world point `point`, and adds its moment `(point - centre) x force` to the torque of `body`. The next `step` of an enabled body applies both.

## Import

```ts
import { applyForceAtPoint } from '@danielsimonjr/physjs';
```

## Details

- `centre` is the body position in the solver frame. For a dynamic body, it is the centre of mass. `getPosition` returns it.
- `force` and `point` have 3 components in a 3-D world and 2 components in a 2-D world. In 2-D only the z component of the moment is stored.
- The moment is computed at the call. A later `setPosition` before the step does not change it. A collider or additional-mass edit that moves the centre of a body with `massFrame: "automatic"` updates the moment to the new centre.
- The point can be anywhere. The function does not check that it lies on the body.
- The function calls `applyForce` and `applyTorque`. The loads add to earlier loads, act for one step, and wake a sleeping body. A disabled body keeps them until it is enabled again and a step uses them.
- Only a dynamic body responds. A body with infinite inertia moves but does not turn.
- A value of the wrong length or type throws a `TypeError`. A component that is not finite, or a moment that is not finite (`torque overflow`), throws a `RangeError`. No load is added in these cases. The sums of finite loads are not checked and can overflow, as for `applyForce` and `applyTorque`.
- A body handle holds a slot index and a generation, but no world identity. A handle from another world can name an unrelated live body of `world`. The call then uses that body and does not throw. A handle that names no live body of `world` throws a `RangeError`.

### TypeScript signatures

```ts
function applyForceAtPoint(world: World, body: BodyHandle, force: NumericInput, point: NumericInput): void
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, applyForce, applyForceAtPoint, createWorld, getAngularVelocity, getLinearVelocity, step } from '@danielsimonjr/physjs';
```

### Basic Examples

A force of 2 N at an arm of 3 m gives a moment of 6 N m. After 1 s the body has 2 m/s and 3 rad/s.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1, inertia: [2] });
applyForceAtPoint(world, body, [0, 2], [3, 0]);
step(world, 1);
const motion = { v: getLinearVelocity(world, body), w: getAngularVelocity(world, body) };
assert.deepEqual(motion, { v: [0, 2], w: [3] });
console.log(motion);
```
**Out[1]=**
```text
{"v":[0,2],"w":[3]}
```

### Scope

In 3-D the moment is a vector. A force along +y at `[0, 0, 1]` gives a moment of -1 N m about x.

**In[2]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 1, 1] });
applyForceAtPoint(world, body, [0, 1, 0], [0, 0, 1]);
step(world, 1);
const w = getAngularVelocity(world, body).map((x) => x + 0);
assert.deepEqual(w, [-1, 0, 0]);
console.log(w);
```
**Out[2]=**
```text
[-1,0,0]
```

### Properties and Relations

A force through the centre of mass is the same as `applyForce`: the spin stays 0 rad/s.

**In[3]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const a = addBody(world, { type: 'dynamic', mass: 1, inertia: [1], position: [5, 5] });
const b = addBody(world, { type: 'dynamic', mass: 1, inertia: [1], position: [9, 5] });
applyForceAtPoint(world, a, [1, 0], [5, 5]);
applyForce(world, b, [1, 0]);
step(world, 1);
const spins = [getAngularVelocity(world, a)[0], getAngularVelocity(world, b)[0]];
assert.deepEqual(getLinearVelocity(world, a), getLinearVelocity(world, b));
assert.ok(spins.every((x) => Math.abs(x) === 0));
console.log(spins.map(Math.abs));
```
**Out[3]=**
```text
[0,0]
```

Opposite forces of 1 N at x = 1 m and x = -1 m form a couple of 2 N m. The body turns at 2 rad/s and does not move.

**In[4]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1, inertia: [1] });
applyForceAtPoint(world, body, [0, 1], [1, 0]);
applyForceAtPoint(world, body, [0, -1], [-1, 0]);
step(world, 1);
const motion = { v: getLinearVelocity(world, body), w: getAngularVelocity(world, body) };
assert.deepEqual(motion, { v: [0, 0], w: [2] });
console.log(motion);
```
**Out[4]=**
```text
{"v":[0,0],"w":[2]}
```

### Possible Issues

`point` is a world point, not a body point. For a body at `[10, 0]`, the point `[1, 0]` gives an arm of -9 m and a spin of -9 rad/s.

**In[5]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1, inertia: [1], position: [10, 0] });
applyForceAtPoint(world, body, [0, 1], [1, 0]);
step(world, 1);
const w = getAngularVelocity(world, body);
assert.deepEqual(w, [-9]);
console.log(w);
```
**Out[5]=**
```text
[-9]
```

A handle carries no world identity. A handle from world `a` moves the unrelated first body of world `b` at 1 m/s.

**In[6]:=**
```ts
const a = createWorld({ dims: 2, gravity: [0, 0] });
const b = createWorld({ dims: 2, gravity: [0, 0] });
const fromA = addBody(a, { type: 'dynamic', mass: 1 });
const other = addBody(b, { type: 'dynamic', mass: 1 });
applyForceAtPoint(b, fromA, [1, 0], [0, 0]);
step(b, 1);
const v = getLinearVelocity(b, other);
assert.deepEqual(v, [1, 0]);
console.log(v);
```
**Out[6]=**
```text
[1,0]
```

## See Also

See [`applyForce`](applyForce.md) and [`applyTorque`](applyTorque.md) for the two parts, [`worldPoint`](worldPoint.md) to convert a body point to `point`, and [`applyImpulse`](applyImpulse.md) for an immediate impulse at a point.

[`applyForce`](applyForce.md) · [`applyTorque`](applyTorque.md) · [`worldPoint`](worldPoint.md) · [`applyImpulse`](applyImpulse.md)

## Reference

- [Public API index](../../../API.md)
- [Dynamics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/dynamics/actions.ts#L76`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/dynamics/actions.ts#L76)

<!-- END GENERATED -->
