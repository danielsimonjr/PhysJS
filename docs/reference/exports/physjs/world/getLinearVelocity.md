[PhysJS Reference](../../index.md) / [World](index.md) / getLinearVelocity

# getLinearVelocity

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/bodies.ts:295`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/bodies.ts#L295)

**Usage**

```ts
getLinearVelocity(world, body, out?)
```

`getLinearVelocity(world, body, out?)` reads a body's world-frame linear velocity in m/s: a three-component vector `[vx, vy, vz]` in 3-D, or the two-component planar form `[vx, vy]` in a 2-D world.

## Import

```ts
import { getLinearVelocity } from '@danielsimonjr/physjs';
```

## Details

- The result is a 3-vector `[vx, vy, vz]` in m/s in world axes. In a `dims: 2` world the motion is confined to the plane z = 0, so the result is `[vx, vy]`; the stored z component is held at 0 and dropped by the projection.
- It is a generated `FieldGetter` over the `linearVelocity` column of `BODY_FIELDS`, the same table that backs `setLinearVelocity`, `getAngularVelocity`, `getPosition` and `getRotation`. A fresh body reads `[0, 0, 0]` (3-D) or `[0, 0]` (2-D). By definition from `BODY_FIELDS`, an integrated velocity: it is advanced by `step`, not given directly per tick.
- Without `out` the getter returns a new array each call, so mutating the result never affects the body. With `out` (any `NumericOutput`, such as `Float64Array`), the getter writes the components into `out` and returns it, so a simulation loop can reuse one buffer. An `out` shorter than the component count throws `TypeError: linearVelocity needs an out array of length 3` (length 2 in 2-D).
- Reading works for every body type: static, dynamic, `kinematic-position` and `kinematic-velocity`. Only the matching setter is restricted by type - `setLinearVelocity` must be zero on a type that does not integrate velocity, such as a static body.
- `setLinearVelocity` writes the field after checking each component against the `finite` rule (rejecting `NaN` and `Infinity` with a `RangeError` named `linearVelocity[k]`), then re-applies mobility constraints and wakes the body. `getLinearVelocity` performs no checks and no wake.
- The body is resolved through `requireSlot`, so a removed, stale or foreign handle throws `RangeError: body handle N is stale or not from this world`.
- Companions: `setLinearVelocity` writes the field, `applyForce`, `applyImpulse` and `applyDrag` change it through the step, `getAngularVelocity` reads rotational motion, and `getPosition` reads the pose the velocity integrates.

### TypeScript signatures

```ts
function getLinearVelocity(world: World, handle: BodyHandle): number[]
function getLinearVelocity<T extends NumericOutput>(world: World, handle: BodyHandle, out: T): T
```

## Examples

Additional imports for these examples

```ts
import { addBody, createWorld, getLinearVelocity, removeBody, setLinearVelocity } from '@danielsimonjr/physjs';
```

### Basic Examples

Read the linear velocity of a fresh 3-D body (all zeros), set it, and read it back.

**In[1]:=**
```ts
const world = createWorld({ dims: 3 });
const body = addBody(world, { type: 'dynamic', mass: 1 });
console.log(JSON.stringify(getLinearVelocity(world, body)));
setLinearVelocity(world, body, [3, -2, 0.5]);
console.log(JSON.stringify(getLinearVelocity(world, body)));
```
**Out[1]=**
```text
[0,0,0]
[3,-2,0.5]
```

In a 2-D world the linear velocity is the planar `[vx, vy]` form.

**In[2]:=**
```ts
const world = createWorld({ dims: 2 });
const body = addBody(world, { type: 'dynamic', mass: 1 });
setLinearVelocity(world, body, [3, -4]);
console.log(JSON.stringify(Array.from(getLinearVelocity(world, body))));
```
**Out[2]=**
```text
[3,-4]
```

### Scope

Reuse an allocation-free `Float64Array` out buffer across repeated reads; the getter writes into it and returns the same array.

**In[3]:=**
```ts
const world = createWorld({ dims: 3 });
const body = addBody(world, { type: 'dynamic', mass: 1 });
setLinearVelocity(world, body, [3, -2, 0.5]);
const out = new Float64Array(3);
const a = getLinearVelocity(world, body, out);
const b = getLinearVelocity(world, body, out);
console.log(JSON.stringify(Array.from(out)), a === b);
```
**Out[3]=**
```text
[3,-2,0.5] true
```

In a 2-D world the out buffer needs exactly two components for `[vx, vy]`.

**In[4]:=**
```ts
const world = createWorld({ dims: 2 });
const body = addBody(world, { type: 'dynamic', mass: 1 });
setLinearVelocity(world, body, [3, -4]);
const out = new Float64Array(2);
console.log(JSON.stringify(Array.from(getLinearVelocity(world, body, out))), out[0], out[1]);
```
**Out[4]=**
```text
[3,-4] 3 -4
```

### Properties and Relations

Without `out` each call returns a new array: mutating a returned value leaves the body unchanged, and later reads do not reflect it.

**In[5]:=**
```ts
const world = createWorld({ dims: 3 });
const body = addBody(world, { type: 'dynamic', mass: 1 });
setLinearVelocity(world, body, [3, -2, 0.5]);
const velocity = getLinearVelocity(world, body);
velocity[0] = 99;
console.log(JSON.stringify(getLinearVelocity(world, body)));
```
**Out[5]=**
```text
[3,-2,0.5]
```

Reading is unrestricted by body type, while setting is not: a static body reads as zeros even though `setLinearVelocity` rejects a non-zero value.

**In[6]:=**
```ts
const world = createWorld({ dims: 3 });
const body = addBody(world, { type: 'static' });
console.log(JSON.stringify(getLinearVelocity(world, body)));
try {
  setLinearVelocity(world, body, [1, 0, 0]);
} catch (e) {
  console.log(e.name + ': ' + e.message);
}
```
**Out[6]=**
```text
[0,0,0]
RangeError: linearVelocity must be zero on a static body, which does not integrate velocity
```

### Possible Issues

An `out` array shorter than the component count is rejected instead of silently truncating.

**In[7]:=**
```ts
const world = createWorld({ dims: 3 });
const body = addBody(world, { type: 'dynamic', mass: 1 });
try {
  getLinearVelocity(world, body, new Float64Array(2));
} catch (e) {
  console.log(e.name + ': ' + e.message);
}
```
**Out[7]=**
```text
TypeError: linearVelocity needs an out array of length 3
```

In a 2-D world a one-component out buffer is short too: the planar form has two components.

**In[8]:=**
```ts
const world = createWorld({ dims: 2 });
const body = addBody(world, { type: 'dynamic', mass: 1 });
try {
  getLinearVelocity(world, body, new Float64Array(1));
} catch (e) {
  console.log(e.name + ': ' + e.message);
}
```
**Out[8]=**
```text
TypeError: linearVelocity needs an out array of length 2
```

A removed body's handle is stale: `getLinearVelocity` throws instead of returning zeros.

**In[9]:=**
```ts
const world = createWorld({ dims: 2 });
const body = addBody(world, { type: 'dynamic', mass: 1 });
removeBody(world, body);
try {
  getLinearVelocity(world, body);
} catch (e) {
  console.log(e.name + ': ' + e.message);
}
```
**Out[9]=**
```text
RangeError: body handle 0 is stale or not from this world
```

## See Also

See [`setLinearVelocity`](setLinearVelocity.md) for the writing side of the same field, [`getAngularVelocity`](getAngularVelocity.md) for rotational motion, [`applyForce`](applyForce.md), [`applyImpulse`](applyImpulse.md) and [`applyDrag`](applyDrag.md) for changing it through a step, and [`getPosition`](getPosition.md) for the pose it integrates.

[`setLinearVelocity`](setLinearVelocity.md) · [`getAngularVelocity`](getAngularVelocity.md) · [`applyForce`](../dynamics/applyForce.md) · [`applyImpulse`](../dynamics/applyImpulse.md) · [`applyDrag`](../dynamics/applyDrag.md) · [`getPosition`](getPosition.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/bodies.ts#L295`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/bodies.ts#L295)

<!-- END GENERATED -->
