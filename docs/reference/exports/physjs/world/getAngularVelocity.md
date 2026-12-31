[PhysJS Reference](../../index.md) / [World](index.md) / getAngularVelocity

# getAngularVelocity

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/bodies.ts:297`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/bodies.ts#L297)

**Usage**

```ts
getAngularVelocity(world, body, out?)
```

`getAngularVelocity(world, body, out?)` reads a body's world-frame angular velocity in rad/s: a three-component vector `[wx, wy, wz]` in 3-D, or the one-component axial form `[omega]` about +z in a 2-D world.

## Import

```ts
import { getAngularVelocity } from '@danielsimonjr/physjs';
```

## Details

- The result is a 3-vector `[wx, wy, wz]` in rad/s in world axes; positive components follow the right-hand rule about +x, +y and +z. In a `dims: 2` world only the z component exists, so the result is `[omega]`, where `omega` is the right-hand-rule spin rate about +z in rad/s.
- It is a generated `FieldGetter` over the `angularVelocity` column of `BODY_FIELDS`, the same table that backs `setAngularVelocity`, `getLinearVelocity` and `getRotation`. A fresh body reads `[0, 0, 0]` (3-D) or `[0]` (2-D).
- Without `out` the getter returns a new array each call, so mutating the result never affects the body. With `out` (any `NumericOutput`, such as `Float64Array`), the getter writes the components into `out` and returns it, so a simulation loop can reuse one buffer. An `out` shorter than the component count throws `TypeError: angularVelocity needs an out array of length 3` (length 1 in 2-D).
- Reading works for every body type: static, dynamic, `kinematic-position` and `kinematic-velocity`. Only the matching setter is restricted by type - `setAngularVelocity` must be zero on a type that does not integrate velocity, such as a static body.
- `setAngularVelocity` writes the field after checking each component against the `finite` rule (rejecting `NaN` and `Infinity` with a `RangeError` named `angularVelocity[k]`), then re-applies mobility constraints and wakes the body. `getAngularVelocity` performs no checks and no wake.
- The body is resolved through `requireSlot`, so a removed, stale or foreign handle throws `RangeError: body handle N is stale or not from this world`.
- Companions: `setAngularVelocity` writes the field, `applyTorque` and `applyAngularImpulse` change it through the step, `getLinearVelocity` reads translational motion, and `getRotation` reads the pose the angular velocity integrates.

### TypeScript signatures

```ts
function getAngularVelocity(world: World, handle: BodyHandle): number[]
function getAngularVelocity<T extends NumericOutput>(world: World, handle: BodyHandle, out: T): T
```

## Examples

Additional imports for these examples

```ts
import { addBody, createWorld, getAngularVelocity, removeBody, setAngularVelocity } from '@danielsimonjr/physjs';
```

### Basic Examples

Read the angular velocity of a fresh 3-D body (all zeros), set it, and read it back.

**In[1]:=**
```ts
const world = createWorld({ dims: 3 });
const body = addBody(world, { type: 'dynamic', mass: 1 });
console.log(JSON.stringify(getAngularVelocity(world, body)));
setAngularVelocity(world, body, [1, -2, 0.5]);
console.log(JSON.stringify(getAngularVelocity(world, body)));
```
**Out[1]=**
```text
[0,0,0]
[1,-2,0.5]
```

In a 2-D world the angular velocity is the one-component axial form about +z.

**In[2]:=**
```ts
const world = createWorld({ dims: 2 });
const body = addBody(world, { type: 'dynamic', mass: 1 });
setAngularVelocity(world, body, [4]);
console.log(JSON.stringify(Array.from(getAngularVelocity(world, body))));
```
**Out[2]=**
```text
[4]
```

### Scope

Reuse an allocation-free `Float64Array` out buffer across repeated reads; the getter writes into it and returns the same array.

**In[3]:=**
```ts
const world = createWorld({ dims: 3 });
const body = addBody(world, { type: 'dynamic', mass: 1 });
setAngularVelocity(world, body, [1, -2, 0.5]);
const out = new Float64Array(3);
const a = getAngularVelocity(world, body, out);
const b = getAngularVelocity(world, body, out);
console.log(JSON.stringify(Array.from(out)), a === b);
```
**Out[3]=**
```text
[1,-2,0.5] true
```

In a 2-D world the out buffer needs exactly one component for the axial z value.

**In[4]:=**
```ts
const world = createWorld({ dims: 2 });
const body = addBody(world, { type: 'dynamic', mass: 1 });
setAngularVelocity(world, body, [5]);
const out = new Float64Array(1);
console.log(JSON.stringify(Array.from(getAngularVelocity(world, body, out))), out[0]);
```
**Out[4]=**
```text
[5] 5
```

### Properties and Relations

Without `out` each call returns a new array: mutating a returned value leaves the body unchanged, and later reads do not reflect it.

**In[5]:=**
```ts
const world = createWorld({ dims: 3 });
const body = addBody(world, { type: 'dynamic', mass: 1 });
setAngularVelocity(world, body, [1, -2, 0.5]);
const spin = getAngularVelocity(world, body);
spin[0] = 99;
console.log(JSON.stringify(getAngularVelocity(world, body)));
```
**Out[5]=**
```text
[1,-2,0.5]
```

Reading is unrestricted by body type, while setting is not: a static body reads as zeros even though `setAngularVelocity` rejects it.

**In[6]:=**
```ts
const world = createWorld({ dims: 3 });
const body = addBody(world, { type: 'static' });
console.log(JSON.stringify(getAngularVelocity(world, body)));
try {
  setAngularVelocity(world, body, [1, 0, 0]);
} catch (e) {
  console.log(e.name + ': ' + e.message);
}
```
**Out[6]=**
```text
[0,0,0]
RangeError: angularVelocity must be zero on a static body, which does not integrate velocity
```

### Possible Issues

An `out` array shorter than the component count is rejected instead of silently truncating.

**In[7]:=**
```ts
const world = createWorld({ dims: 3 });
const body = addBody(world, { type: 'dynamic', mass: 1 });
try {
  getAngularVelocity(world, body, new Float64Array(2));
} catch (e) {
  console.log(e.name + ': ' + e.message);
}
```
**Out[7]=**
```text
TypeError: angularVelocity needs an out array of length 3
```

A removed body's handle is stale: `getAngularVelocity` throws instead of returning zeros.

**In[8]:=**
```ts
const world = createWorld({ dims: 2 });
const body = addBody(world, { type: 'dynamic', mass: 1 });
removeBody(world, body);
try {
  getAngularVelocity(world, body);
} catch (e) {
  console.log(e.name + ': ' + e.message);
}
```
**Out[8]=**
```text
RangeError: body handle 0 is stale or not from this world
```

## See Also

See [`setAngularVelocity`](setAngularVelocity.md) for the writing side of the same field, [`getLinearVelocity`](getLinearVelocity.md) for translational motion, [`applyTorque`](applyTorque.md) and [`applyAngularImpulse`](applyAngularImpulse.md) for changing the spin through a step, and [`getRotation`](getRotation.md) for the pose it integrates.

[`setAngularVelocity`](setAngularVelocity.md) · [`getLinearVelocity`](getLinearVelocity.md) · [`applyTorque`](../dynamics/applyTorque.md) · [`applyAngularImpulse`](../dynamics/applyAngularImpulse.md) · [`getRotation`](getRotation.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/bodies.ts#L297`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/bodies.ts#L297)

<!-- END GENERATED -->
