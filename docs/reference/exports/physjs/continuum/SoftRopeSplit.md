[PhysJS Reference](../../index.md) / [Continuum](index.md) / SoftRopeSplit

# SoftRopeSplit

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/soft-rope-split.ts:10`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/continuum/soft-rope-split.ts#L10)

**Usage**

```ts
interface SoftRopeSplit
```

Indices in a strand before and after splitting one of its nodes.

## Import

```ts
import type { SoftRopeSplit } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface SoftRopeSplit
```

## Public Members

<a id="member-tornedge"></a>
- `readonly tornEdge: readonly [number, number]` — Endpoints of the requested structural link, before rewiring.
<a id="member-source"></a>
- `readonly source: number` — *Unverified: no doc comment*
<a id="member-copy"></a>
- `readonly copy: number` — *Unverified: no doc comment*
<a id="member-removededges"></a>
- `readonly removedEdges: readonly number[]` — Indices of deactivated cross-seam bending springs.
<a id="member-pieces"></a>
- `readonly pieces: readonly [number[], number[]]` — The two surviving sets of particle indices, larger piece first.
<a id="member-topologyversion"></a>
- `readonly topologyVersion: number` — *Unverified: no doc comment*

## See Also

[`splitSoftRope`](splitSoftRope.md) · [`AdaptiveMethod`](AdaptiveMethod.md) · [`AdaptiveModel`](AdaptiveModel.md) · [`AdaptiveStepError`](AdaptiveStepError.md) · [`AdaptiveStepOptions`](AdaptiveStepOptions.md) · [`AdaptiveStepReport`](AdaptiveStepReport.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/soft-rope-split.ts#L10`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/continuum/soft-rope-split.ts#L10)

<!-- END GENERATED -->
