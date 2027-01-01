[PhysJS Reference](../../index.md) / [World](index.md) / getAdditionalMass

# getAdditionalMass

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/colliders.ts:1147`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/world/colliders.ts#L1147)

**Usage**

```ts
getAdditionalMass(world, body)
```

`getAdditionalMass(world, body)` returns the mass that `setAdditionalMass` added to a body: a number in kg, a record of mass properties, or 0 when no mass was added.

## Import

```ts
import { getAdditionalMass } from '@danielsimonjr/physjs';
```

## Details

- The result has the form of the stored value. A number stays a number, and a record has `mass`, `inertia` and the optional `centroid` and `rotation`.
- The result does not include the mass of the colliders. `getMass` returns the total.
- A record is a copy. A change of it does not change the world.
- The function accepts a body of each type. A static body gives 0 when no mass was added.
- A body handle holds a slot index and a generation, but no world identity. A handle from another world can name an unrelated live body of `world`. The call then uses that body and does not throw. A handle that names no live body of `world` throws a `RangeError`.

### TypeScript signatures

```ts
function getAdditionalMass(world: World, body: BodyHandle): number | ColliderMassProperties
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, addCollider, createWorld, getAdditionalMass, getMass, setAdditionalMass } from '@danielsimonjr/physjs';
```

### Basic Examples

Read an addition of 3 kg.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic' });
setAdditionalMass(world, body, 3);
const added = getAdditionalMass(world, body);
assert.equal(added, 3);
console.log(added);
```
**Out[1]=**
```text
3
```

### Scope

A record comes back as a record.

**In[2]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic' });
setAdditionalMass(world, body, { mass: 2, inertia: [5] });
const added = getAdditionalMass(world, body);
assert.deepEqual(added, { mass: 2, inertia: [5] });
console.log(added);
```
**Out[2]=**
```text
{"mass":2,"inertia":[5]}
```

### Properties and Relations

The total mass is the collider mass plus the addition: 1 + 3 = 4 kg.

**In[3]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic' });
addCollider(world, body, { shape: { type: 'rectangle', halfExtents: [0.5, 0.5] }, density: 1 });
setAdditionalMass(world, body, 3);
const values = [getAdditionalMass(world, body), getMass(world, body)];
assert.deepEqual(values, [3, 4]);
console.log(values);
```
**Out[3]=**
```text
[3,4]
```

### Possible Issues

The mass of the body descriptor is not an addition. The result is 0 for a body of 5 kg.

**In[4]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 5 });
const added = getAdditionalMass(world, body);
assert.equal(added, 0);
console.log(added);
```
**Out[4]=**
```text
0
```

A body handle carries no world identity. A handle from world `a` reads the 7 kg of the unrelated first body of world `b`.

**In[5]:=**
```ts
const a = createWorld({ dims: 2, gravity: [0, 0] });
const b = createWorld({ dims: 2, gravity: [0, 0] });
const fromA = addBody(a, { type: 'dynamic' });
const other = addBody(b, { type: 'dynamic' });
setAdditionalMass(b, other, 7);
const added = getAdditionalMass(b, fromA);
assert.equal(added, 7);
console.log(added);
```
**Out[5]=**
```text
7
```

## See Also

See [`setAdditionalMass`](setAdditionalMass.md) to change the value, [`getMass`](getMass.md) for the total, and [`getBodyMassProperties`](../dynamics/getBodyMassProperties.md).

[`setAdditionalMass`](setAdditionalMass.md) · [`getMass`](getMass.md) · [`getBodyMassProperties`](../dynamics/getBodyMassProperties.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/colliders.ts#L1147`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/world/colliders.ts#L1147)

<!-- END GENERATED -->
