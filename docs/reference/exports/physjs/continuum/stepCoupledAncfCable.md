[PhysJS Reference](../../index.md) / [Continuum](index.md) / stepCoupledAncfCable

# stepCoupledAncfCable

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/ancf-coupling.ts:95`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/continuum/ancf-coupling.ts#L95)

**Usage**

```ts
stepCoupledAncfCable(coupling, dt, options)
```

Advance both models atomically, iterating link and contact loads on dynamic bodies.

## Import

```ts
import { stepCoupledAncfCable } from '@danielsimonjr/physjs';
```

## TypeScript Signatures

```ts
function stepCoupledAncfCable(coupling: AncfCableCoupling, dt: number, options?: AncfCableCouplingOptions): AncfCableCouplingReport
```

## See Also

[`AncfCableBinding`](AncfCableBinding.md) · [`AncfCableCoupling`](AncfCableCoupling.md) · [`AncfCableCouplingOptions`](AncfCableCouplingOptions.md) · [`AncfCableCouplingReport`](AncfCableCouplingReport.md) · [`createAncfCableCoupling`](createAncfCableCoupling.md) · [`createAncfCableFrameCoupling`](createAncfCableFrameCoupling.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/ancf-coupling.ts#L95`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/continuum/ancf-coupling.ts#L95)

<!-- END GENERATED -->
