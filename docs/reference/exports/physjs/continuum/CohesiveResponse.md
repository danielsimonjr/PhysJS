[PhysJS Reference](../../index.md) / [Continuum](index.md) / CohesiveResponse

# CohesiveResponse

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/cohesive.ts:63`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/continuum/cohesive.ts#L63)

**Usage**

```ts
interface CohesiveResponse
```

Computed response of a cohesive interface.

## Import

```ts
import type { CohesiveResponse } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface CohesiveResponse
```

## Public Members

<a id="member-detached"></a>
- `detached?: boolean` — True after complete release to automatic shell contact.
<a id="member-lower"></a>
- `lower: number` — *Unverified: no doc comment*
<a id="member-upper"></a>
- `upper: number` — *Unverified: no doc comment*
<a id="member-elastic"></a>
- `elastic: number` — Integrated energies in J.
<a id="member-dissipated"></a>
- `dissipated: number` — *Unverified: no doc comment*
<a id="member-points"></a>
- `points: CohesivePoint[]` — Two-by-two Gauss points, in element corner order.

## See Also

[`CohesiveInterface`](CohesiveInterface.md) · [`CohesiveLaw`](CohesiveLaw.md) · [`CohesivePoint`](CohesivePoint.md) · [`AdaptiveMethod`](AdaptiveMethod.md) · [`AdaptiveModel`](AdaptiveModel.md) · [`AdaptiveStepError`](AdaptiveStepError.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/cohesive.ts#L63`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/continuum/cohesive.ts#L63)

<!-- END GENERATED -->
