[PhysJS Reference](../../index.md) / [World](index.md) / setHeightfieldMaterial

# setHeightfieldMaterial

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/heightfields.ts:480`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/world/heightfields.ts#L480)

**Usage**

```ts
setHeightfieldMaterial(world, handle, material, cell)
```

Update surface material coefficients for one heightfield cell (`col` in 2D, `[row, col]` in 3D) or for the entire heightfield when `cell` is omitted. Persists across subsequent hole/height edits.

## Import

```ts
import { setHeightfieldMaterial } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function setHeightfieldMaterial(world: World, handle: HeightfieldHandle, material: TerrainMaterial, cell?: number | readonly [number, number]): void
```

## See Also

[`addHeightfield`](addHeightfield.md) · [`getBodyHeightfields`](getBodyHeightfields.md) · [`getHeightfield`](getHeightfield.md) · [`getHeightfieldColliders`](getHeightfieldColliders.md) · [`getParentHeightfield`](getParentHeightfield.md) · [`hasHeightfield`](hasHeightfield.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/heightfields.ts#L480`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/world/heightfields.ts#L480)

<!-- END GENERATED -->
