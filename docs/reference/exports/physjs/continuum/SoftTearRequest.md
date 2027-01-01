[PhysJS Reference](../../index.md) / [Continuum](index.md) / SoftTearRequest

# SoftTearRequest

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/soft-pending.ts:14`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/continuum/soft-pending.ts#L14)

**Usage**

```ts
interface SoftTearRequest
```

Mark structural strand edges or solid cells for the next accepted soft step.

## Import

```ts
import type { SoftTearRequest } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface SoftTearRequest
```

## Public Members

<a id="member-edges"></a>
- `readonly edges?: readonly number[]` — *Unverified: no doc comment*
<a id="member-cells"></a>
- `readonly cells?: readonly number[]` — *Unverified: no doc comment*
<a id="member-minpiece"></a>
- `readonly minPiece?: number` — *Unverified: no doc comment*
<a id="member-maxtearsperstep"></a>
- `readonly maxTearsPerStep?: number` — Most highly stressed edges first. Loads over twice threshold bypass the limit.

## See Also

[`getPendingSoftTears`](getPendingSoftTears.md) · [`setPendingSoftTears`](setPendingSoftTears.md) · [`SoftRopeFractureOptions`](SoftRopeFractureOptions.md) · [`AdaptiveMethod`](AdaptiveMethod.md) · [`AdaptiveModel`](AdaptiveModel.md) · [`AdaptiveStepError`](AdaptiveStepError.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/soft-pending.ts#L14`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/continuum/soft-pending.ts#L14)

<!-- END GENERATED -->
