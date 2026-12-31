[PhysJS Reference](../../index.md) / [Continuum](index.md) / SolidSolveResult

# SolidSolveResult

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/solid.ts:601`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/continuum/solid.ts#L601)

**Usage**

```ts
interface SolidSolveResult
```

Result of a solid equilibrium calculation.

## Import

```ts
import type { SolidSolveResult } from '@danielsimonjr/physjs';
```

## TypeScript Signatures

```ts
interface SolidSolveResult
```

## Public Members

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
- Source [`functions/src/continuum/solid.ts#L601`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/continuum/solid.ts#L601)

<!-- END GENERATED -->
