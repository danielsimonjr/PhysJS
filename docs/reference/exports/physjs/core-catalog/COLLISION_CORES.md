[PhysJS Reference](../../index.md) / [Core Catalog](index.md) / COLLISION_CORES

# COLLISION_CORES

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** const · **Entry:** `.` · **Source:** [`core/src/catalog/collision-cores.ts:23`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/core/src/catalog/collision-cores.ts#L23)

**Usage**

```ts
COLLISION_CORES
```

Every collision core.

## Import

```ts
import { COLLISION_CORES } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
const COLLISION_CORES: readonly [{ readonly name: 'point'; readonly analytic: true; readonly description: 'one point (a degenerate segment)'; }, { readonly name: 'segment'; readonly analytic: true; readonly description: 'a line segment'; }, { readonly name: 'polytope'; readonly analytic: false; readonly description: 'a convex polytope given by its support'; }, { readonly name: 'halfSpace'; readonly analytic: false; readonly description: 'a closed half-space through the origin'; }]
```

## See Also

[`CollisionCoreName`](CollisionCoreName.md) · [`ActiveCollisionTypes`](ActiveCollisionTypes.md) · [`ActiveEvents`](ActiveEvents.md) · [`ActiveHooks`](ActiveHooks.md) · [`BODY_FIELDS`](BODY_FIELDS.md) · [`BODY_TYPES`](BODY_TYPES.md)

## Reference

- [Public API index](../../../API.md)
- [Core Catalog category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`core/src/catalog/collision-cores.ts#L23`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/core/src/catalog/collision-cores.ts#L23)

<!-- END GENERATED -->
