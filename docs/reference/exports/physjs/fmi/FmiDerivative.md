[PhysJS Reference](../../index.md) / [FMI](index.md) / FmiDerivative

# FmiDerivative

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** type · **Entry:** `.` · **Source:** [`functions/src/fmi/instance.ts:31`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/fmi/instance.ts#L31)

**Usage**

```ts
type FmiDerivative
```

The optional fourth argument counts scalar results for native FMI 3 arrays.

## Import

```ts
import type { FmiDerivative } from '@danielsimonjr/physjs';
```

## TypeScript Signatures

```ts
type FmiDerivative = (
  unknowns: Uint32Array,
  knowns: Uint32Array,
  seed: Float64Array,
  count?: number
) => Float64Array;
```

## See Also

[`Fmi3Array`](Fmi3Array.md) · [`Fmi3Component`](Fmi3Component.md) · [`Fmi3Instance`](Fmi3Instance.md) · [`Fmi3Status`](Fmi3Status.md) · [`Fmi3Step`](Fmi3Step.md) · [`Fmi3Value`](Fmi3Value.md)

## Reference

- [Public API index](../../../API.md)
- [FMI category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/fmi/instance.ts#L31`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/fmi/instance.ts#L31)

<!-- END GENERATED -->
