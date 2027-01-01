[PhysJS Reference](../../index.md) / [Continuum](index.md) / FinitePlasticForceVolume

# FinitePlasticForceVolume

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** type · **Entry:** `.` · **Source:** [`functions/src/continuum/finite-plastic.ts:46`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/continuum/finite-plastic.ts#L46)

**Usage**

```ts
type FinitePlasticForceVolume
```

Weight P ∇N by reference volume (default) or current volume. The latter reproduces Chrono's ANCF Hencky brick forces and is nonconservative.

## Import

```ts
import type { FinitePlasticForceVolume } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
type FinitePlasticForceVolume = 'reference' | 'current';
```

## See Also

[`createFinitePlastic`](createFinitePlastic.md) · [`createSparseFinitePlastic`](createSparseFinitePlastic.md) · [`FinitePlastic`](FinitePlastic.md) · [`FinitePlasticElementResponse`](FinitePlasticElementResponse.md) · [`FinitePlasticHistory`](FinitePlasticHistory.md) · [`FinitePlasticOptions`](FinitePlasticOptions.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/finite-plastic.ts#L46`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/continuum/finite-plastic.ts#L46)

<!-- END GENERATED -->
