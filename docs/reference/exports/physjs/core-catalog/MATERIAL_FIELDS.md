[PhysJS Reference](../../index.md) / [Core Catalog](index.md) / MATERIAL_FIELDS

# MATERIAL_FIELDS

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** const · **Entry:** `.` · **Source:** [`core/src/catalog/materials.ts:32`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/core/src/catalog/materials.ts#L32)

**Usage**

```ts
MATERIAL_FIELDS
```

Every material field, keyed by its `ColliderDescriptor` name.

## Import

```ts
import { MATERIAL_FIELDS } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
const MATERIAL_FIELDS: { readonly friction: { readonly initial: 0.5; readonly rule: "nonNegative"; readonly combine: "geometricMean"; }; readonly rollingResistance: { readonly initial: 0; readonly rule: "nonNegative"; readonly combine: "max"; }; readonly rollingFriction: { readonly initial: 0; readonly rule: "nonNegative"; readonly combine: "max"; }; readonly spinningFriction: { readonly initial: 0; readonly rule: "nonNegative"; readonly combine: "max"; }; readonly restitution: { readonly initial: 0; readonly rule: "unitInterval"; readonly combine: "max"; }; readonly youngModulus: { readonly initial: number; readonly rule: "positiveOrInfinite"; readonly combine: "min"; }; readonly poissonRatio: { readonly initial: 0.3; readonly rule: "poisson"; readonly combine: "average"; }; readonly adhesion: { readonly initial: 0; readonly rule: "nonNegative"; readonly combine: "min"; }; }
```

## See Also

[`COMBINE_RULES`](COMBINE_RULES.md) · [`CombineRule`](CombineRule.md) · [`MaterialFieldName`](MaterialFieldName.md) · [`ActiveCollisionTypes`](ActiveCollisionTypes.md) · [`ActiveEvents`](ActiveEvents.md) · [`ActiveHooks`](ActiveHooks.md)

## Reference

- [Public API index](../../../API.md)
- [Core Catalog category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`core/src/catalog/materials.ts#L32`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/core/src/catalog/materials.ts#L32)

<!-- END GENERATED -->
