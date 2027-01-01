[PhysJS Reference](../../index.md) / [Multibody](index.md) / MultibodyNode

# MultibodyNode

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/multibody/model.ts:170`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/multibody/model.ts#L170)

**Usage**

```ts
interface MultibodyNode
```

Node in the multibody topology.

## Import

```ts
import type { MultibodyNode } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface MultibodyNode
```

## Public Members

<a id="member-id"></a>
- `readonly id: string` — *Unverified: no doc comment*
<a id="member-parent"></a>
- `readonly parent: number` — Parent link index, or -1 for the base.
<a id="member-dof"></a>
- `readonly dof: number` — Generalized velocity index, or -1 for a fixed link.
<a id="member-qindex"></a>
- `readonly qIndex: number` — Generalized position index. A floating root has seven positions and six speeds.
<a id="member-floating"></a>
- `readonly floating: boolean` — *Unverified: no doc comment*
<a id="member-rotary"></a>
- `readonly rotary: boolean` — *Unverified: no doc comment*
<a id="member-spherical"></a>
- `readonly spherical?: { readonly coneAngle: number | undefined; readonly twistLimits: number[] | undefined; drive: MultibodySphericalDrive | undefined; }` — Present on three-degree-of-freedom spherical joints.
<a id="member-origin"></a>
- `readonly origin: number[]` — *Unverified: no doc comment*
<a id="member-rotation"></a>
- `readonly rotation: number[]` — *Unverified: no doc comment*
<a id="member-axis"></a>
- `readonly axis: number[]` — *Unverified: no doc comment*
<a id="member-center"></a>
- `readonly center: number[]` — *Unverified: no doc comment*
<a id="member-mass"></a>
- `readonly mass: number` — *Unverified: no doc comment*
<a id="member-inertia"></a>
- `readonly inertia: number[]` — *Unverified: no doc comment*
<a id="member-limits"></a>
- `readonly limits: number[] | undefined` — *Unverified: no doc comment*
<a id="member-drive"></a>
- `drive: MultibodyDrive | undefined` — *Unverified: no doc comment*

## See Also

[`createMultibody`](createMultibody.md) · [`Multibody`](Multibody.md) · [`MultibodyBase`](MultibodyBase.md) · [`MultibodyClosure`](MultibodyClosure.md) · [`multibodyClutchState`](multibodyClutchState.md) · [`MultibodyDescriptor`](MultibodyDescriptor.md)

## Reference

- [Public API index](../../../API.md)
- [Multibody category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/multibody/model.ts#L170`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/multibody/model.ts#L170)

<!-- END GENERATED -->
