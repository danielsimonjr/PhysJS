[PhysJS Reference](../../index.md) / [Tires](index.md) / estimateTMsimpleTire

# estimateTMsimpleTire

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/tmsimple.ts:39`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/tmsimple.ts#L39)

**Usage**

```ts
estimateTMsimpleTire(options)
```

Static estimate. Use radius and tire on the vehicle, and tireDamping (N s/m) on its physical suspension if present.

## Import

```ts
import { estimateTMsimpleTire } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function estimateTMsimpleTire(options: TMsimpleEstimateOptions): { radius: number; tire: TMsimpleModel; tireDamping: number; }
```

## See Also

[`TMsimpleEstimateOptions`](TMsimpleEstimateOptions.md) · [`applyShellTire`](applyShellTire.md) · [`ChronoFialaModel`](ChronoFialaModel.md) · [`chronoFialaNormalForce`](chronoFialaNormalForce.md) · [`createShellTire`](createShellTire.md) · [`evaluateTire`](evaluateTire.md)

## Reference

- [Public API index](../../../API.md)
- [Tires category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/tmsimple.ts#L39`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/tmsimple.ts#L39)

<!-- END GENERATED -->
