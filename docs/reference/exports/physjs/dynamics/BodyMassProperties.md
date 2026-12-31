[PhysJS Reference](../../index.md) / [Dynamics](index.md) / BodyMassProperties

# BodyMassProperties

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/dynamics/mass-properties.ts:10`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/dynamics/mass-properties.ts#L10)

**Usage**

```ts
interface BodyMassProperties
```

`BodyMassProperties` is the detached snapshot of a body's mass, principal moments of inertia and impulse response, including axis locks, that `getBodyMassProperties(world, body)` returns.

## Import

```ts
import type { BodyMassProperties } from '@danielsimonjr/physjs';
```

## Details

- `mass` is in kg; `principalInertia` and `effectiveAngularInertia` are in kg m²; the inverse quantities are in kg⁻¹ and kg⁻¹ m⁻². `mass`, `inverseMass`, `principalInertia` and `inversePrincipalInertia` are the stored values and ignore axis locks; the three `effective*` members include them.
- In 2D, `effectiveInverseMass` has two entries, the principal arrays have one (the z axis) and both matrices are 1×1. In 3D the arrays have three entries and both matrices are 3×3, indexed by row then column in world axes.
- A static body, a kinematic body, or a dynamic body that has no mass yet reports `mass` as `Infinity`, `inverseMass` as 0 and zero response. A 0 in `effectiveAngularInertia` marks a direction that cannot rotate, not a body with no inertia.
- The object is a detached view: writing to it does not change the body, and it does not update after later changes. Read it again after changing mass, rotation or locks.

### TypeScript signatures

```ts
interface BodyMassProperties
```

## Public Members

<a id="member-mass"></a>
- `readonly mass: number` — Stored body mass in kg; `Infinity` for a body with no finite mass.
<a id="member-inversemass"></a>
- `readonly inverseMass: number` — Stored inverse mass in kg⁻¹; 0 for a body with infinite mass.
<a id="member-effectiveinversemass"></a>
- `readonly effectiveInverseMass: number[]` — Inverse mass in kg⁻¹ along each world translation axis (`dims` entries); 0 on a locked axis.
<a id="member-principalinertia"></a>
- `readonly principalInertia: number[]` — Principal moments of inertia in kg m² in the solver frame: one entry in 2D, three in 3D.
<a id="member-inverseprincipalinertia"></a>
- `readonly inversePrincipalInertia: number[]` — Stored inverse principal moments in kg⁻¹ m⁻², in the same order as `principalInertia`; 0 for an infinite moment.
<a id="member-effectiveworldinverseinertia"></a>
- `readonly effectiveWorldInverseInertia: number[][]` — Symmetric world-space inverse inertia matrix in kg⁻¹ m⁻², with rotation locks applied. A locked axis has a zero row and column.
<a id="member-effectiveangularinertia"></a>
- `readonly effectiveAngularInertia: number[][]` — Pseudoinverse of `effectiveWorldInverseInertia` on the mobile angular subspace, in kg m². Immobile directions are 0. In 3D, eigenvalues at or below 1e-12 times the largest absolute matrix entry count as immobile.

## Examples

### Basic Examples

Read the properties of a 2D dynamic body with mass 3 kg and inertia 2 kg m².

**In[1]:=**
```ts
import { createWorld, addBody, getBodyMassProperties } from '@danielsimonjr/physjs';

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
import { createWorld, addBody, setAxisLocks, getBodyMassProperties } from '@danielsimonjr/physjs';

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

## See Also

See [`getBodyMassProperties`](getBodyMassProperties.md), which produces this object, [`effectiveMassAtPoint`](effectiveMassAtPoint.md) for the scalar response at a point, and [`setMassProperties`](setMassProperties.md) and [`setAxisLocks`](setAxisLocks.md), which change the reported values.

[`getBodyMassProperties`](getBodyMassProperties.md) · [`effectiveMassAtPoint`](effectiveMassAtPoint.md) · [`setMassProperties`](../world/setMassProperties.md) · [`setAxisLocks`](../world/setAxisLocks.md) · [`getBodyMassFrame`](../world/getBodyMassFrame.md)

## Reference

- [Public API index](../../../API.md)
- [Dynamics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/dynamics/mass-properties.ts#L10`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/dynamics/mass-properties.ts#L10)

<!-- END GENERATED -->
