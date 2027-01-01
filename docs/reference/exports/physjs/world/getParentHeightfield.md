[PhysJS Reference](../../index.md) / [World](index.md) / getParentHeightfield

# getParentHeightfield

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/heightfields.ts:604`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/world/heightfields.ts#L604)

**Usage**

```ts
getParentHeightfield(world, collider)
```

Find the heightfield that owns `collider`, or `undefined`.

## Import

```ts
import { getParentHeightfield } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function getParentHeightfield(world: World, collider: ColliderHandle): HeightfieldHandle | undefined
```

## See Also

[`addHeightfield`](addHeightfield.md) · [`getBodyHeightfields`](getBodyHeightfields.md) · [`getHeightfield`](getHeightfield.md) · [`getHeightfieldColliders`](getHeightfieldColliders.md) · [`hasHeightfield`](hasHeightfield.md) · [`removeHeightfield`](removeHeightfield.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/heightfields.ts#L604`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/world/heightfields.ts#L604)

<!-- END GENERATED -->
