[PhysJS Reference](../../index.md) / [World](index.md) / ColliderPoseEdit

# ColliderPoseEdit

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/world/colliders.ts:1621`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/world/colliders.ts#L1621)

**Usage**

```ts
interface ColliderPoseEdit
```

> **Unverified:** no doc comment in source.

## Import

```ts
import type { ColliderPoseEdit } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface ColliderPoseEdit
```

## Public Members

<a id="member-handle"></a>
- `readonly handle: ColliderHandle` — *Unverified: no doc comment*
<a id="member-space"></a>
- `readonly space?: "body" | "world"` — World coordinates by default. Body coordinates use the authored origin.
<a id="member-position"></a>
- `readonly position?: NumericInput` — *Unverified: no doc comment*
<a id="member-rotation"></a>
- `readonly rotation?: NumericInput` — *Unverified: no doc comment*

## See Also

[`addCollider`](addCollider.md) · [`addColliders`](addColliders.md) · [`applyMassFromShapes`](applyMassFromShapes.md) · [`ColliderShapeEdit`](ColliderShapeEdit.md) · [`getAdditionalMass`](getAdditionalMass.md) · [`getCollider`](getCollider.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/colliders.ts#L1621`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/world/colliders.ts#L1621)

<!-- END GENERATED -->
