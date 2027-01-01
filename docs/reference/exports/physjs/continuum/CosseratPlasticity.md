[PhysJS Reference](../../index.md) / [Continuum](index.md) / CosseratPlasticity

# CosseratPlasticity

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/cosserat.ts:16`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/continuum/cosserat.ts#L16)

**Usage**

```ts
interface CosseratPlasticity
```

Independent resultant yields, ordered N, Vy, Vz, T, My, Mz.

## Import

```ts
import type { CosseratPlasticity } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface CosseratPlasticity
```

## Public Members

<a id="member-yield"></a>
- `readonly yield: readonly number[]` — Initial symmetric thresholds in N and N m.
<a id="member-hardening"></a>
- `readonly hardening?: readonly number[]` — Slope of threshold versus accumulated plastic strain or curvature.
<a id="member-kinematichardening"></a>
- `readonly kinematicHardening?: readonly number[]` — Slope of backstress versus signed plastic strain or curvature.

## See Also

[`CosseratBeam`](CosseratBeam.md) · [`CosseratDamping`](CosseratDamping.md) · [`CosseratHistory`](CosseratHistory.md) · [`CosseratMatrix`](CosseratMatrix.md) · [`CosseratResponse`](CosseratResponse.md) · [`cosseratSectionResponse`](cosseratSectionResponse.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/cosserat.ts#L16`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/continuum/cosserat.ts#L16)

<!-- END GENERATED -->
