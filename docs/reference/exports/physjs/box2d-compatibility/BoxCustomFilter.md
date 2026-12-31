[PhysJS Reference](../../index.md) / [Box2D Compatibility](index.md) / BoxCustomFilter

# BoxCustomFilter

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** type · **Entry:** `.` · **Source:** [`functions/src/box-filters.ts:63`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/box-filters.ts#L63)

**Usage**

```ts
type BoxCustomFilter
```

A pure decision on an otherwise eligible contact, sensor or CCD pair.

## Import

```ts
import type { BoxCustomFilter } from '@danielsimonjr/physjs';
```

## TypeScript Signatures

```ts
type BoxCustomFilter = (a: BoxFilterShape, b: BoxFilterShape) => boolean;
```

## See Also

[`boxContactFilter`](boxContactFilter.md) · [`BoxFilterShape`](BoxFilterShape.md) · [`boxQueryFilter`](boxQueryFilter.md) · [`BoxQueryFilter`](BoxQueryFilter-interface-2.md) · [`BoxShapeFilter`](BoxShapeFilter.md)

## Reference

- [Public API index](../../../API.md)
- [Box2D Compatibility category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/box-filters.ts#L63`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/box-filters.ts#L63)

<!-- END GENERATED -->
