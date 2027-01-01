[PhysJS Reference](../../index.md) / [Box2D Compatibility](index.md) / MaterialMixOptions

# MaterialMixOptions

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/box-material.ts:49`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/box-material.ts#L49)

**Usage**

```ts
interface MaterialMixOptions
```

Live host contact mixing callbacks and Box2D-style 2D normal-following tangent speeds.

## Import

```ts
import type { MaterialMixOptions } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface MaterialMixOptions
```

## Public Members

<a id="member-frictioncallback"></a>
- `readonly frictionCallback?: MaterialMixCallback` — Custom friction mixing callback receiving both coefficients and `userMaterialId`s.
<a id="member-restitutioncallback"></a>
- `readonly restitutionCallback?: MaterialMixCallback` — Custom restitution mixing callback receiving both coefficients and `userMaterialId`s.
<a id="member-tangentspeeds"></a>
- `readonly tangentSpeeds?: ReadonlyMap<ColliderHandle, number>` — Per-collider 2D tangent speed along the right perpendicular to the contact normal, m/s.

## See Also

[`BoxMaterialEdit`](BoxMaterialEdit.md) · [`BoxMixCallback`](BoxMixCallback.md) · [`BoxSurface`](BoxSurface.md) · [`MaterialMixCallback`](MaterialMixCallback.md) · [`materialMixHooks`](materialMixHooks.md) · [`withMaterialMix`](withMaterialMix.md)

## Reference

- [Public API index](../../../API.md)
- [Box2D Compatibility category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/box-material.ts#L49`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/box-material.ts#L49)

<!-- END GENERATED -->
