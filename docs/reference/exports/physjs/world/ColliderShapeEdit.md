[PhysJS Reference](../../index.md) / [World](index.md) / ColliderShapeEdit

# ColliderShapeEdit

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** type · **Entry:** `.` · **Source:** [`functions/src/world/colliders.ts:1290`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/world/colliders.ts#L1290)

**Usage**

```ts
type ColliderShapeEdit
```

Replace geometry while retaining the handle, owner, material and interaction settings. Omit offset or rotation to keep that component of the current local pose. Set density to clear a mass override, including on multiple parts at once.

## Import

```ts
import type { ColliderShapeEdit } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
type ColliderShapeEdit = Pick<
  ColliderDescriptor,
  | 'shape'
  | 'offset'
  | 'rotation'
  | 'massModel'
  | 'massOverride'
  | 'fixInternalEdges'
  | 'contributesMass'
  | 'oneSided'
  | 'cornerPolicy'
  | 'ghostBefore'
  | 'ghostAfter'
> & { readonly handle: ColliderHandle; readonly density?: number };
```

## See Also

[`addCollider`](addCollider.md) · [`addColliders`](addColliders.md) · [`applyMassFromShapes`](applyMassFromShapes.md) · [`colliderHandles`](colliderHandles.md) · [`ColliderPoseEdit`](ColliderPoseEdit.md) · [`getAdditionalMass`](getAdditionalMass.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/colliders.ts#L1290`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/world/colliders.ts#L1290)

<!-- END GENERATED -->
