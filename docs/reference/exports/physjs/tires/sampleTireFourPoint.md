[PhysJS Reference](../../index.md) / [Tires](index.md) / sampleTireFourPoint

# sampleTireFourPoint

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/tire-four-point.ts:137`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/tire-four-point.ts#L137)

**Usage**

```ts
sampleTireFourPoint(world, options, filter)
```

Query the four-point disc model at a prescribed pose. Sensors and disabled geometry are excluded. No forces or wake-ups are applied.

## Import

```ts
import { sampleTireFourPoint } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function sampleTireFourPoint(world: World, options: TireFourPointOptions, filter?: QueryFilter): TireFourPointContact | undefined
```

## See Also

[`TireFourPointContact`](TireFourPointContact.md) · [`TireFourPointOptions`](TireFourPointOptions.md) · [`TireFourPointSample`](TireFourPointSample.md) · [`applyShellTire`](applyShellTire.md) · [`ChronoFialaModel`](ChronoFialaModel.md) · [`chronoFialaNormalForce`](chronoFialaNormalForce.md)

## Reference

- [Public API index](../../../API.md)
- [Tires category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/tire-four-point.ts#L137`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/tire-four-point.ts#L137)

<!-- END GENERATED -->
