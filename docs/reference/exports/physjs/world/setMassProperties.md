[PhysJS Reference](../../index.md) / [World](index.md) / setMassProperties

# setMassProperties

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/mobility.ts:164`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/mobility.ts#L164)

**Usage**

```ts
setMassProperties(world, body, mass, inertia)
```

`setMassProperties(world, body, mass, inertia)` sets the mass, in kg, and the principal moments of inertia, in kg m^2, of a dynamic body.

## Import

```ts
import { setMassProperties } from '@danielsimonjr/physjs';
```

## Details

- `inertia` is `[Ix, Iy, Iz]` in the body frame in 3-D, and `[Iz]` in 2-D.
- The values replace the values from the colliders. The next change of a mass-bearing collider computes them from the colliders again.
- With a moment of `Infinity`, torques and impulses cannot change the spin about that body axis. A spin that exists continues. The mass must be finite.
- The centre of mass does not change. It stays at the body position.
- The body wakes, and its stored contact impulses are cleared. The velocities do not change.
- The function does not check if the moments are possible for a real body.
- A mass or a moment that is not greater than 0 throws a `RangeError`. So does a body that is not dynamic.
- A body handle holds a slot index and a generation, but no world identity. A handle from another world can name an unrelated live body of `world`. The call then uses that body and does not throw. A handle that names no live body of `world` throws a `RangeError`.

### TypeScript signatures

```ts
function setMassProperties(world: World, body: BodyHandle, mass: number, inertia: NumericInput): void
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, addCollider, applyAngularImpulse, applyForce, createWorld, getAngularVelocity, getBodyMassProperties, getLinearVelocity, getMass, setDensity, setMassProperties, step } from '@danielsimonjr/physjs';
```

### Basic Examples

Set 4 kg and 2 kg m^2.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic' });
setMassProperties(world, body, 4, [2]);
const { mass, principalInertia } = getBodyMassProperties(world, body);
assert.deepEqual([mass, principalInertia], [4, [2]]);
console.log(mass, principalInertia);
```
**Out[1]=**
```text
4 [2]
```

### Scope

In 3-D, infinite moments about x and z let the body turn only about its y axis.

**In[2]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(world, { type: 'dynamic' });
setMassProperties(world, body, 1, [Infinity, 2, Infinity]);
applyAngularImpulse(world, body, [4, 4, 4]);
const w = getAngularVelocity(world, body);
assert.deepEqual(w, [0, 2, 0]);
console.log(w);
```
**Out[2]=**
```text
[0,2,0]
```

### Properties and Relations

A force of 8 N on 4 kg gives 2 m/s after 1 s.

**In[3]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
setMassProperties(world, body, 4, [1]);
applyForce(world, body, [8, 0]);
step(world, 1);
const v = getLinearVelocity(world, body);
assert.deepEqual(v, [2, 0]);
console.log(v);
```
**Out[3]=**
```text
[2,0]
```

### Possible Issues

A later collider edit removes the values. The mass changes from 50 kg to 2 kg.

**In[4]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic' });
const h = addCollider(world, body, { shape: { type: 'rectangle', halfExtents: [0.5, 0.5] }, density: 1 });
setMassProperties(world, body, 50, [1]);
const set = getMass(world, body);
setDensity(world, h, 2);
const edited = getMass(world, body);
assert.deepEqual([set, edited], [50, 2]);
console.log([set, edited]);
```
**Out[4]=**
```text
[50,2]
```

A handle carries no world identity. The handle from world `a` changes the unrelated first body of world `b` to 9 kg.

**In[5]:=**
```ts
const a = createWorld({ dims: 2, gravity: [0, 0] });
const b = createWorld({ dims: 2, gravity: [0, 0] });
const fromA = addBody(a, { type: 'dynamic', mass: 1 });
const other = addBody(b, { type: 'dynamic', mass: 1 });
setMassProperties(b, fromA, 9, [1]);
const masses = [getMass(a, fromA), getMass(b, other)];
assert.deepEqual(masses, [1, 9]);
console.log(masses);
```
**Out[5]=**
```text
[1,9]
```

## See Also

See [`getBodyMassProperties`](../dynamics/getBodyMassProperties.md), [`getMass`](getMass.md), [`setAdditionalMass`](setAdditionalMass.md) to add to the collider mass, and [`setDensity`](setDensity.md).

[`getBodyMassProperties`](../dynamics/getBodyMassProperties.md) · [`getMass`](getMass.md) · [`setAdditionalMass`](setAdditionalMass.md) · [`setDensity`](setDensity.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/mobility.ts#L164`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/mobility.ts#L164)

<!-- END GENERATED -->
