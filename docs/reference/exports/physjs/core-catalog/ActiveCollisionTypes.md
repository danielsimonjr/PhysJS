[PhysJS Reference](../../index.md) / [Core Catalog](index.md) / ActiveCollisionTypes

# ActiveCollisionTypes

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** const · **Entry:** `.` · **Source:** [`core/src/catalog/interaction.ts:6`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/core/src/catalog/interaction.ts#L6)

**Usage**

```ts
ActiveCollisionTypes
```

Rapier-compatible body-type pairs. Combine values with bitwise OR. In Rapier 0.21 ALL excludes FIXED_FIXED. EVERY_PAIR includes it.

## Import

```ts
import { ActiveCollisionTypes } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
const ActiveCollisionTypes: { readonly NONE: 0; readonly DYNAMIC_DYNAMIC: 1; readonly DYNAMIC_FIXED: 2; readonly DYNAMIC_KINEMATIC: 12; readonly FIXED_FIXED: 32; readonly KINEMATIC_FIXED: 8704; readonly KINEMATIC_KINEMATIC: 52224; readonly DEFAULT: 15; readonly ALL: 60943; readonly EVERY_PAIR: 60975; }
```

## See Also

[`ActiveEvents`](ActiveEvents.md) · [`ActiveHooks`](ActiveHooks.md) · [`QueryFilterFlags`](QueryFilterFlags.md) · [`SolverFlags`](SolverFlags.md)

## Reference

- [Public API index](../../../API.md)
- [Core Catalog category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`core/src/catalog/interaction.ts#L6`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/core/src/catalog/interaction.ts#L6)

<!-- END GENERATED -->
