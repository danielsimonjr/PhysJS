[PhysJS Reference](../../index.md) / [Dynamics](index.md) / BodyMassProperties

# BodyMassProperties

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/dynamics/mass-properties.ts:10`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/dynamics/mass-properties.ts#L10)

**Usage**

```ts
interface BodyMassProperties
```

`interface BodyMassProperties` is the record that `getBodyMassProperties` returns. It holds the mass, the principal moments, and the world-frame response of one body to impulses.

## Import

```ts
import type { BodyMassProperties } from '@danielsimonjr/physjs';
```

## Details

- The record is a copy. Later changes of the body do not change it.
- The names with `effective` include the axis locks of the body. The other names do not.
- The vectors and matrices have 3 axes in 3-D. In 2-D the translation part has 2 axes and the rotation part has 1 axis, about z.
- Contacts and joints are not included.
- When you supply three principal moments to `setMassProperties`, the existing mass-frame orientation stays. The moments use its axes.
- If the mass frame is turned and a moment is `Infinity`, there is no finite matrix in body coordinates. The `rawInertiaTensor` property is absent. With aligned frames, the raw diagonal can include `Infinity`.
- When Box replay applies a recorded mass command, the command clears the earlier `rawInertiaTensor`.

### TypeScript signatures

```ts
interface BodyMassProperties
```

## Public Members

<a id="member-mass"></a>
- `readonly mass: number` — Mass in kg. `Infinity` for a static or kinematic body, and for a dynamic body without a finite mass.
<a id="member-inversemass"></a>
- `readonly inverseMass: number` — `1 / mass`, in 1/kg. 0 for an infinite mass.
<a id="member-effectiveinversemass"></a>
- `readonly effectiveInverseMass: number[]` — One value in 1/kg for each world translation axis. A locked axis has 0.
<a id="member-principalinertia"></a>
- `readonly principalInertia: number[]` — Principal moments in the frame of `getRotation`, in kg m^2. With `massFrame: 'automatic'`, `inertiaTensor` or `setMassProperties`, this frame can differ from the authored frame. The array has 3 values in 3-D, 1 value in 2-D.
<a id="member-inverseprincipalinertia"></a>
- `readonly inversePrincipalInertia: number[]` — Reciprocals of the principal moments, in 1/(kg m^2). An infinite moment gives 0.
<a id="member-effectiveworldinverseinertia"></a>
- `readonly effectiveWorldInverseInertia: number[][]` — World-frame inverse inertia `R I^-1 R^T` with locked axes removed, as rows then columns, in 1/(kg m^2).
<a id="member-effectiveangularinertia"></a>
- `readonly effectiveAngularInertia: number[][]` — Pseudoinverse of `effectiveWorldInverseInertia` on the axes that can turn, in kg m^2. An axis without response has 0.
<a id="member-rawinertiatensor"></a>
- `readonly rawInertiaTensor?: number[][]` — In 3-D, `rawInertiaTensor` is the optional symmetric tensor in body coordinates, given as rows. An authored full tensor or a moment vector with a zero or infinite moment can supply this property. A change of body type, body removal or a mass computation from colliders clears the stored tensor.

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, createWorld, getBodyMassProperties, getMass, setAxisLocks, setMassProperties } from '@danielsimonjr/physjs';
```

### Basic Examples

