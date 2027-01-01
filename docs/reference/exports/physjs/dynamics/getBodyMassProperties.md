[PhysJS Reference](../../index.md) / [Dynamics](index.md) / getBodyMassProperties

# getBodyMassProperties

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/dynamics/mass-properties.ts:52`](https://github.com/danielsimonjr/PhysJS/blob/1f192722cc935fb4669351a697abcc017e898335/functions/src/dynamics/mass-properties.ts#L52)

**Usage**

```ts
getBodyMassProperties(world, body)
```

`getBodyMassProperties(world, body)` returns a `BodyMassProperties` record: the mass, the principal moments, and the world-frame response of `body` to impulses, with its axis locks applied.

## Import

```ts
import { getBodyMassProperties } from '@danielsimonjr/physjs';
```

## Details

- `mass` is in kg and `inverseMass` is its reciprocal. A static or kinematic body, and a dynamic body without a finite mass, has a `mass` of `Infinity` and an `inverseMass` of 0.
- `principalInertia` and `inversePrincipalInertia` are in the principal frame of the body, which is the frame of `getRotation`. With `massFrame: 'automatic'`, `inertiaTensor` or `setMassProperties`, this frame can differ from the authored frame. They have 3 entries in 3-D and 1 entry, about z, in 2-D.
- `effectiveInverseMass` has one entry for each world axis. A locked translation axis gives 0.
- `effectiveWorldInverseInertia` is `R I^-1 R^T` as rows of a symmetric matrix, with zero rows and columns for locked rotation axes. In 2-D it is a 1 x 1 matrix.
- `effectiveAngularInertia` is the pseudoinverse of that matrix, in kg m^2. A direction without response gives 0, not `Infinity`.
- In 3-D, `rawInertiaTensor` is the optional symmetric tensor in body coordinates, given as rows. An authored full tensor or a moment vector with a zero or infinite moment can supply this property.
- When you supply three principal moments to `setMassProperties`, the existing mass-frame orientation stays. The moments use its axes.
- If the mass frame is turned and a moment is `Infinity`, there is no finite matrix in body coordinates. The `rawInertiaTensor` property is absent. With aligned frames, the raw diagonal can include `Infinity`.
- When Box replay applies a recorded mass command, the command clears the earlier `rawInertiaTensor`.
- `setBodyType` with a new type, `removeBody` and each mass computation from the colliders clear `rawInertiaTensor`. A later `setMassProperties` replaces or clears it.
- The record is a copy of the current state. The function does not change the world. Contacts and joints are not included.
- A body handle holds a slot index and a generation, but no world identity. A handle from another world can name an unrelated live body of `world`. The call then uses that body and does not throw. A handle that names no live body of `world` throws `RangeError: body handle <h> is not a live body in this world`.

### TypeScript signatures

```ts
function getBodyMassProperties(world: World, body: BodyHandle): BodyMassProperties
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, addCollider, applyImpulse, createWorld, getBodyMassProperties, getLinearVelocity, setAxisLocks, setBodyType, setMassProperties } from '@danielsimonjr/physjs';
```

### Basic Examples

A planar body of 2 kg and 4 kg m^2 has the inverse values 0.5 and 0.25.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 2, inertia: [4] });
const p = getBodyMassProperties(world, body);
assert.deepEqual([p.mass, p.inverseMass], [2, 0.5]);
assert.deepEqual([p.principalInertia, p.inversePrincipalInertia], [[4], [0.25]]);
console.log([p.mass, p.inverseMass, p.principalInertia[0], p.inversePrincipalInertia[0]]);
```
**Out[1]=**
```text
[2,0.5,4,0.25]
```

### Scope

A turn of pi/2 about z moves the body x axis to world y. The moment of 1 kg m^2 then responds about world y, and 2 kg m^2 about world x.

**In[2]:=**
```ts
const world = createWorld({ dims: 3 });
const half = Math.PI / 4;
const body = addBody(world, {
  type: 'dynamic',
  mass: 1,
  inertia: [1, 2, 4],
  rotation: [Math.cos(half), 0, 0, Math.sin(half)],
});
const m = getBodyMassProperties(world, body).effectiveWorldInverseInertia;
const diagonal = m.map((row, i) => row[i]);
assert.ok([0.5, 1, 0.25].every((x, i) => Math.abs(diagonal[i] - x) < 1e-12));
console.log(diagonal.map((x) => x.toFixed(6)));
```
**Out[2]=**
```text
["0.500000","1.000000","0.250000"]
```

Read back a full tensor of 9 numbers. The small difference between the entries 1 and 1.0000002 is averaged to 1.0000001.

**In[3]:=**
```ts
const world = createWorld({ dims: 3 });
const body = addBody(world, { type: 'dynamic', mass: 1 });
setMassProperties(world, body, 1, [1, 0, 0, 0, 3, 1, 0, 1.0000002, 3]);
const { rawInertiaTensor: raw } = getBodyMassProperties(world, body);
assert.deepEqual(raw[0], [1, 0, 0]);
assert.equal(raw[1][2], raw[2][1]);
assert.ok(Math.abs(raw[1][2] - 1.0000001) < 1e-12);
console.log(raw.map((row) => row.map((x) => x.toFixed(7))));
```
**Out[3]=**
```text
[["1.0000000","0.0000000","0.0000000"],["0.0000000","3.0000000","1.0000001"],["0.0000000","1.0000001","3.0000000"]]
```

