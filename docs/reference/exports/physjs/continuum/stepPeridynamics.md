[PhysJS Reference](../../index.md) / [Continuum](index.md) / stepPeridynamics

# stepPeridynamics

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/peridynamics.ts:275`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/continuum/peridynamics.ts#L275)

**Usage**

```ts
stepPeridynamics(s, dt, substeps?)
```

Velocity Verlet with split exponential damping and irreversible tensile failure.

## Import

```ts
import { stepPeridynamics } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function stepPeridynamics(s: Peridynamics, dt: number, substeps?: number): void
```

## See Also

[`createPeridynamics`](createPeridynamics.md) · [`PeridynamicBond`](PeridynamicBond.md) · [`PeridynamicNode`](PeridynamicNode.md) · [`peridynamicResponse`](peridynamicResponse.md) · [`Peridynamics`](Peridynamics.md) · [`PeridynamicsOptions`](PeridynamicsOptions.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/peridynamics.ts#L275`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/continuum/peridynamics.ts#L275)

<!-- END GENERATED -->
