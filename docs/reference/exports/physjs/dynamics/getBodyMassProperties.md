[PhysJS Reference](../../index.md) / [Dynamics](index.md) / getBodyMassProperties

# getBodyMassProperties

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/dynamics/mass-properties.ts:47`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/dynamics/mass-properties.ts#L47)

**Usage**

```ts
getBodyMassProperties(world, body)
```

`getBodyMassProperties(world, body)` returns a detached snapshot of a body's mass, principal moments of inertia and world-space impulse response, including motion locks, as a `BodyMassProperties` object.

## Import

```ts
import { getBodyMassProperties } from '@danielsimonjr/physjs';
```

## Details

- `mass` is in kg; `principalInertia` and `effectiveAngularInertia` are in kg m²; the inverse quantities are in kg⁻¹ and kg⁻¹ m⁻². `mass`, `inverseMass`, `principalInertia` and `inversePrincipalInertia` are the stored values and ignore axis locks; the three `effective*` members include them.
- In 2D, `effectiveInverseMass` has two entries, the principal arrays have one (the z axis) and both matrices are 1×1. In 3D the arrays have three entries and both matrices are 3×3, indexed by row then column in world axes.
- `effectiveWorldInverseInertia` rotates the stored inverse principal moments into world axes through the body's current rotation, applies translation, rotation and per-axis locks, and mirrors one triangle so the matrix is exactly symmetric. A locked angular axis has a zero row and column.
- `effectiveAngularInertia` is the pseudoinverse of that matrix on the mobile angular subspace in kg m²: in 2D it is the reciprocal of the z inverse inertia, or 0 when the body cannot rotate; in 3D eigenvalues at or below 1e-12 times the largest absolute matrix entry count as immobile. A 0 marks a direction that cannot rotate, not a body with no inertia.
- A static body, a kinematic body, or a dynamic body that has no mass yet reports `mass` as `Infinity`, `inverseMass` as 0 and zero response. Infinite principal moments report a 0 inverse and a zero row in the world matrices.
- The call is pure inspection: it writes no field, wakes nothing and leaves the world unchanged, so it is safe to read through a `snapshot`. The returned object is detached: writing to it does not change the body, and it does not update after later changes. Read it again after changing mass, rotation or locks.
- The body is read through `requireSlot`, so a removed or foreign handle throws `RangeError: body handle N is stale or not from this world`.
- Companions: `effectiveMassAtPoint` contracts the same tensor to a scalar for one point and direction, `getBodyMassFrame` gives the pose of the principal frame, and `setMassProperties` and `setAxisLocks` change what this call reads.

### TypeScript signatures

```ts
function getBodyMassProperties(world: World, body: BodyHandle): BodyMassProperties
```

## Examples

Additional imports for these examples

```ts
import { addBody, createWorld, getBodyMassProperties, removeBody, setAxisLocks, setMassProperties, setRotation } from '@danielsimonjr/physjs';
```

### Basic Examples

Read the properties of a 2D dynamic body with mass 3 kg and inertia 2 kg m².

**In[1]:=**
```ts
const world = createWorld({ dims: 2 });
const body = addBody(world, { type: 'dynamic', mass: 3, inertia: [2] });
console.log(JSON.stringify(getBodyMassProperties(world, body)));
```
**Out[1]=**
```text
{"mass":3,"inverseMass":0.3333333333333333,"effectiveInverseMass":[0.3333333333333333,0.3333333333333333],"principalInertia":[2],"inversePrincipalInertia":[0.5],"effectiveWorldInverseInertia":[[0.5]],"effectiveAngularInertia":[[2]]}
```

### Scope

In 3D, rotate a body and lock one translation axis: `principalInertia` keeps the authored values, the world matrices carry those moments permuted by the rotation, and the locked y axis reads 0 in `effectiveInverseMass`.

**In[2]:=**
```ts
const world = createWorld({ dims: 3 });
const body = addBody(world, {
  type: 'dynamic',
  mass: 2,
  inertia: [1, 2, 4],
  rotation: [0.5, 0.5, 0.5, 0.5],
});
setAxisLocks(world, body, { translation: [false, true, false] });
const p = getBodyMassProperties(world, body);
console.log(
  JSON.stringify({
    inverseMass: p.inverseMass,
    effectiveInverseMass: p.effectiveInverseMass,
    principalInertia: p.principalInertia,
    effectiveWorldInverseInertia: p.effectiveWorldInverseInertia,
    effectiveAngularInertia: p.effectiveAngularInertia,
  })
);
```
**Out[2]=**
```text
{"inverseMass":0.5,"effectiveInverseMass":[0.5,0,0.5],"principalInertia":[1,2,4],"effectiveWorldInverseInertia":[[0.25,0,0],[0,1,0],[0,0,0.5]],"effectiveAngularInertia":[[4,0,0],[0,1,0],[0,0,2]]}
```

An infinite principal moment keeps `Infinity` in `principalInertia` and stores a 0 inverse, and the world matrix follows the body's rotation. `JSON.stringify` turns the infinite moment into `null`.

**In[3]:=**
```ts
const world = createWorld({ dims: 3 });
const body = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 2, Infinity] });
const free = getBodyMassProperties(world, body);
setRotation(world, body, [0.5, 0.5, 0.5, 0.5]);
const rotated = getBodyMassProperties(world, body);
console.log(JSON.stringify({
  principal: free.principalInertia,
  inversePrincipal: free.inversePrincipalInertia,
  angular: free.effectiveAngularInertia,
  rotatedInverse: rotated.effectiveWorldInverseInertia,
}));
```
**Out[3]=**
```text
{"principal":[1,2,null],"inversePrincipal":[1,0.5,0],"angular":[[1,0,0],[0,2,0],[0,0,0]],"rotatedInverse":[[0,0,0],[0,1,0],[0,0,0.5]]}
```

### Properties and Relations

On a free 3D body, `effectiveWorldInverseInertia` and `effectiveAngularInertia` are matrix inverses (their product is the identity), and locking a rotation axis zeros that row and column in both.

**In[4]:=**
```ts
const world = createWorld({ dims: 3 });
const body = addBody(world, { type: 'dynamic', mass: 4, inertia: [1, 2, 5], rotation: [0.5, 0.5, 0.5, 0.5] });
const free = getBodyMassProperties(world, body);
const mul = (A, B) => A.map((r) => B[0].map((_, j) => Math.round(r.reduce((s, v, k) => s + v * B[k][j], 0) * 1e12) / 1e12));
setAxisLocks(world, body, { rotation: [false, true, false] });
const locked = getBodyMassProperties(world, body);
console.log(JSON.stringify({ massProduct: free.mass * free.inverseMass, freeIdentity: mul(free.effectiveWorldInverseInertia, free.effectiveAngularInertia), lockedRow1: locked.effectiveAngularInertia[1], lockedProd: mul(locked.effectiveWorldInverseInertia, locked.effectiveAngularInertia) }));
```
**Out[4]=**
```text
{"massProduct":1,"freeIdentity":[[1,0,0],[0,1,0],[0,0,1]],"lockedRow1":[0,0,0],"lockedProd":[[1,0,0],[0,0,0],[0,0,1]]}
```

The returned object is a detached snapshot: mutating it does not change the body, and later `setMassProperties` calls do not update the earlier snapshot.

**In[5]:=**
```ts
const world = createWorld({ dims: 2 });
const body = addBody(world, { type: 'dynamic', mass: 2, inertia: [3] });
const snap = getBodyMassProperties(world, body);
snap.principalInertia[0] = 999;
setMassProperties(world, body, 5, [6]);
const fresh = getBodyMassProperties(world, body);
console.log(JSON.stringify({ snapMass: snap.mass, freshMass: fresh.mass, freshInertia: fresh.principalInertia }));
```
**Out[5]=**
```text
{"snapMass":2,"freshMass":5,"freshInertia":[6]}
```

### Possible Issues

A static body reports mass as `Infinity`, `inverseMass` as 0 and zero response. Note that `JSON.stringify` turns `Infinity` into `null`, so check `mass === Infinity` directly.

**In[6]:=**
```ts
const world = createWorld({ dims: 2 });
const body = addBody(world, { type: 'static' });
const p = getBodyMassProperties(world, body);
console.log(JSON.stringify({ isInfiniteMass: p.mass === Infinity, jsonMass: JSON.parse(JSON.stringify({ mass: p.mass })).mass, inverseMass: p.inverseMass, effectiveInverseMass: p.effectiveInverseMass, effectiveAngularInertia: p.effectiveAngularInertia }));
```
**Out[6]=**
```text
{"isInfiniteMass":true,"jsonMass":null,"inverseMass":0,"effectiveInverseMass":[0,0],"effectiveAngularInertia":[[0]]}
```

A removed or foreign handle is stale and throws instead of returning a snapshot.

**In[7]:=**
```ts
const world = createWorld({ dims: 2 });
const body = addBody(world, { type: 'dynamic', mass: 1 });
removeBody(world, body);
try {
  getBodyMassProperties(world, body);
} catch (e) {
  console.log(e.name + ': ' + e.message);
}
```
**Out[7]=**
```text
RangeError: body handle 0 is stale or not from this world
```

## See Also

See [`BodyMassProperties`](BodyMassProperties.md) for the shape this call returns, [`effectiveMassAtPoint`](effectiveMassAtPoint.md) for the scalar response at a point, and [`setMassProperties`](setMassProperties.md) and [`setAxisLocks`](setAxisLocks.md), which change the reported values.

[`BodyMassProperties`](BodyMassProperties.md) · [`effectiveMassAtPoint`](effectiveMassAtPoint.md) · [`setMassProperties`](../world/setMassProperties.md) · [`setAxisLocks`](../world/setAxisLocks.md) · [`getBodyMassFrame`](../world/getBodyMassFrame.md)

## Reference

- [Public API index](../../../API.md)
- [Dynamics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/dynamics/mass-properties.ts#L47`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/dynamics/mass-properties.ts#L47)

<!-- END GENERATED -->
