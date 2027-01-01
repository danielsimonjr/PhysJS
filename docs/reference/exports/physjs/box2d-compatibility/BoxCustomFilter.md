[PhysJS Reference](../../index.md) / [Box2D Compatibility](index.md) / BoxCustomFilter

# BoxCustomFilter

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** type · **Entry:** `.` · **Source:** [`functions/src/box-filters.ts:64`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/box-filters.ts#L64)

**Usage**

```ts
type BoxCustomFilter
```

A pure decision on an otherwise eligible contact, sensor or CCD pair.

## Import

```ts
import type { BoxCustomFilter } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
type BoxCustomFilter = (a: BoxFilterShape, b: BoxFilterShape) => boolean;
```

## See Also

[`boxContactFilter`](boxContactFilter.md) · [`BoxFilterShape`](BoxFilterShape.md) · [`boxQueryFilter`](boxQueryFilter.md) · [`BoxQueryFilter`](BoxQueryFilter-interface-2.md) · [`BoxShapeFilter`](BoxShapeFilter.md)

## Reference

- [Public API index](../../../API.md)
- [Box2D Compatibility category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/box-filters.ts#L64`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/box-filters.ts#L64)

<!-- END GENERATED -->
