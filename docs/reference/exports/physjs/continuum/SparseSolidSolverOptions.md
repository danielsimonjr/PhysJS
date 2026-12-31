[PhysJS Reference](../../index.md) / [Continuum](index.md) / SparseSolidSolverOptions

# SparseSolidSolverOptions

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/solid.ts:652`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/continuum/solid.ts#L652)

**Usage**

```ts
interface SparseSolidSolverOptions
```

Controls for the sparse solid solver.

## Import

```ts
import type { SparseSolidSolverOptions } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface SparseSolidSolverOptions
```

## Public Members

<a id="member-linear"></a>
- `readonly linear?: SparseSolverOptions & SpatialLinearOptions` — Inner MINRES controls, or LU ordering and refinement for Chrono 10 element frames.
<a id="member-steps"></a>
- `readonly steps?: number` — Equal load increments in statics, equal time increments in dynamics. Defaults to 1.
<a id="member-maxiterations"></a>
- `readonly maxIterations?: number` — Newton corrections per increment. Defaults to 30.
<a id="member-relativetolerance"></a>
- `readonly relativeTolerance?: number` — Relative to the initial free residual of each increment. Defaults to 1e-9.
<a id="member-absolutetolerance"></a>
- `readonly absoluteTolerance?: number` — Absolute residual tolerance in N. Defaults to 1e-9.

## See Also

[`chronoHexaEASForces`](chronoHexaEASForces.md) · [`createSolid`](createSolid.md) · [`createSparseSolid`](createSparseSolid.md) · [`Solid`](Solid.md) · [`SolidCorotation`](SolidCorotation.md) · [`SolidElementResponse`](SolidElementResponse.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/solid.ts#L652`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/continuum/solid.ts#L652)

<!-- END GENERATED -->
