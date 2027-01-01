[PhysJS Reference](../../index.md) / [Continuum](index.md) / stepSparsePlastic

# stepSparsePlastic

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/plastic.ts:620`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/continuum/plastic.ts#L620)

**Usage**

```ts
stepSparsePlastic(s, dt, options?)
```

Sparse backward Euler dynamics with rate-independent plastic flow.

## Import

```ts
import { stepSparsePlastic } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function stepSparsePlastic(s: SparsePlastic, dt: number, options?: SparsePlasticSolverOptions): SparsePlasticSolveResult
```

## See Also

[`createPlastic`](createPlastic.md) · [`createSparsePlastic`](createSparsePlastic.md) · [`HexaPlasticHistory`](HexaPlasticHistory.md) · [`HexaPlasticResponse`](HexaPlasticResponse.md) · [`Plastic`](Plastic.md) · [`PlasticElementResponse`](PlasticElementResponse.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/plastic.ts#L620`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/continuum/plastic.ts#L620)

<!-- END GENERATED -->
