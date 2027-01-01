[PhysJS Reference](../../index.md) / [World](index.md) / getHeightfield

# getHeightfield

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/heightfields.ts:585`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/world/heightfields.ts#L585)

**Usage**

```ts
getHeightfield(world, handle)
```

Return an independent copy of a live heightfield's stored state, or `undefined` if stale.

## Import

```ts
import { getHeightfield } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function getHeightfield(world: World, handle: HeightfieldHandle): HeightfieldRecord | undefined
```

## See Also

[`addHeightfield`](addHeightfield.md) · [`getBodyHeightfields`](getBodyHeightfields.md) · [`getHeightfieldColliders`](getHeightfieldColliders.md) · [`getParentHeightfield`](getParentHeightfield.md) · [`hasHeightfield`](hasHeightfield.md) · [`removeHeightfield`](removeHeightfield.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/heightfields.ts#L585`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/world/heightfields.ts#L585)

<!-- END GENERATED -->
