[PhysJS Reference](../../index.md) / [Dynamics](index.md) / getBodyMassProperties

# getBodyMassProperties

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/dynamics/mass-properties.ts:47`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/dynamics/mass-properties.ts#L47)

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

- `mass` is in kg and `inverseMass` is its reciprocal. A static or kinematic body has a `mass` of `Infinity` and an `inverseMass` of 0.
- `principalInertia` and `inversePrincipalInertia` are in the principal frame of the body, which is the frame of `getRotation`. With `massFrame: 'automatic'` this frame can differ from the authored frame. They have 3 entries in 3-D and 1 entry, about z, in 2-D.
- `effectiveInverseMass` has one entry for each world axis. A locked translation axis gives 0.
- `effectiveWorldInverseInertia` is `R I^-1 R^T` as rows of a symmetric matrix, with zero rows and columns for locked rotation axes. In 2-D it is a 1 x 1 matrix.
- `effectiveAngularInertia` is the pseudoinverse of that matrix, in kg m^2. A direction without response gives 0, not `Infinity`.
- The record is a copy of the current state. The function does not change the world. Contacts and joints are not included.
- A body handle holds a slot index and a generation, but no world identity. A handle from another world can name an unrelated live body of `world`. The call then uses that body and does not throw. A handle that names no live body of `world` throws a `RangeError`.

### TypeScript signatures

```ts
function getBodyMassProperties(world: World, body: BodyHandle): BodyMassProperties
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, applyImpulse, createWorld, getBodyMassProperties, getLinearVelocity, setAxisLocks } from '@danielsimonjr/physjs';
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

### Properties and Relations

An impulse of 1 N s changes the velocity by `effectiveInverseMass`. With a lock on x the response is `[0, 0.5]`.

**In[3]:=**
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
**Out[3]=**
```text
[0,0.5]
```

The lock on y removes the y row and column. The effective inertia about y is 0, and the free axes keep 1 and 4 kg m^2.

**In[4]:=**
```ts
const world = createWorld({ dims: 3 });
const body = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 2, 4] });
setAxisLocks(world, body, { rotation: [false, true, false] });
const m = getBodyMassProperties(world, body).effectiveAngularInertia;
const diagonal = m.map((row, i) => row[i]);
assert.ok([1, 0, 4].every((x, i) => Math.abs(diagonal[i] - x) < 1e-9));
console.log(diagonal.map((x) => Math.abs(x).toFixed(6)));
```
**Out[4]=**
```text
["1.000000","0.000000","4.000000"]
```

### Possible Issues

A static body has infinite mass, but its `effectiveAngularInertia` is 0. Read a 0 there as no response, not as no resistance.

**In[5]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const wall = addBody(world, { type: 'static' });
const p = getBodyMassProperties(world, wall);
assert.equal(p.mass, Infinity);
assert.deepEqual(p.effectiveAngularInertia, [[0]]);
console.log(String(p.mass), p.effectiveAngularInertia);
```
**Out[5]=**
```text
Infinity [[0]]
```

A handle carries no world identity. A handle from world `a` reads the 9 kg of the unrelated first body of world `b`.

**In[6]:=**
```ts
const a = createWorld({ dims: 2 });
const b = createWorld({ dims: 2 });
const fromA = addBody(a, { type: 'dynamic', mass: 1 });
addBody(b, { type: 'dynamic', mass: 9 });
const { mass } = getBodyMassProperties(b, fromA);
assert.equal(mass, 9);
console.log(mass);
```
**Out[6]=**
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
- Source [`functions/src/dynamics/mass-properties.ts#L47`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/dynamics/mass-properties.ts#L47)

<!-- END GENERATED -->