The record of a planar body of 2 kg and 4 kg m^2.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 2, inertia: [4] });
const record = getBodyMassProperties(world, body);
assert.deepEqual(record, {
  mass: 2,
  inverseMass: 0.5,
  effectiveInverseMass: [0.5, 0.5],
  principalInertia: [4],
  inversePrincipalInertia: [0.25],
  effectiveWorldInverseInertia: [[0.25]],
  effectiveAngularInertia: [[4]],
});
console.log(record);
```
**Out[1]=**
```text
{"mass":2,"inverseMass":0.5,"effectiveInverseMass":[0.5,0.5],"principalInertia":[4],"inversePrincipalInertia":[0.25],"effectiveWorldInverseInertia":[[0.25]],"effectiveAngularInertia":[[4]]}
```

### Scope

In 3-D the rotation part has 3 axes: 3 moments and a 3 x 3 matrix.

**In[2]:=**
```ts
const world = createWorld({ dims: 3 });
const body = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 2, 4] });
const { principalInertia, effectiveWorldInverseInertia: m } = getBodyMassProperties(world, body);
assert.deepEqual(principalInertia, [1, 2, 4]);
assert.deepEqual([m.length, m[0].length], [3, 3]);
console.log(principalInertia, [m.length, m[0].length]);
```
**Out[2]=**
```text
[1,2,4] [3,3]
```

A body with an `inertiaTensor` has the authored rows in `rawInertiaTensor`. Its principal moments are 1, 2 and 4 kg m^2.

**In[3]:=**
```ts
const world = createWorld({ dims: 3 });
const inertiaTensor = [1, 0, 0, 0, 3, 1, 0, 1, 3];
const body = addBody(world, { type: 'dynamic', mass: 1, inertiaTensor });
const { rawInertiaTensor, principalInertia } = getBodyMassProperties(world, body);
const moments = principalInertia.toSorted((a, b) => a - b);
assert.deepEqual(rawInertiaTensor, [[1, 0, 0], [0, 3, 1], [0, 1, 3]]);
assert.ok([1, 2, 4].every((x, i) => Math.abs(moments[i] - x) < 1e-9));
console.log(rawInertiaTensor, moments.map((x) => x.toFixed(6)));
```
**Out[3]=**
```text
[[1,0,0],[0,3,1],[0,1,3]] ["1.000000","2.000000","4.000000"]
```

### Properties and Relations

A rotation lock changes the `effective` values only. The principal moment stays 4 kg m^2 and the effective response is 0.

**In[4]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1, inertia: [4] });
setAxisLocks(world, body, { rotation: true });
const { principalInertia, effectiveWorldInverseInertia } = getBodyMassProperties(world, body);
assert.deepEqual(principalInertia, [4]);
assert.deepEqual(effectiveWorldInverseInertia, [[0]]);
console.log(principalInertia, effectiveWorldInverseInertia);
```
**Out[4]=**
```text
[4] [[0]]
```

### Possible Issues

The record does not follow the body. It still shows 1 kg after the mass changes to 5 kg.

**In[5]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1, inertia: [1] });
const record = getBodyMassProperties(world, body);
setMassProperties(world, body, 5, [1]);
const masses = [record.mass, getMass(world, body)];
assert.deepEqual(masses, [1, 5]);
console.log(masses);
```
**Out[5]=**
```text
[1,5]
```

`rawInertiaTensor` is not in each record. Three moments that can be inverted give no tensor. The singular moments `[1, 0, 4]` give a tensor with the diagonal 1, 0, 4.

**In[6]:=**
```ts
const world = createWorld({ dims: 3 });
const body = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 2, 4] });
const ordinary = getBodyMassProperties(world, body);
setMassProperties(world, body, 1, [1, 0, 4]);
const { rawInertiaTensor } = getBodyMassProperties(world, body);
assert.equal('rawInertiaTensor' in ordinary, false);
assert.deepEqual(rawInertiaTensor, [[1, 0, 0], [0, 0, 0], [0, 0, 4]]);
console.log('rawInertiaTensor' in ordinary, rawInertiaTensor);
```
**Out[6]=**
```text
false [[1,0,0],[0,0,0],[0,0,4]]
```

## See Also

See [`getBodyMassProperties`](getBodyMassProperties.md), which returns this record, [`setMassProperties`](../world/setMassProperties.md) to set the values, and [`effectiveMassAtPoint`](effectiveMassAtPoint.md) for one point and direction.

[`getBodyMassProperties`](getBodyMassProperties.md) · [`setMassProperties`](../world/setMassProperties.md) · [`effectiveMassAtPoint`](effectiveMassAtPoint.md)

## Reference

- [Public API index](../../../API.md)
- [Dynamics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/dynamics/mass-properties.ts#L10`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/dynamics/mass-properties.ts#L10)

<!-- END GENERATED -->
