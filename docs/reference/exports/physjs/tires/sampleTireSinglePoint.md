[PhysJS Reference](../../index.md) / [Tires](index.md) / sampleTireSinglePoint

# sampleTireSinglePoint

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/tire-single-point.ts:83`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/tire-single-point.ts#L83)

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
- Source [`functions/src/tire-single-point.ts#L83`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/tire-single-point.ts#L83)

<!-- END GENERATED -->