### Properties and Relations

An impulse of 1 N s changes the velocity by `effectiveInverseMass`. With a lock on x the response is `[0, 0.5]`.

**In[4]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 2 });
setAxisLocks(world, body, { translation: [true, false] });
const { effectiveInverseMass } = getBodyMassProperties(world, body);
applyImpulse(world, body, [1, 1]);
const v = getLinearVelocity(world, body);
assert.deepEqual(effectiveInverseMass, [0, 0.5]);
assert.deepEqual(v, effectiveInverseMass);
console.log(effectiveInverseMass);
```
**Out[4]=**
```text
[0,0.5]
```

The lock on y removes the y row and column. The effective inertia about y is 0, and the free axes keep 1 and 4 kg m^2.

**In[5]:=**
```ts
const world = createWorld({ dims: 3 });
const body = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 2, 4] });
setAxisLocks(world, body, { rotation: [false, true, false] });
const m = getBodyMassProperties(world, body).effectiveAngularInertia;
const diagonal = m.map((row, i) => row[i]);
assert.ok([1, 0, 4].every((x, i) => Math.abs(diagonal[i] - x) < 1e-9));
console.log(diagonal.map((x) => Math.abs(x).toFixed(6)));
```
**Out[5]=**
```text
["1.000000","0.000000","4.000000"]
```

For a body without locks and without an authored rotation, `effectiveAngularInertia` is equal to the authored tensor. The entries on the y row are 0, 3 and 1 kg m^2.

**In[6]:=**
```ts
const world = createWorld({ dims: 3 });
const inertiaTensor = [1, 0, 0, 0, 3, 1, 0, 1, 3];
const body = addBody(world, { type: 'dynamic', mass: 1, inertiaTensor });
const { rawInertiaTensor: raw, effectiveAngularInertia: m } = getBodyMassProperties(world, body);
assert.deepEqual(raw[1], [0, 3, 1]);
assert.ok(m.every((row, i) => row.every((x, k) => Math.abs(x - raw[i][k]) < 1e-9)));
console.log(raw[1], m[1].map((x) => Math.abs(x).toFixed(6)));
```
**Out[6]=**
```text
[0,3,1] ["0.000000","3.000000","1.000000"]
```

### Possible Issues

A static body has infinite mass, but its `effectiveAngularInertia` is 0. Read a 0 there as no response, not as no resistance.

**In[7]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const wall = addBody(world, { type: 'static' });
const p = getBodyMassProperties(world, wall);
assert.equal(p.mass, Infinity);
assert.deepEqual(p.effectiveAngularInertia, [[0]]);
console.log(String(p.mass), p.effectiveAngularInertia);
```
**Out[7]=**
```text
Infinity [[0]]
```

The authored tensor does not stay after a mass computation or a type change. The entry of 3 kg m^2 is there at first. A solid cube of 8 kg then removes the tensor from one body, and `setBodyType` removes it from the other body.

**In[8]:=**
```ts
const world = createWorld({ dims: 3 });
const inertiaTensor = [1, 0, 0, 0, 3, 1, 0, 1, 3];
const first = addBody(world, { type: 'dynamic', mass: 1, inertiaTensor });
const second = addBody(world, { type: 'dynamic', mass: 1, inertiaTensor });
const entry = getBodyMassProperties(world, first).rawInertiaTensor[1][1];
addCollider(world, first, { shape: { type: 'box', halfExtents: [1, 1, 1] }, density: 1 });
setBodyType(world, second, 'static');
const { mass } = getBodyMassProperties(world, first);
const present = [first, second].map((body) => 'rawInertiaTensor' in getBodyMassProperties(world, body));
assert.equal(entry, 3);
assert.ok(Math.abs(mass - 8) < 1e-9);
assert.deepEqual(present, [false, false]);
console.log(entry, mass.toFixed(6), present);
```
**Out[8]=**
```text
3 8.000000 [false,false]
```

A handle carries no world identity. A handle from world `a` reads the 9 kg of the unrelated first body of world `b`.

**In[9]:=**
```ts
const a = createWorld({ dims: 2 });
const b = createWorld({ dims: 2 });
const fromA = addBody(a, { type: 'dynamic', mass: 1 });
addBody(b, { type: 'dynamic', mass: 9 });
const { mass } = getBodyMassProperties(b, fromA);
assert.equal(mass, 9);
console.log(mass);
```
**Out[9]=**
```text
9
```

## See Also

See [`BodyMassProperties`](BodyMassProperties.md) for the record, [`effectiveMassAtPoint`](effectiveMassAtPoint.md) for the response at a point, [`getMass`](../world/getMass.md) for the mass only, and [`setAxisLocks`](../world/setAxisLocks.md) for the locks.

[`BodyMassProperties`](BodyMassProperties.md) · [`effectiveMassAtPoint`](effectiveMassAtPoint.md) · [`getMass`](../world/getMass.md) · [`setAxisLocks`](../world/setAxisLocks.md)

## Reference

- [Public API index](../../../API.md)
- [Dynamics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/dynamics/mass-properties.ts#L52`](https://github.com/danielsimonjr/PhysJS/blob/1f192722cc935fb4669351a697abcc017e898335/functions/src/dynamics/mass-properties.ts#L52)

<!-- END GENERATED -->
