[PhysJS Reference](../../index.md) / [Multibody](index.md) / MultibodyContact

# MultibodyContact

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/multibody/contact.ts:67`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/multibody/contact.ts#L67)

**Usage**

```ts
interface MultibodyContact
```

A positive normal impulse acts on B along contact.normal. The other side receives its opposite.

## Import

```ts
import type { MultibodyContact } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface MultibodyContact
```

## Public Members

<a id="member-substep"></a>
- `readonly substep?: { readonly offset: number; readonly dt: number; }` — Time from the start of a continuous scene step and duration of this contact solve, in seconds.
<a id="member-linka"></a>
- `readonly linkA: string | undefined` — A missing link ID denotes an ordinary world body.
<a id="member-linkb"></a>
- `readonly linkB: string | undefined` — *Unverified: no doc comment*
<a id="member-angularimpulse"></a>
- `readonly angularImpulse: number[]` — Free angular impulse on B from rolling and twisting resistance.
<a id="member-recycled"></a>
- `readonly recycled?: true` — Used the previous contact footprint without refreshing its local anchors.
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

## See Also

[`applyMultibodyImpulse`](applyMultibodyImpulse.md) · [`createMultibody`](createMultibody.md) · [`createMultibodyScene`](createMultibodyScene.md) · [`createMultibodySceneJoint`](createMultibodySceneJoint.md) · [`createMultibodyShaftNetwork`](createMultibodyShaftNetwork.md) · [`createUrdfMultibodyScene`](createUrdfMultibodyScene.md)

## Reference

- [Public API index](../../../API.md)
- [Multibody category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/multibody/contact.ts#L67`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/multibody/contact.ts#L67)

<!-- END GENERATED -->
