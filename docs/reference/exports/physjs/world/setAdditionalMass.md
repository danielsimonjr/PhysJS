[PhysJS Reference](../../index.md) / [World](index.md) / setAdditionalMass

# setAdditionalMass

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/colliders.ts:983`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/colliders.ts#L983)

**Usage**

```ts
setAdditionalMass(world, body, value)
```

`setAdditionalMass(world, body, value)` adds ballast mass (kg) on top of the collider-derived mass of the body that `body` names: a number stores that scalar addition, an object stores full `ColliderMassProperties` in the authored body frame, and `0` clears the addition.

## Import

```ts
import { setAdditionalMass } from '@danielsimonjr/physjs';
```

## Details

- Units: `mass` in kilograms (kg), `inertia` in kg m^2, `centroid` in metres. A scalar `value` must be a finite number > 0; `0` clears, while negatives, `Infinity` and `NaN` throw `RangeError`.
- A scalar addition preserves the colliders' radius of gyration: the collider-derived inertia is scaled by `1 + value / mass` about the body origin, centre and principal axes. With no collider mass, the body becomes a point mass that translates but has no angular response (infinite principal inertia and zero inverse).
- The object form accepts exactly the keys `mass`, `centroid`, `inertia`, `rotation` (stored as `mass`, `inertia`, then optional `centroid` and `rotation`); an unknown key throws `TypeError`. `inertia` holds one principal value in a 2-D world and three in a 3-D world, all positive and finite. `centroid` is the added mass's offset from the body origin; `rotation` is a normalized quaternion `[w, x, y, z]` for the 3-D spatial inertia tensor only and throws `RangeError` in a 2-D world.
- On a `massFrame: 'automatic'` body the mass frame refits to the new centre of mass (a far-off ballast shifts the frame). On a principal-frame body the compound centre of mass must stay at the body origin, so an unbalanced `centroid` throws `RangeError: compound centre of mass must be the body origin; use addColliders or contributesMass: false`.
- The edit is atomic: validation and the compound checks run before any write, so a rejected call leaves the mass, mass frame and stored addition unchanged. On success impulses are cleared and the body is woken.
- The stored addition survives collider edits (`setColliderMass`, `removeCollider`, `setColliderShapes`), a `setBodyType` detour through static and back, and `snapshot` / `restore`. It round trips through scenarios as an asset `additionalMass` key; an instance may override it with a number, and `0` drops it.
- A stale or foreign `BodyHandle` throws `RangeError: body handle N is stale or not from this world`, and a body that is not dynamic throws `RangeError: expected dynamic body`.
- Companions: `getAdditionalMass` reads back the stored addition, `getMass` / `getBodyMassProperties` / `getBodyMassFrame` expose the aggregate that includes it, and `setColliderMass` changes a collider's own mass.

### TypeScript signatures

```ts
function setAdditionalMass(world: World, body: BodyHandle, value: number | ColliderMassProperties): void
```

## Examples

Additional imports for these examples

```ts
import { addBody, addCollider, createWorld, getAdditionalMass, getBodyMassFrame, getMass, getBodyMassProperties, removeCollider, restore, setAdditionalMass, setColliderMass, snapshot } from '@danielsimonjr/physjs';
```

### Basic Examples

A scalar addition joins the collider mass and scales the radius of gyration: mass 2 kg with inertia 1 kg m^2 plus 1 kg gives mass 3 kg and inertia 1.5 kg m^2.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', massFrame: 'automatic' });
addCollider(world, body, { shape: { type: 'circle', radius: 1 }, density: 1, massOverride: 2 });
setAdditionalMass(world, body, 1);
console.log(getMass(world, body).toFixed(6));
console.log(getBodyMassProperties(world, body).principalInertia[0].toFixed(6));
console.log(getAdditionalMass(world, body));
```
**Out[1]=**
```text
3.000000
1.500000
1
```

Full collider mass properties are stored as a normalized record with keys mass, inertia, then optional centroid and rotation.

**In[2]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', massFrame: 'automatic' });
addCollider(world, body, { shape: { type: 'circle', radius: 1 }, density: 1, massOverride: 2 });
setAdditionalMass(world, body, { mass: 1, inertia: [2] });
console.log(getMass(world, body).toFixed(6));
console.log(getBodyMassProperties(world, body).principalInertia[0].toFixed(6));
console.log(JSON.stringify(getAdditionalMass(world, body)));
```
**Out[2]=**
```text
3.000000
3.000000
{"mass":1,"inertia":[2]}
```

### Scope

The addition is per body, not per collider: it survives removing the collider, leaving a 1 kg point mass with no angular response.

**In[3]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', massFrame: 'automatic' });
const collider = addCollider(world, body, { shape: { type: 'circle', radius: 1 }, density: 1, massOverride: 2 });
setAdditionalMass(world, body, 1);
removeCollider(world, collider);
console.log(getMass(world, body).toFixed(6));
console.log(getBodyMassProperties(world, body).principalInertia[0] === Infinity);
```
**Out[3]=**
```text
1.000000
true
```

