[PhysJS Reference](../../index.md) / [Box2D Compatibility](index.md) / BoxCustomFilter

# BoxCustomFilter

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** type · **Entry:** `.` · **Source:** [`functions/src/box-filters.ts:63`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/box-filters.ts#L63)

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
- Source [`functions/src/box-filters.ts#L63`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/box-filters.ts#L63)

<!-- END GENERATED -->
