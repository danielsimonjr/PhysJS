[PhysJS Reference](../../index.md) / [Continuum](index.md) / CosseratDamping

# CosseratDamping

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/cosserat.ts:30`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/continuum/cosserat.ts#L30)

**Usage**

```ts
interface CosseratDamping
```

Material damping on strain and curvature rates in the section frame.

## Import

```ts
import type { CosseratDamping } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface CosseratDamping
```

## Public Members

<a id="member-raterule"></a>
- `readonly rateRule?: "objective" | "velocity-gradient"` — Objective rates by default. Use 'velocity-gradient' with the average moment rule for Chrono 10 replay. This option can inject energy.
<a id="member-linear"></a>
- `readonly linear?: readonly number[]` — Six nonnegative diagonal coefficients in N s and N m² s.
<a id="member-beta"></a>
- `readonly beta?: number` — Nonnegative multiple of the initial elastic section matrix, seconds.

## See Also

[`CosseratBeam`](CosseratBeam.md) · [`CosseratHistory`](CosseratHistory.md) · [`CosseratMatrix`](CosseratMatrix.md) · [`CosseratPlasticity`](CosseratPlasticity.md) · [`CosseratResponse`](CosseratResponse.md) · [`cosseratSectionResponse`](cosseratSectionResponse.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/cosserat.ts#L30`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/continuum/cosserat.ts#L30)

<!-- END GENERATED -->
