[PhysJS Reference](../../index.md) / [Continuum](index.md) / stepSparsePlastic

# stepSparsePlastic

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/plastic.ts:594`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/continuum/plastic.ts#L594)

**Usage**

```ts
stepSparsePlastic(s, dt, options)
```

Sparse backward Euler dynamics with rate-independent plastic flow.

## Import

```ts
import { stepSparsePlastic } from '@danielsimonjr/physjs';
```

## TypeScript Signatures

```ts
function stepSparsePlastic(s: SparsePlastic, dt: number, options?: SparsePlasticSolverOptions): SparsePlasticSolveResult
```

## See Also

[`createPlastic`](createPlastic.md) · [`createSparsePlastic`](createSparsePlastic.md) · [`HexaPlasticHistory`](HexaPlasticHistory.md) · [`HexaPlasticResponse`](HexaPlasticResponse.md) · [`Plastic`](Plastic.md) · [`PlasticElementResponse`](PlasticElementResponse.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/plastic.ts#L594`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/continuum/plastic.ts#L594)

<!-- END GENERATED -->
