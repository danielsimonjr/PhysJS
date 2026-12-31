[PhysJS Reference](../../index.md) / [Continuum](index.md) / FinitePlasticForceVolume

# FinitePlasticForceVolume

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** type · **Entry:** `.` · **Source:** [`functions/src/continuum/finite-plastic.ts:45`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/continuum/finite-plastic.ts#L45)

**Usage**

```ts
type FinitePlasticForceVolume
```

Weight P ∇N by reference volume (default) or current volume. The latter reproduces Chrono's ANCF Hencky brick forces and is nonconservative.

## Import

```ts
import type { FinitePlasticForceVolume } from '@danielsimonjr/physjs';
```

## TypeScript Signatures

```ts
type FinitePlasticForceVolume = 'reference' | 'current';
```

## See Also

[`createFinitePlastic`](createFinitePlastic.md) · [`createSparseFinitePlastic`](createSparseFinitePlastic.md) · [`FinitePlastic`](FinitePlastic.md) · [`FinitePlasticElementResponse`](FinitePlasticElementResponse.md) · [`FinitePlasticHistory`](FinitePlasticHistory.md) · [`FinitePlasticOptions`](FinitePlasticOptions.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/finite-plastic.ts#L45`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/continuum/finite-plastic.ts#L45)

<!-- END GENERATED -->
