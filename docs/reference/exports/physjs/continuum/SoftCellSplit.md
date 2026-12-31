[PhysJS Reference](../../index.md) / [Continuum](index.md) / SoftCellSplit

# SoftCellSplit

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/soft-cell-split.ts:11`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/continuum/soft-cell-split.ts#L11)

**Usage**

```ts
interface SoftCellSplit
```

An opening along element boundaries. Particle and edge indices before the cut stay valid.

## Import

```ts
import type { SoftCellSplit } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface SoftCellSplit
```

## Public Members

<a id="member-copies"></a>
- `readonly copies: readonly (readonly [number, number])[]` — Particles duplicated on the seam, in [source, copy] order.
<a id="member-springs"></a>
- `readonly springs: readonly (readonly [number, number])[]` — New spring indices, in [source, copy] order.
<a id="member-cells"></a>
- `readonly cells: readonly number[]` — Cells whose connectivity changed, indexed in the original mesh.
<a id="member-pieces"></a>
- `readonly pieces: readonly number[][]` — *Unverified: no doc comment*
<a id="member-topologyversion"></a>
- `readonly topologyVersion: number` — *Unverified: no doc comment*

## See Also

[`splitSoftCells`](splitSoftCells.md) · [`AdaptiveMethod`](AdaptiveMethod.md) · [`AdaptiveModel`](AdaptiveModel.md) · [`AdaptiveStepError`](AdaptiveStepError.md) · [`AdaptiveStepOptions`](AdaptiveStepOptions.md) · [`AdaptiveStepReport`](AdaptiveStepReport.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/soft-cell-split.ts#L11`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/continuum/soft-cell-split.ts#L11)

<!-- END GENERATED -->
