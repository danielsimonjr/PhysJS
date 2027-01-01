[PhysJS Reference](../../index.md) / [World](index.md) / addHeightfield

# addHeightfield

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/heightfields.ts:250`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/world/heightfields.ts#L250)

**Usage**

```ts
addHeightfield(world, body, heights, options)
```

Attach a live editable 2D or 3D heightfield to `body`. In 2D worlds pass a 1D height array (`NumericInput`); in 3D worlds pass row-major `NumericInput[]`.

## Import

```ts
import { addHeightfield } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function addHeightfield(world: World, body: BodyHandle, heights: NumericInput | readonly NumericInput[], options?: HeightfieldOptions | Heightfield2dOptions): HeightfieldHandle
```

## See Also

[`getBodyHeightfields`](getBodyHeightfields.md) · [`getHeightfield`](getHeightfield.md) · [`getHeightfieldColliders`](getHeightfieldColliders.md) · [`getParentHeightfield`](getParentHeightfield.md) · [`hasHeightfield`](hasHeightfield.md) · [`removeHeightfield`](removeHeightfield.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/heightfields.ts#L250`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/world/heightfields.ts#L250)

<!-- END GENERATED -->
