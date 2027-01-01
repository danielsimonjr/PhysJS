[PhysJS Reference](../../index.md) / [Continuum](index.md) / SoftSkinOptions

# SoftSkinOptions

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/soft-binding.ts:10`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/continuum/soft-binding.ts#L10)

**Usage**

```ts
interface SoftSkinOptions
```

Settings that bind a surface mesh to a soft body.

## Import

```ts
import type { SoftSkinOptions } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface SoftSkinOptions
```

## Public Members

<a id="member-vertices"></a>
- `readonly vertices: NumericInput` — Flat world coordinates in the undeformed configuration.
<a id="member-indices"></a>
- `readonly indices: NumericInput` — Pairs of vertex IDs in 2D or triples in 3D.
<a id="member-mode"></a>
- `readonly mode?: "cells" | "nearest"` — Cell embedding by default. Nearest matches a particle within tolerance.
<a id="member-precision"></a>
- `readonly precision?: "float32"` — Preserve Float32 coordinate rounding tolerance through portable array formats.
<a id="member-tolerance"></a>
- `readonly tolerance?: number` — Absolute matching distance in metres for nearest binding.

## See Also

[`bindSoftSkin`](bindSoftSkin.md) · [`DirectSkinOptions`](DirectSkinOptions.md) · [`refineSoftSurface`](refineSoftSurface.md) · [`SoftSkin`](SoftSkin.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/soft-binding.ts#L10`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/continuum/soft-binding.ts#L10)

<!-- END GENERATED -->
