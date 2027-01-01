[PhysJS Reference](../../index.md) / [Tires](index.md) / sampleTireTread

# sampleTireTread

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/tire-envelope.ts:351`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/tire-envelope.ts#L351)

**Usage**

```ts
sampleTireTread(world, options, filter)
```

Sample all strips at a prescribed hub pose. The positive spin axis defines lateral offsets on both sides of the vehicle, including at nonzero camber.

## Import

```ts
import { sampleTireTread } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function sampleTireTread(world: World, options: TireTreadOptions, filter?: QueryFilter): TireTreadSample[]
```

## See Also

[`sampleTireEnvelope`](sampleTireEnvelope.md) · [`TireEnvelopeContact`](TireEnvelopeContact.md) · [`TireEnvelopeOptions`](TireEnvelopeOptions.md) · [`TireTreadOptions`](TireTreadOptions.md) · [`TireTreadSample`](TireTreadSample.md)

## Reference

- [Public API index](../../../API.md)
- [Tires category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/tire-envelope.ts#L351`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/tire-envelope.ts#L351)

<!-- END GENERATED -->
