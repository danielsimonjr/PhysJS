[PhysJS Reference](../../index.md) / [Continuum](index.md) / ReissnerResponse

# ReissnerResponse

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/shell-reissner.ts:19`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/continuum/shell-reissner.ts#L19)

**Usage**

```ts
interface ReissnerResponse
```

Six-field resultants and strains resolved in the interpolated material triad. U and V are the reference X and Y derivatives. Vector components follow the rotated local X, Y and normal directions, respectively.

## Import

```ts
import type { ReissnerResponse } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface ReissnerResponse
```

## Public Members

<a id="member-strainu"></a>
- `strainU: number[]` — *Unverified: no doc comment*
<a id="member-strainv"></a>
- `strainV: number[]` — *Unverified: no doc comment*
<a id="member-curvatureu"></a>
- `curvatureU: number[]` — *Unverified: no doc comment*
<a id="member-curvaturev"></a>
- `curvatureV: number[]` — *Unverified: no doc comment*
<a id="member-forceu"></a>
- `forceU: number[]` — *Unverified: no doc comment*
<a id="member-forcev"></a>
- `forceV: number[]` — *Unverified: no doc comment*
<a id="member-momentu"></a>
- `momentU: number[]` — *Unverified: no doc comment*
<a id="member-momentv"></a>
- `momentV: number[]` — *Unverified: no doc comment*

## See Also

[`AdaptiveMethod`](AdaptiveMethod.md) · [`AdaptiveModel`](AdaptiveModel.md) · [`AdaptiveStepError`](AdaptiveStepError.md) · [`AdaptiveStepOptions`](AdaptiveStepOptions.md) · [`AdaptiveStepReport`](AdaptiveStepReport.md) · [`addSoftBody`](addSoftBody.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/shell-reissner.ts#L19`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/continuum/shell-reissner.ts#L19)

<!-- END GENERATED -->
