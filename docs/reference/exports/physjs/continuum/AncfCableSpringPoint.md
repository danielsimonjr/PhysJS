[PhysJS Reference](../../index.md) / [Continuum](index.md) / AncfCableSpringPoint

# AncfCableSpringPoint

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** type · **Entry:** `.` · **Source:** [`functions/src/continuum/ancf-spring.ts:10`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/continuum/ancf-spring.ts#L10)

**Usage**

```ts
type AncfCableSpringPoint
```

A node, a material fraction along a span, or a stationary world point.

## Import

```ts
import type { AncfCableSpringPoint } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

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
- Source [`functions/src/continuum/ancf-spring.ts#L10`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/continuum/ancf-spring.ts#L10)

<!-- END GENERATED -->
