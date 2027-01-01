[PhysJS Reference](../../index.md) / [World](index.md) / MassUpdateOptions

# MassUpdateOptions

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/world/colliders.ts:747`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/world/colliders.ts#L747)

**Usage**

```ts
interface MassUpdateOptions
```

Options controlling whether collider edits immediately rebuild body mass properties.

## Import

```ts
import type { MassUpdateOptions } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface MassUpdateOptions
```

## Public Members

<a id="member-updatemass"></a>
- `readonly updateMass?: boolean` — Recompute the owning body's mass and inertia immediately. Default true.

## See Also

[`addCollider`](addCollider.md) · [`addColliders`](addColliders.md) · [`applyMassFromShapes`](applyMassFromShapes.md) · [`ColliderPoseEdit`](ColliderPoseEdit.md) · [`ColliderShapeEdit`](ColliderShapeEdit.md) · [`getAdditionalMass`](getAdditionalMass.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/colliders.ts#L747`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/world/colliders.ts#L747)

<!-- END GENERATED -->
