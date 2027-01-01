[PhysJS Reference](../../index.md) / [Continuum](index.md) / CorotationalStress

# CorotationalStress

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/corotational.ts:52`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/continuum/corotational.ts#L52)

**Usage**

```ts
interface CorotationalStress
```

Stress and strain diagnostics in the unrotated axes.

## Import

```ts
import type { CorotationalStress } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface CorotationalStress
```

## Public Members

<a id="member-rotation"></a>
- `readonly rotation: number[][]` — Proper rotation from rest to world axes.
<a id="member-strain"></a>
- `readonly strain: number[][]` — Biot strain in pointwise mode, local small strain in the Chrono 10 frame.
<a id="member-stress"></a>
- `readonly stress: number[][]` — Local linear-elastic stress in Pa.

## See Also

[`AdaptiveMethod`](AdaptiveMethod.md) · [`AdaptiveModel`](AdaptiveModel.md) · [`AdaptiveStepError`](AdaptiveStepError.md) · [`AdaptiveStepOptions`](AdaptiveStepOptions.md) · [`AdaptiveStepReport`](AdaptiveStepReport.md) · [`addSoftBody`](addSoftBody.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/corotational.ts#L52`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/continuum/corotational.ts#L52)

<!-- END GENERATED -->
