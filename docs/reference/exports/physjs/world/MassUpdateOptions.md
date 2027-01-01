[PhysJS Reference](../../index.md) / [World](index.md) / MassUpdateOptions

# MassUpdateOptions

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/world/colliders.ts:749`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/world/colliders.ts#L749)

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

[`addCollider`](addCollider.md) · [`addColliders`](addColliders.md) · [`applyMassFromShapes`](applyMassFromShapes.md) · [`colliderHandles`](colliderHandles.md) · [`ColliderPoseEdit`](ColliderPoseEdit.md) · [`ColliderShapeEdit`](ColliderShapeEdit.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/colliders.ts#L749`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/world/colliders.ts#L749)

<!-- END GENERATED -->
