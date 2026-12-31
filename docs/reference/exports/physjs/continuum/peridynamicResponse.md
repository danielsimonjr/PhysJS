[PhysJS Reference](../../index.md) / [Continuum](index.md) / peridynamicResponse

# peridynamicResponse

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/peridynamics.ts:241`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/continuum/peridynamics.ts#L241)

**Usage**

```ts
peridynamicResponse(s)
```

Current internal forces in N and energy in J, holding damage fixed.

## Import

```ts
import { peridynamicResponse } from '@danielsimonjr/physjs';
```

## TypeScript Signatures

```ts
function peridynamicResponse(s: Peridynamics): { force: Float64Array; elastic: number; kinetic: number; fractureWork: number; }
```

## See Also

[`createPeridynamics`](createPeridynamics.md) · [`PeridynamicBond`](PeridynamicBond.md) · [`PeridynamicNode`](PeridynamicNode.md) · [`Peridynamics`](Peridynamics.md) · [`PeridynamicsOptions`](PeridynamicsOptions.md) · [`peridynamicTimeStep`](peridynamicTimeStep.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/peridynamics.ts#L241`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/continuum/peridynamics.ts#L241)

<!-- END GENERATED -->
