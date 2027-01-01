[PhysJS Reference](../../index.md) / [Dynamics](index.md) / SolvedContact

# SolvedContact

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/dynamics/solver.ts:533`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/dynamics/solver.ts#L533)

**Usage**

```ts
interface SolvedContact
```

Contact data after the constraint solve.

## Import

```ts
import type { SolvedContact } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface SolvedContact
```

## Public Members

<a id="member-recycled"></a>
- `readonly recycled?: true` — Used the previous contact footprint without refreshing its local anchors.
<a id="member-substep"></a>
- `readonly substep?: { readonly offset: number; readonly dt: number; }` — Offset and local solve duration in seconds for a substepped island.
<a id="member-persisted"></a>
- `readonly persisted: boolean` — Matched a contact from the previous frame. Ordered cold Box3D steps can match a footprint even when all cached impulse values are zero.
<a id="member-contact"></a>
- `readonly contact: ContactManifold` — *Unverified: no doc comment*
<a id="member-position"></a>
- `readonly position: readonly number[]` — *Unverified: no doc comment*
<a id="member-pointa"></a>
- `readonly pointA?: readonly number[]` — NSC surface witnesses in world space. The impulse acts on B at pointB and its opposite on A at pointA. Position remains the manifold midpoint.
<a id="member-pointb"></a>
- `readonly pointB?: readonly number[]` — *Unverified: no doc comment*
<a id="member-normalimpulse"></a>
- `readonly normalImpulse: number` — *Unverified: no doc comment*
<a id="member-impulse"></a>
- `readonly impulse: readonly number[]` — World impulse applied to body B in N s, including tangential friction.
<a id="member-normalforce"></a>
- `readonly normalForce: number` — *Unverified: no doc comment*
<a id="member-angularimpulse"></a>
- `readonly angularImpulse?: readonly number[]` — World rolling and twisting impulse on B, N m s. Excludes moment from point force.

## See Also

[`ContactMaterial`](ContactMaterial.md) · [`JointResponse`](JointResponse.md) · [`StepHooks`](StepHooks.md) · [`StepProfile`](StepProfile.md)

## Reference

- [Public API index](../../../API.md)
- [Dynamics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/dynamics/solver.ts#L533`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/dynamics/solver.ts#L533)

<!-- END GENERATED -->
