[PhysJS Reference](../../index.md) / [Continuum](index.md) / AncfCableSpringPoint

# AncfCableSpringPoint

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** type · **Entry:** `.` · **Source:** [`functions/src/continuum/ancf-spring.ts:10`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/continuum/ancf-spring.ts#L10)

**Usage**

```ts
type AncfCableSpringPoint
```

A node, a material fraction along a span, or a stationary world point.

## Import

```ts
import type { AncfCableSpringPoint } from '@danielsimonjr/physjs';
```

## TypeScript Signatures

```ts
type AncfCableSpringPoint =
  | { readonly node: number }
  | { readonly element: number; readonly parameter: number }
  | { readonly position: readonly number[] };
```

## See Also

[`AncfCableSpring`](AncfCableSpring.md) · [`ancfCableSpringForces`](ancfCableSpringForces.md) · [`AncfCableSpringResult`](AncfCableSpringResult.md) · [`AdaptiveMethod`](AdaptiveMethod.md) · [`AdaptiveModel`](AdaptiveModel.md) · [`AdaptiveStepError`](AdaptiveStepError.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/ancf-spring.ts#L10`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/continuum/ancf-spring.ts#L10)

<!-- END GENERATED -->
