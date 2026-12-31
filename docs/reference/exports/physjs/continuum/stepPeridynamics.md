[PhysJS Reference](../../index.md) / [Continuum](index.md) / stepPeridynamics

# stepPeridynamics

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/peridynamics.ts:275`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/continuum/peridynamics.ts#L275)

**Usage**

```ts
stepPeridynamics(s, dt, substeps)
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
- Source [`functions/src/continuum/peridynamics.ts#L275`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/continuum/peridynamics.ts#L275)

<!-- END GENERATED -->
