[PhysJS Reference](../../index.md) / [World](index.md) / setHeightfieldHoles

# setHeightfieldHoles

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/heightfields.ts:428`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/world/heightfields.ts#L428)

**Usage**

```ts
setHeightfieldHoles(world, handle, holes)
```

Replace or clear the cell-level hole mask on a live heightfield.

## Import

```ts
import { setHeightfieldHoles } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function setHeightfieldHoles(world: World, handle: HeightfieldHandle, holes: readonly boolean[] | readonly (readonly boolean[])[] | undefined): void
```

## See Also

[`addHeightfield`](addHeightfield.md) · [`getBodyHeightfields`](getBodyHeightfields.md) · [`getHeightfield`](getHeightfield.md) · [`getHeightfieldColliders`](getHeightfieldColliders.md) · [`getParentHeightfield`](getParentHeightfield.md) · [`hasHeightfield`](hasHeightfield.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/heightfields.ts#L428`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/world/heightfields.ts#L428)

<!-- END GENERATED -->
