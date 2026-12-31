[PhysJS Reference](../../index.md) / [Tires](index.md) / estimateTMsimpleTire

# estimateTMsimpleTire

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/tmsimple.ts:39`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/tmsimple.ts#L39)

**Usage**

```ts
estimateTMsimpleTire(options)
```

Static estimate. Use radius and tire on the vehicle, and tireDamping (N s/m) on its physical suspension if present.

## Import

```ts
import { estimateTMsimpleTire } from '@danielsimonjr/physjs';
```

## TypeScript Signatures

```ts
function estimateTMsimpleTire(options: TMsimpleEstimateOptions): { radius: number; tire: TMsimpleModel; tireDamping: number; }
```

## See Also

[`TMsimpleEstimateOptions`](TMsimpleEstimateOptions.md) · [`applyShellTire`](applyShellTire.md) · [`ChronoFialaModel`](ChronoFialaModel.md) · [`chronoFialaNormalForce`](chronoFialaNormalForce.md) · [`createShellTire`](createShellTire.md) · [`evaluateTire`](evaluateTire.md)

## Reference

- [Public API index](../../../API.md)
- [Tires category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/tmsimple.ts#L39`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/tmsimple.ts#L39)

<!-- END GENERATED -->
