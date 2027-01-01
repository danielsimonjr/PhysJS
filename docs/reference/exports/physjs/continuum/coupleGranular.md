[PhysJS Reference](../../index.md) / [Continuum](index.md) / coupleGranular

# coupleGranular

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/coupling.ts:429`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/continuum/coupling.ts#L429)

**Usage**

```ts
coupleGranular(world, granular, options?)
```

Two-way contact coupling between granular DEM particles and rigid-body colliders. Exchanges equal-and-opposite normal, Coulomb friction and rolling/spinning resistance impulses at the shared contact point, conserving total linear and angular momentum. Neither clock is advanced.

## Import

```ts
import { coupleGranular } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function coupleGranular(world: World, granular: Granular, options?: GranularCouplingOptions): number
```

## See Also

[`coupleFluid`](coupleFluid.md) · [`GranularBoundaryLoad`](GranularBoundaryLoad.md) · [`GranularCouplingOptions`](GranularCouplingOptions.md) · [`GranularCouplingReport`](GranularCouplingReport.md) · [`stepCoupledGranular`](stepCoupledGranular.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/coupling.ts#L429`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/continuum/coupling.ts#L429)

<!-- END GENERATED -->
