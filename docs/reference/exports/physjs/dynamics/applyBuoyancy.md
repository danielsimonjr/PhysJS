[PhysJS Reference](../../index.md) / [Dynamics](index.md) / applyBuoyancy

# applyBuoyancy

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/dynamics/actions.ts:202`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/dynamics/actions.ts#L202)

**Usage**

```ts
applyBuoyancy(world, body, point, density, volume)
```

`applyBuoyancy(world, body, point, density, volume)` adds the hydrostatic force `-density volume gravity`, in newtons, at the world point `point` for one step.

## Import

```ts
import { applyBuoyancy } from '@danielsimonjr/physjs';
```

## Details

- `density` is the fluid density in kg/m^3 and `volume` is the submerged volume in m^3. `point` is the centre of buoyancy in world coordinates.
- The force is opposite to `world.gravity`. It is equal to the weight of the displaced fluid.
- The caller supplies the volume and the point. The function does not compute them from the colliders or from a water level.
- The force uses the gravity of the world. The gravity scale of the body changes its weight but not its buoyancy.
- The force acts at `point`, so it gives a moment when `point` is not on the vertical line through the centre of mass.
- The load acts for one step and adds to other loads. Only a dynamic body responds, and a sleeping body wakes. A disabled body keeps the load, and the first step after the body is enabled applies it.
- A `density` or `volume` that is negative or not finite throws a `RangeError` (`invalid displaced volume or density`).
- A body handle holds a slot index and a generation, but no world identity. A handle from another world can name an unrelated live body of `world`. The call then uses that body and does not throw. A handle that names no live body of `world` throws a `RangeError`.

### TypeScript signatures

```ts
function applyBuoyancy(world: World, body: BodyHandle, point: NumericInput, density: number, volume: number): void
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, applyBuoyancy, createWorld, getAngularVelocity, getLinearVelocity, step } from '@danielsimonjr/physjs';
```

### Basic Examples

A body of 500 kg that displaces 0.5 m^3 of water (1000 kg/m^3) floats. Its velocity stays 0 m/s.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, -10] });
const body = addBody(world, { type: 'dynamic', mass: 500 });
applyBuoyancy(world, body, [0, 0], 1000, 0.5);
step(world, 0.1);
const speed = Math.abs(getLinearVelocity(world, body)[1]);
assert.ok(speed < 1e-12);
console.log(speed.toFixed(6));
```
**Out[1]=**
```text
0.000000
```

### Scope

A body of 500 kg that displaces 1 m^3 accelerates upward at 10 m/s^2.

**In[2]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, -10, 0] });
const body = addBody(world, { type: 'dynamic', mass: 500 });
applyBuoyancy(world, body, [0, 0, 0], 1000, 1);
step(world, 0.5);
const v = getLinearVelocity(world, body).map((x) => x + 0);
assert.deepEqual(v, [0, 5, 0]);
console.log(v);
```
**Out[2]=**
```text
[0,5,0]
```

### Properties and Relations

A centre of buoyancy 1 m to the right gives a moment of 10 N m, which turns the body counterclockwise at 1 rad/s after 0.1 s.

**In[3]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, -10] });
const body = addBody(world, { type: 'dynamic', mass: 1, inertia: [1] });
applyBuoyancy(world, body, [1, 0], 1, 1);
step(world, 0.1);
const w = getAngularVelocity(world, body);
assert.ok(Math.abs(w[0] - 1) < 1e-12);
console.log(w[0].toFixed(6));
```
**Out[3]=**
```text
1.000000
```

Without gravity there is no buoyancy. The velocity stays `[0, 0]`.

**In[4]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
applyBuoyancy(world, body, [0, 0], 1000, 1);
step(world, 0.1);
const v = getLinearVelocity(world, body).map(Math.abs);
assert.deepEqual(v, [0, 0]);
console.log(v);
```
**Out[4]=**
```text
[0,0]
```

### Possible Issues

The gravity scale does not apply to the buoyancy. With a gravity scale of 0, the body still gets 10 m/s^2 upward.

**In[5]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, -10] });
const body = addBody(world, { type: 'dynamic', mass: 1, gravityScale: 0 });
applyBuoyancy(world, body, [0, 0], 1, 1);
step(world, 1);
const v = getLinearVelocity(world, body).map((x) => x + 0);
assert.deepEqual(v, [0, 10]);
console.log(v);
```
**Out[5]=**
```text
[0,10]
```

A handle carries no world identity. A handle from world `a` lifts the unrelated first body of world `b` to 10 m/s.

**In[6]:=**
```ts
const a = createWorld({ dims: 2, gravity: [0, -10] });
const b = createWorld({ dims: 2, gravity: [0, -10] });
const fromA = addBody(a, { type: 'dynamic', mass: 1 });
const other = addBody(b, { type: 'dynamic', mass: 1 });
applyBuoyancy(b, fromA, [0, 0], 1, 2);
step(b, 1);
const v = getLinearVelocity(b, other).map((x) => x + 0);
assert.deepEqual(v, [0, 10]);
console.log(v);
```
**Out[6]=**
```text
[0,10]
```

## See Also

See [`applyForceAtPoint`](applyForceAtPoint.md) for the load, [`applyDrag`](applyDrag.md) for the resistance of the fluid, and [`setGravity`](../world/setGravity.md) for the gravity of the world.

[`applyForceAtPoint`](applyForceAtPoint.md) · [`applyDrag`](applyDrag.md) · [`setGravity`](../world/setGravity.md)

## Reference

- [Public API index](../../../API.md)
- [Dynamics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/dynamics/actions.ts#L202`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/dynamics/actions.ts#L202)

<!-- END GENERATED -->
