[PhysJS Reference](../../index.md) / [Core Catalog](index.md) / QueryFilterFlags

# QueryFilterFlags

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** const · **Entry:** `.` · **Source:** [`core/src/catalog/interaction.ts:42`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/core/src/catalog/interaction.ts#L42)

**Usage**

```ts
QueryFilterFlags
```

Rapier-compatible exclusions for scene queries. Combine with bitwise OR.

## Import

```ts
import { QueryFilterFlags } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
const QueryFilterFlags: { readonly NONE: 0; readonly EXCLUDE_FIXED: 1; readonly EXCLUDE_KINEMATIC: 2; readonly EXCLUDE_DYNAMIC: 4; readonly EXCLUDE_SENSORS: 8; readonly EXCLUDE_SOLIDS: 16; readonly ONLY_DYNAMIC: 3; readonly ONLY_KINEMATIC: 5; readonly ONLY_FIXED: 6; }
```

## See Also

[`ActiveCollisionTypes`](ActiveCollisionTypes.md) · [`ActiveEvents`](ActiveEvents.md) · [`ActiveHooks`](ActiveHooks.md) · [`SolverFlags`](SolverFlags.md)

## Reference

- [Public API index](../../../API.md)
- [Core Catalog category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`core/src/catalog/interaction.ts#L42`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/core/src/catalog/interaction.ts#L42)

<!-- END GENERATED -->
