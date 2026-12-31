[PhysJS Reference](../../index.md) / [World](index.md) / getAdditionalMass

# getAdditionalMass

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/colliders.ts:1003`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/colliders.ts#L1003)

**Usage**

```ts
getAdditionalMass(world, body)
```

`getAdditionalMass(world, body)` reads the mass added on top of the collider-derived mass of the body that `handle` names: a number in kilograms when a scalar addition is stored, `0` when none is stored, and a detached copy of the stored collider mass properties otherwise.

## Import

```ts
import { getAdditionalMass } from '@danielsimonjr/physjs';
```

## Details

- The mass is in kilograms (kg). In the full-properties form, `inertia` is in kg m^2 about the authored `centroid`, the `centroid` is in metres in the authored body frame, and `rotation` is a normalized quaternion `[w, x, y, z]`; `rotation` applies only in a 3-D world.
- The return type mirrors what `setAdditionalMass` stored: a `number` -- `0` when no addition is present, otherwise the scalar addition -- or a full `ColliderMassProperties` record. `inertia` holds one principal value in a 2-D world and three in a 3-D world.
- The stored record is a normalized copy of the authored input: keys appear in the order `mass`, `inertia`, then optional `centroid` and `rotation`, and an unnormalized `rotation` quaternion is normalized at set time. Reading after `JSON.stringify` therefore shows that key order.
- The returned properties object is a detached `structuredClone`: editing its `centroid`, `inertia` or `rotation` never changes the world. To change the addition, call `setAdditionalMass` again.
- The handle is checked before any read. Throws `RangeError` when the handle is stale -- for example after `removeBody` -- or was not created by this world.
- Any live body of any type can be read, but only dynamic bodies can hold an addition (`setAdditionalMass` throws `RangeError: expected dynamic body` otherwise), so a static or kinematic body always reads `0`.
- Related: `setAdditionalMass` (writes, and `0` clears), `getMass` / `getBodyMassProperties` / `getBodyMassFrame` (aggregate mass, which includes the addition), `snapshot` / `restore` (checkpoints carry the addition).

### TypeScript signatures

```ts
function getAdditionalMass(world: World, body: BodyHandle): number | ColliderMassProperties
```

## Examples

Additional imports for these examples

```ts
import { addBody, addCollider, createWorld, getAdditionalMass, getBodyMassFrame, getBodyMassProperties, getMass, removeBody, restore, setAdditionalMass, snapshot } from '@danielsimonjr/physjs';
```

### Basic Examples

A body with no addition reads 0; after a scalar addition the same number in kg comes back.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 2 });
console.log(getAdditionalMass(world, body));
setAdditionalMass(world, body, 1.5);
console.log(getAdditionalMass(world, body));
```
**Out[1]=**
```text
0
1.5
```

Full collider mass properties come back as one normalized record with keys mass, inertia, centroid.

**In[2]:=**
```ts
const world = createWorld({ dims: 3 });
const body = addBody(world, { type: 'dynamic', massFrame: 'automatic' });
setAdditionalMass(world, body, { mass: 2, inertia: [1.5, 2.5, 3.5], centroid: [0, 1, 0] });
console.log(JSON.stringify(getAdditionalMass(world, body)));
```
**Out[2]=**
```text
{"mass":2,"inertia":[1.5,2.5,3.5],"centroid":[0,1,0]}
```

### Scope

The returned record is a detached copy; editing it leaves the stored addition untouched.

**In[3]:=**
```ts
const world = createWorld({ dims: 2 });
const body = addBody(world, { type: 'dynamic', massFrame: 'automatic' });
setAdditionalMass(world, body, { mass: 1, centroid: [1, 0], inertia: [2] });
const copy = getAdditionalMass(world, body);
copy.centroid[0] = 4;
console.log(JSON.stringify([copy.centroid, getAdditionalMass(world, body).centroid]));
```
**Out[3]=**
```text
[[4,0],[1,0]]
```

A scalar addition reads back as a number and a full record reads back as an object.

**In[4]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 2 });
setAdditionalMass(world, body, 2);
const scalar = getAdditionalMass(world, body);
setAdditionalMass(world, body, { mass: 1, inertia: [0.5] });
const props = getAdditionalMass(world, body);
console.log(JSON.stringify([typeof scalar, typeof props]));
```
**Out[4]=**
```text
["number","object"]
```

### Properties and Relations

The addition joins the collider mass: a 1 kg disc at x = -1 plus 1 kg at centroid (1, 0) with inertia 2 kg m^2 gives mass 2 kg, mass frame at x = 0 and principal inertia 4.5 kg m^2.

**In[5]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', massFrame: 'automatic' });
addCollider(world, body, { shape: { type: 'circle', radius: 1 }, density: 1 / Math.PI, offset: [-1, 0] });
setAdditionalMass(world, body, { mass: 1, centroid: [1, 0], inertia: [2] });
console.log(getMass(world, body).toFixed(6));
console.log(getBodyMassFrame(world, body).position[0].toFixed(6));
console.log(getBodyMassProperties(world, body).principalInertia[0].toFixed(6));
setAdditionalMass(world, body, 0);
console.log(getAdditionalMass(world, body));
```
**Out[5]=**
```text
2.000000
0.000000
4.500000
0
```

A snapshot carries the addition: clearing it and then restoring the checkpoint puts the record back.

**In[6]:=**
```ts
const world = createWorld({ dims: 2 });
const body = addBody(world, { type: 'dynamic', massFrame: 'automatic' });
setAdditionalMass(world, body, { mass: 1, centroid: [1, 0], inertia: [2] });
const st = snapshot(world);
setAdditionalMass(world, body, 0);
restore(world, st);
console.log(JSON.stringify(getAdditionalMass(world, body)));
```
**Out[6]=**
```text
{"mass":1,"inertia":[2],"centroid":[1,0]}
```

### Possible Issues

Reading a static body always gives 0, and writing an addition to it throws; only dynamic bodies can hold an addition.

**In[7]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'static' });
console.log(getAdditionalMass(world, body));
try {
  setAdditionalMass(world, body, 1);
} catch (e) {
  console.log(e.name + ': ' + e.message);
}
```
**Out[7]=**
```text
0
RangeError: expected dynamic body
```

After removeBody the handle is stale and the read throws a RangeError.

**In[8]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 2 });
setAdditionalMass(world, body, 0.5);
removeBody(world, body);
try {
  getAdditionalMass(world, body);
} catch (e) {
  console.log(e.name);
}
```
**Out[8]=**
```text
RangeError
```

## See Also

See [`setAdditionalMass`](setAdditionalMass.md) for writing and clearing the addition, [`getMass`](getMass.md), [`getBodyMassProperties`](getBodyMassProperties.md) and [`getBodyMassFrame`](getBodyMassFrame.md) for the aggregate mass that includes it, and [`snapshot`](snapshot.md) for checkpoints that carry it.

[`setAdditionalMass`](setAdditionalMass.md) · [`getMass`](getMass.md) · [`getBodyMassProperties`](../dynamics/getBodyMassProperties.md) · [`getBodyMassFrame`](getBodyMassFrame.md) · [`snapshot`](snapshot.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/colliders.ts#L1003`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/colliders.ts#L1003)

<!-- END GENERATED -->
