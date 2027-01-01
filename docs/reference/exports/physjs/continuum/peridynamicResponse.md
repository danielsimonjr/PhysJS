[PhysJS Reference](../../index.md) / [Continuum](index.md) / peridynamicResponse

# peridynamicResponse

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/peridynamics.ts:241`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/continuum/peridynamics.ts#L241)

**Usage**

```ts
peridynamicResponse(s)
```

Current internal forces in N and energy in J, holding damage fixed.

## Import

```ts
import { peridynamicResponse } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function peridynamicResponse(s: Peridynamics): { force: Float64Array; elastic: number; kinetic: number; fractureWork: number; }
```

## See Also

[`createPeridynamics`](createPeridynamics.md) · [`PeridynamicBond`](PeridynamicBond.md) · [`PeridynamicNode`](PeridynamicNode.md) · [`Peridynamics`](Peridynamics.md) · [`PeridynamicsOptions`](PeridynamicsOptions.md) · [`peridynamicTimeStep`](peridynamicTimeStep.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/peridynamics.ts#L241`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/continuum/peridynamics.ts#L241)

<!-- END GENERATED -->
