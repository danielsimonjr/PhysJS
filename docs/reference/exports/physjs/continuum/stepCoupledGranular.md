[PhysJS Reference](../../index.md) / [Continuum](index.md) / stepCoupledGranular

# stepCoupledGranular

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/coupling.ts:441`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/continuum/coupling.ts#L441)

**Usage**

```ts
stepCoupledGranular(world, granular, dt, options?)
```

Advance a coupled rigid-body + granular DEM system synchronously over `dt` using penalty DEM forces and equal-and-opposite rigid impulses.

## Import

```ts
import { stepCoupledGranular } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function stepCoupledGranular(world: World, granular: Granular, dt: number, options?: Omit<GranularCouplingOptions, 'mode' | 'dt'> & { readonly substeps?: number; readonly advance?: typeof step; }): GranularCouplingReport
```

## See Also

[`coupleFluid`](coupleFluid.md) · [`coupleGranular`](coupleGranular.md) · [`GranularBoundaryLoad`](GranularBoundaryLoad.md) · [`GranularCouplingOptions`](GranularCouplingOptions.md) · [`GranularCouplingReport`](GranularCouplingReport.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/coupling.ts#L441`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/continuum/coupling.ts#L441)

<!-- END GENERATED -->
