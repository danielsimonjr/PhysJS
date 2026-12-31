[PhysJS Reference](../../index.md) / [Continuum](index.md) / SparseSolidSolveResult

# SparseSolidSolveResult

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/solid.ts:657`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/continuum/solid.ts#L657)

**Usage**

```ts
interface SparseSolidSolveResult
```

Result of a sparse solid calculation.

## Import

```ts
import type { SparseSolidSolveResult } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface SparseSolidSolveResult
```

## Public Members

<a id="member-linear"></a>
- `readonly linear: readonly (SparseSolveReport & { readonly factorNonzeros?: number; })[]` — One residual report per accepted Newton correction. LU reports include the number of stored factor entries and count triangular solve pairs.
<a id="member-iterations"></a>
- `iterations: number` — Total accepted Newton corrections.
<a id="member-backtracks"></a>
- `backtracks: number` — Total rejected trial corrections.
<a id="member-residual"></a>
- `residual: number` — Euclidean norm of the final free residual in N.

## See Also

[`chronoHexaEASForces`](chronoHexaEASForces.md) · [`createSolid`](createSolid.md) · [`createSparseSolid`](createSparseSolid.md) · [`Solid`](Solid.md) · [`SolidCorotation`](SolidCorotation.md) · [`SolidElementResponse`](SolidElementResponse.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/solid.ts#L657`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/continuum/solid.ts#L657)

<!-- END GENERATED -->
