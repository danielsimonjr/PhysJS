[PhysJS Reference](../../index.md) / [World](index.md) / setGravityScale

# setGravityScale

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/mobility.ts:191`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/mobility.ts#L191)

**Usage**

```ts
setGravityScale(world, body, scale)
```

`setGravityScale(world, body, scale)` sets a per-body multiplier on the world gravity: every step accelerates a dynamic body by `gravity * scale` in m/s^2, where the store default of 1 uses gravity unchanged; 0 makes the body weightless and a negative scale inverts gravity for that body.

## Import

```ts
import { setGravityScale } from '@danielsimonjr/physjs';
```

## Details

- The multiplier is dimensionless. A dynamic body with linear velocity `v`, linear damping `c` and gravity `g` moves per step by `v' = (v + (g * scale) * dt) / (1 + c * dt)` exactly; `setDamping` sets `c` separately.
- The scale reaches every world axis: the acceleration is `a[k] = gravity[k] * scale` in each of the `dims` components, next to the force term `F / m`.
- The store default is 1. `addBody` leaves the value at 1 unless the descriptor carries `gravityScale`; `setGravityScale` writes the slot directly.
- The value persists across body-type changes: `setBodyType` clears mass, inertia, velocities, loads and locks but writes nothing to `gravityScale`, so a type that returns to `dynamic` re-integrates with the stored scale.
- The call wakes a sleeping body (a `wake` event is queued) and resets its sleep timer to zero.
- The call accepts any live body, including static and kinematic bodies; only dynamic bodies integrate gravity, so the change is inert on non-dynamic types until the body returns to `dynamic`.
- In Box2D backed worlds a dynamic body with zero inverse mass is inactive: `boxGravity` keeps the configured value beside the world, writes 0 into the field so gravity is skipped, and restores the configured value on refit.
- The handle is checked before the scale. Throws `TypeError` when `scale` is not a number, and `RangeError` when it is not a finite number (`NaN`, `Infinity`); nothing is written when a check fails. A stale or foreign handle throws `RangeError: body handle N is stale or not from this world`.
- Related: `setGravity` (sets the world gravity that all scales multiply), `setDamping` (per-body damping coefficients), `setMassProperties` (mass override), `sleepBody` / `isSleeping` (sleep control), `step`.

### TypeScript signatures

```ts
function setGravityScale(world: World, body: BodyHandle, scale: number): void
```

## Examples

Additional imports for these examples

```ts
import { addBody, createWorld, getBodyType, getLinearVelocity, isSleeping, removeBody, setGravity, setGravityScale, setLinearVelocity, sleepBody, step } from '@danielsimonjr/physjs';
```

### Basic Examples

Scale 0.5 halves and scale 2 doubles the gravity acceleration over one step.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, -10] });
const half = addBody(world, { type: 'dynamic', mass: 1 });
const doubled = addBody(world, { type: 'dynamic', mass: 1, gravityScale: 2 });
setGravityScale(world, half, 0.5);
step(world, 0.1);
console.log(JSON.stringify([getLinearVelocity(world, half), getLinearVelocity(world, doubled)]));
```
**Out[1]=**
```text
[[0,-0.5],[0,-2]]
```

A negative scale inverts gravity for the body; scale 0 makes it weightless.

**In[2]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, -10, 0] });
const inverted = addBody(world, { type: 'dynamic', mass: 1, gravityScale: -0.5 });
const still = addBody(world, { type: 'dynamic', mass: 1, gravityScale: 0 });
step(world, 0.1);
console.log(JSON.stringify([getLinearVelocity(world, inverted), getLinearVelocity(world, still)]));
```
**Out[2]=**
```text
[[0,0.5,0],[0,0,0]]
```

### Scope

The multiplier persists across steps and accumulates with them.

**In[3]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, -10] });
const quarter = addBody(world, { type: 'dynamic', mass: 1, gravityScale: 0.25 });
const full = addBody(world, { type: 'dynamic', mass: 1 });
step(world, 0.1);
step(world, 0.1);
console.log(JSON.stringify([getLinearVelocity(world, quarter), getLinearVelocity(world, full)]));
```
**Out[3]=**
```text
[[0,-0.5],[0,-2]]
```

Changing the scale mid-flight changes the acceleration from the next step.

**In[4]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, -10] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
setLinearVelocity(world, body, [0, -1]);
setGravityScale(world, body, 0);
step(world, 0.5);
setGravityScale(world, body, -1);
step(world, 0.5);
console.log(JSON.stringify(getLinearVelocity(world, body)));
```
**Out[4]=**
```text
[0,4]
```

### Properties and Relations

`setGravity` changes gravity for every body; the per-body scales on `a` and `b` keep multiplying it independently.

**In[5]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const a = addBody(world, { type: 'dynamic', mass: 1, gravityScale: 0.5 });
const b = addBody(world, { type: 'dynamic', mass: 1 });
setGravity(world, [0, -10]);
step(world, 0.1);
console.log(JSON.stringify([getLinearVelocity(world, a), getLinearVelocity(world, b)]));
```
**Out[5]=**
```text
[[0,-0.5],[0,-1]]
```

The call wakes a sleeping body and resets its sleep timer, but writes no velocity.

**In[6]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, -10] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
sleepBody(world, body);
console.log(isSleeping(world, body), JSON.stringify(getLinearVelocity(world, body)));
setGravityScale(world, body, 0.5);
console.log(isSleeping(world, body), JSON.stringify(getLinearVelocity(world, body)));
```
**Out[6]=**
```text
true [0,0]
false [0,0]
```

### Possible Issues

Non-numbers and non-finite values throw before any value is stored.

**In[7]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
const attempt = (scale) => {
  try {
    setGravityScale(world, body, scale);
  } catch (e) {
    console.log(e.name + ': ' + e.message);
  }
};
attempt('2');
attempt(NaN);
attempt(Infinity);
console.log(String(world.bodies.fields.gravityScale[0]));
setGravityScale(world, body, 0.5);
console.log(String(world.bodies.fields.gravityScale[0]));
```
**Out[7]=**
```text
TypeError: gravityScale must be a number; got string
RangeError: gravityScale must be a finite number; got NaN
RangeError: gravityScale must be a finite number; got Infinity
1
0.5
```

Static bodies accept the call but never move; a removed body has a stale handle.

**In[8]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, -10] });
const s = addBody(world, { type: 'static' });
setGravityScale(world, s, 3);
step(world, 0.2);
console.log(JSON.stringify(getLinearVelocity(world, s)));
console.log(String(world.bodies.fields.gravityScale[0]));
console.log(getBodyType(world, s));
const d = addBody(world, { type: 'dynamic', mass: 1 });
removeBody(world, d);
try {
  setGravityScale(world, d, 1);
} catch (e) {
  console.log(e.name);
}
```
**Out[8]=**
```text
[0,0]
3
static
RangeError
```

## See Also

See [`setGravity`](setGravity.md) for the world gravity that the scale multiplies, [`setDamping`](setDamping.md) for per-body damping, [`setMassProperties`](setMassProperties.md) for a mass override, and [`step`](step.md) for when the scaled gravity acts.

[`setGravity`](setGravity.md) · [`setDamping`](setDamping.md) · [`setMassProperties`](setMassProperties.md) · [`step`](step.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/mobility.ts#L191`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/mobility.ts#L191)

<!-- END GENERATED -->