The object form works with no collider geometry: the mass frame stays at the origin for a centred addition.

**In[4]:=**
```ts
const world = createWorld({ dims: 2 });
const body = addBody(world, { type: 'dynamic', massFrame: 'automatic' });
setAdditionalMass(world, body, { mass: 1, inertia: [0.5] });
console.log(getMass(world, body).toFixed(6));
console.log(getBodyMassProperties(world, body).principalInertia[0].toFixed(6));
console.log(getBodyMassFrame(world, body).position[0].toFixed(6));
```
**Out[4]=**
```text
1.000000
0.500000
0.000000
```

### Properties and Relations

Added properties live in the authored body frame: a 1 kg disc at x = -1 plus 1 kg at centroid (1, 0) with inertia 2 kg m^2 gives mass 2 kg, mass frame at x = 0 and principal inertia 4.5 kg m^2; 0 clears the addition.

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

The addition persists through collider mass edits: raising the 2 kg collider to 4 kg keeps the stored 1 kg addition and gives mass 5 kg, inertia 2.5 kg m^2.

**In[6]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', massFrame: 'automatic' });
const collider = addCollider(world, body, { shape: { type: 'circle', radius: 1 }, density: 1, massOverride: 2 });
setAdditionalMass(world, body, 1);
setColliderMass(world, collider, 4);
console.log(getMass(world, body).toFixed(6));
console.log(getAdditionalMass(world, body));
console.log(getBodyMassProperties(world, body).principalInertia[0].toFixed(6));
```
**Out[6]=**
```text
5.000000
1
2.500000
```

### Possible Issues

Only dynamic bodies can hold an addition; a static body (or kinematic body) throws.

**In[7]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'static' });
try {
  setAdditionalMass(world, body, 1);
} catch (e) {
  console.log(e.name + ': ' + e.message);
}
```
**Out[7]=**
```text
RangeError: expected dynamic body
```

Invalid additions are rejected atomically: a rejected call changes neither the stored addition nor the mass.

**In[8]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic' });
addCollider(world, body, { shape: { type: 'circle', radius: 1 }, density: 1, massOverride: 1 });
setAdditionalMass(world, body, 1);
try {
  setAdditionalMass(world, body, -1);
} catch (e) {
  console.log(e.name + ': ' + e.message);
}
try {
  setAdditionalMass(world, body, { mass: 1, inertia: [1], w: 2 });
} catch (e) {
  console.log(e.name + ': ' + e.message);
}
console.log(getAdditionalMass(world, body));
console.log(getMass(world, body).toFixed(6));
```
**Out[8]=**
```text
RangeError: massOverride.mass must be a finite number > 0; got -1
TypeError: massOverride has no field "w"; known fields: mass, centroid, inertia, rotation
1
2.000000
```

On a principal-frame body an unbalanced centroid throws and stores nothing.

**In[9]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic' });
try {
  setAdditionalMass(world, body, { mass: 1, centroid: [1, 0], inertia: [1] });
} catch (e) {
  console.log(e.name + ': ' + e.message);
}
console.log(getAdditionalMass(world, body));
```
**Out[9]=**
```text
RangeError: compound centre of mass must be the body origin; use addColliders or contributesMass: false
0
```

## See Also

See [`getAdditionalMass`](getAdditionalMass.md) for reading the stored addition, [`getMass`](getMass.md), [`getBodyMassProperties`](getBodyMassProperties.md) and [`getBodyMassFrame`](getBodyMassFrame.md) for the aggregate mass results it feeds, [`setColliderMass`](setColliderMass.md) for changing a collider's own mass, and [`snapshot`](snapshot.md) for checkpoints that carry the addition.

[`getAdditionalMass`](getAdditionalMass.md) · [`getMass`](getMass.md) · [`getBodyMassProperties`](../dynamics/getBodyMassProperties.md) · [`getBodyMassFrame`](getBodyMassFrame.md) · [`setColliderMass`](setColliderMass.md) · [`snapshot`](snapshot.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/colliders.ts#L983`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/colliders.ts#L983)

<!-- END GENERATED -->
