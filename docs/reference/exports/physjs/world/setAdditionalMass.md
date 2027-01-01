[PhysJS Reference](../../index.md) / [World](index.md) / setAdditionalMass

# setAdditionalMass

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/colliders.ts:1135`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/world/colliders.ts#L1135)

**Usage**

```ts
setAdditionalMass(world, body, value)
```

`setAdditionalMass(world, body, value)` adds mass to the mass that a dynamic body gets from its colliders. `value` is a mass in kg, or a record `{ mass, inertia, centroid?, rotation? }`.

## Import

```ts
import { setAdditionalMass } from '@danielsimonjr/physjs';
```

## Details

- A number keeps the centre of mass and the radius of gyration: the inertia grows by the factor `1 + value / colliderMass`.
- A number on a body without mass-bearing colliders gives the body the mass `value` and infinite inertia. The body can move but it cannot turn.
- A record adds its own inertia, in kg m^2, about its own `centroid`, in the authored body frame. The total must keep the centre of mass and the principal axes of the body, or `massFrame` must be `"automatic"`.
- The value stays when colliders change. A later call replaces it. The value 0 removes it.
- The body wakes, and the stored contact impulses are cleared. The value 0 on a body without an addition does nothing.
- The total replaces an explicit `mass` of the body descriptor and values from `setMassProperties`, because it starts from the colliders.
- A body that is not dynamic throws a `RangeError`. A negative or non-finite mass throws a `RangeError`.
- A body handle holds a slot index and a generation, but no world identity. A handle from another world can name an unrelated live body of `world`. The call then uses that body and does not throw. A handle that names no live body of `world` throws a `RangeError`.

### TypeScript signatures

```ts
function setAdditionalMass(world: World, body: BodyHandle, value: number | ColliderMassProperties): void
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, addCollider, createWorld, getAdditionalMass, getBodyMassProperties, getMass, setAdditionalMass } from '@danielsimonjr/physjs';
```

### Basic Examples

Add 3 kg to a square of 1 kg. The mass is 4 kg.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic' });
addCollider(world, body, { shape: { type: 'rectangle', halfExtents: [0.5, 0.5] }, density: 1 });
const own = getMass(world, body);
setAdditionalMass(world, body, 3);
const mass = getMass(world, body);
assert.equal(own, 1);
assert.equal(mass, 4);
console.log(mass);
```
**Out[1]=**
```text
4
```

### Scope

A record adds its own moment. The square has 1/6 kg m^2, and the record adds 2 kg m^2 for a total of 2.166667.

**In[2]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic' });
addCollider(world, body, { shape: { type: 'rectangle', halfExtents: [0.5, 0.5] }, density: 1 });
const own = getBodyMassProperties(world, body).principalInertia[0];
assert.ok(Math.abs(own - 1 / 6) < 1e-12);
setAdditionalMass(world, body, { mass: 1, inertia: [2] });
const { mass, principalInertia } = getBodyMassProperties(world, body);
assert.equal(mass, 2);
assert.ok(Math.abs(principalInertia[0] - 13 / 6) < 1e-12);
console.log(mass, principalInertia[0].toFixed(6));
```
**Out[2]=**
```text
2 2.166667
```

### Properties and Relations

A number keeps the radius of gyration. The ratio of inertia to mass stays 1/6 = 0.166667.

**In[3]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic' });
addCollider(world, body, { shape: { type: 'rectangle', halfExtents: [0.5, 0.5] }, density: 1 });
const ratio = () => {
  const { mass, principalInertia } = getBodyMassProperties(world, body);
  return principalInertia[0] / mass;
};
const before = ratio();
setAdditionalMass(world, body, 3);
const after = ratio();
assert.ok(Math.abs(before - 1 / 6) < 1e-12 && Math.abs(after - 1 / 6) < 1e-12);
console.log(before.toFixed(6), after.toFixed(6));
```
**Out[3]=**
```text
0.166667 0.166667
```

### Possible Issues

The function ignores an explicit body mass of 5 kg. Without colliders the mass becomes 2 kg, and after the value 0 it is `Infinity`.

**In[4]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 5 });
setAdditionalMass(world, body, 2);
const added = getMass(world, body);
setAdditionalMass(world, body, 0);
const cleared = getMass(world, body);
assert.equal(added, 2);
assert.equal(cleared, Infinity);
console.log(added, String(cleared));
```
**Out[4]=**
```text
2 Infinity
```

A body handle carries no world identity. A handle from world `a` adds 3 kg to the unrelated first body of world `b`.

**In[5]:=**
```ts
const a = createWorld({ dims: 2, gravity: [0, 0] });
const b = createWorld({ dims: 2, gravity: [0, 0] });
const fromA = addBody(a, { type: 'dynamic' });
const other = addBody(b, { type: 'dynamic' });
setAdditionalMass(b, fromA, 3);
const added = [getAdditionalMass(a, fromA), getAdditionalMass(b, other)];
assert.deepEqual(added, [0, 3]);
console.log(added);
```
**Out[5]=**
```text
[0,3]
```

## See Also

See [`getAdditionalMass`](getAdditionalMass.md) to read the value, [`setMassProperties`](setMassProperties.md) to set the full mass, [`setDensity`](setDensity.md), and [`getBodyMassProperties`](../dynamics/getBodyMassProperties.md).

[`getAdditionalMass`](getAdditionalMass.md) · [`setMassProperties`](setMassProperties.md) · [`setDensity`](setDensity.md) · [`getBodyMassProperties`](../dynamics/getBodyMassProperties.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/colliders.ts#L1135`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/world/colliders.ts#L1135)

<!-- END GENERATED -->
