[PhysJS Reference](../../index.md) / [Box2D Compatibility](index.md) / boxContactFilter

# boxContactFilter

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/box-filters.ts:225`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/box-filters.ts#L225)

**Usage**

```ts
boxContactFilter(world, filters, custom)
```

Pass as step's filter hook when advancing an imported world directly.

## Import

```ts
import { boxContactFilter } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function boxContactFilter(world: World, filters: Filters, custom?: BoxCustomFilter): ({ colliderA: a, colliderB: b }: Pick<ContactManifold, "colliderA" | "colliderB">) => boolean
```

## See Also

[`BoxCustomFilter`](BoxCustomFilter.md) · [`BoxFilterShape`](BoxFilterShape.md) · [`boxQueryFilter`](boxQueryFilter.md) · [`BoxQueryFilter`](BoxQueryFilter-interface-2.md) · [`BoxShapeFilter`](BoxShapeFilter.md)

## Reference

- [Public API index](../../../API.md)
- [Box2D Compatibility category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/box-filters.ts#L225`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/box-filters.ts#L225)

<!-- END GENERATED -->
