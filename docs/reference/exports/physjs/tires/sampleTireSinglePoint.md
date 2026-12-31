[PhysJS Reference](../../index.md) / [Tires](index.md) / sampleTireSinglePoint

# sampleTireSinglePoint

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/tire-single-point.ts:83`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/tire-single-point.ts#L83)

**Usage**

```ts
sampleTireSinglePoint(world, options, filter)
```

Resolve a single-point disc contact at a prescribed pose, without applying loads. Sensors and disabled colliders are excluded from both terrain samples.

## Import

```ts
import { sampleTireSinglePoint } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function sampleTireSinglePoint(world: World, options: TireEnvelopeOptions, filter?: QueryFilter): TireSinglePointContact | undefined
```

## See Also

[`TireSinglePointContact`](TireSinglePointContact.md) · [`applyShellTire`](applyShellTire.md) · [`ChronoFialaModel`](ChronoFialaModel.md) · [`chronoFialaNormalForce`](chronoFialaNormalForce.md) · [`createShellTire`](createShellTire.md) · [`estimateTMsimpleTire`](estimateTMsimpleTire.md)

## Reference

- [Public API index](../../../API.md)
- [Tires category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/tire-single-point.ts#L83`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/tire-single-point.ts#L83)

<!-- END GENERATED -->
