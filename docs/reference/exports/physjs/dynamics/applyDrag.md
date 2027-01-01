[PhysJS Reference](../../index.md) / [Dynamics](index.md) / applyDrag

# applyDrag

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/dynamics/actions.ts:178`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/dynamics/actions.ts#L178)

**Usage**

```ts
applyDrag(world, body, point, flow, density, area, coefficient)
```

`applyDrag(world, body, point, flow, density, area, coefficient)` adds a quadratic drag force at the world point `point` for one step: `0.5 density area coefficient |u| u`, where `u = flow - velocity of the body at point`.

## Import

```ts
import { applyDrag } from '@danielsimonjr/physjs';
```

## Details

- `flow` is the world velocity of the fluid in m/s. `density` is in kg/m^3, `area` is in m^2 and `coefficient` has no unit. The force is in N.
- The force has the direction of the relative flow `u`, so it opposes the motion of the body through the fluid. It is zero when the point moves with the fluid.
- The velocity of the body at `point` includes the spin. The force acts at `point`, so it also gives a moment about the centre of mass.
- The force is computed once, from the velocities at the call. Call the function before each step. A large time step can change the sign of the relative velocity, because the force is explicit.
- `point` and `flow` have 3 components in a 3-D world and 2 components in a 2-D world.
- Calls add to other loads. Only a dynamic body responds, and a sleeping body wakes. A disabled body keeps the load, and the first step after the body is enabled applies it.
- A `density`, `area` or `coefficient` that is negative or not finite throws a `RangeError` (`invalid drag parameters`).
- A body handle holds a slot index and a generation, but no world identity. A handle from another world can name an unrelated live body of `world`. The call then uses that body and does not throw. A handle that names no live body of `world` throws a `RangeError`.

### TypeScript signatures

```ts
function applyDrag(world: World, body: BodyHandle, point: NumericInput, flow: NumericInput, density: number, area: number, coefficient: number): void
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, applyDrag, createWorld, getAngularVelocity, getLinearVelocity, step } from '@danielsimonjr/physjs';
```

### Basic Examples

A body moves at 10 m/s in still air. The drag is 0.5 * 1 * 0.2 * 1 * 100 = 10 N, so a step of 0.1 s on 1 kg reduces the speed to 9 m/s.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1, linearVelocity: [10, 0] });
applyDrag(world, body, [0, 0], [0, 0], 1, 0.2, 1);
step(world, 0.1);
const v = getLinearVelocity(world, body);
assert.ok(Math.abs(v[0] - 9) < 1e-12 && Math.abs(v[1]) < 1e-12);
console.log(v[0].toFixed(6));
```
**Out[1]=**
```text
9.000000
```

### Scope

Wind of 4 m/s pushes a body that is at rest. The force is 0.5 * 2 * 1 * 1 * 16 = 16 N, so 1 s on 16 kg gives 1 m/s.

**In[2]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 16 });
applyDrag(world, body, [0, 0], [4, 0], 2, 1, 1);
step(world, 1);
const v = getLinearVelocity(world, body);
assert.deepEqual(v, [1, 0]);
console.log(v);
```
**Out[2]=**
```text
[1,0]
```

### Properties and Relations

Drag at a point off the centre turns the body. The force of 0.5 N at an arm of 2 m gives a moment of -1 N m.

**In[3]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1, inertia: [1] });
applyDrag(world, body, [0, 2], [1, 0], 1, 1, 1);
step(world, 1);
const w = getAngularVelocity(world, body);
assert.deepEqual(w, [-1]);
console.log(w);
```
**Out[3]=**
```text
[-1]
```

The drag is zero when the body moves with the fluid. The speed stays 3 m/s.

**In[4]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1, linearVelocity: [3, 0] });
applyDrag(world, body, [0, 0], [3, 0], 1000, 1, 1);
step(world, 0.1);
const v = getLinearVelocity(world, body);
assert.deepEqual(v, [3, 0]);
console.log(v);
```
**Out[4]=**
```text
[3,0]
```

### Possible Issues

The force is explicit. With a long step, the velocity changes sign: 10 m/s becomes -40 m/s.

**In[5]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1, linearVelocity: [10, 0] });
applyDrag(world, body, [0, 0], [0, 0], 1, 1, 1);
step(world, 1);
const v = getLinearVelocity(world, body);
assert.deepEqual(v, [-40, 0]);
console.log(v);
```
**Out[5]=**
```text
[-40,0]
```

A handle carries no world identity. A handle from world `a` applies drag to the unrelated first body of world `b`, which slows from 2 m/s to 0 m/s.

**In[6]:=**
```ts
const a = createWorld({ dims: 2, gravity: [0, 0] });
const b = createWorld({ dims: 2, gravity: [0, 0] });
const fromA = addBody(a, { type: 'dynamic', mass: 1 });
const other = addBody(b, { type: 'dynamic', mass: 1, linearVelocity: [2, 0] });
applyDrag(b, fromA, [0, 0], [0, 0], 1, 1, 1);
step(b, 1);
const v = getLinearVelocity(b, other);
assert.deepEqual(v, [0, 0]);
console.log(v);
```
**Out[6]=**
```text
[0,0]
```

## See Also

See [`velocityAtPoint`](velocityAtPoint.md) for the velocity in the formula, [`applyForceAtPoint`](applyForceAtPoint.md) for the load, [`applyBuoyancy`](applyBuoyancy.md) for the hydrostatic force, and [`setDamping`](../world/setDamping.md) for linear damping.

[`velocityAtPoint`](velocityAtPoint.md) · [`applyForceAtPoint`](applyForceAtPoint.md) · [`applyBuoyancy`](applyBuoyancy.md) · [`setDamping`](../world/setDamping.md)

## Reference

- [Public API index](../../../API.md)
- [Dynamics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/dynamics/actions.ts#L178`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/dynamics/actions.ts#L178)

<!-- END GENERATED -->
