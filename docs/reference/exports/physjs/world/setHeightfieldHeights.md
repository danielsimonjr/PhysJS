[PhysJS Reference](../../index.md) / [World](index.md) / setHeightfieldHeights

# setHeightfieldHeights

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/heightfields.ts:401`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/world/heightfields.ts#L401)

**Usage**

```ts
setHeightfieldHeights(world, handle, heights)
```

Update the height samples of a live heightfield, preserving surviving per-cell collider handles.

## Import

```ts
import { setHeightfieldHeights } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function setHeightfieldHeights(world: World, handle: HeightfieldHandle, heights: NumericInput | readonly NumericInput[]): void
```

## See Also

[`addHeightfield`](addHeightfield.md) · [`getBodyHeightfields`](getBodyHeightfields.md) · [`getHeightfield`](getHeightfield.md) · [`getHeightfieldColliders`](getHeightfieldColliders.md) · [`getParentHeightfield`](getParentHeightfield.md) · [`hasHeightfield`](hasHeightfield.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/heightfields.ts#L401`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/world/heightfields.ts#L401)

<!-- END GENERATED -->
