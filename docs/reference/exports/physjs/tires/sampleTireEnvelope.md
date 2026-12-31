[PhysJS Reference](../../index.md) / [Tires](index.md) / sampleTireEnvelope

# sampleTireEnvelope

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/tire-envelope.ts:306`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/tire-envelope.ts#L306)

**Usage**

```ts
sampleTireEnvelope(world, options, filter)
```

Sample a 3D wheel's terrain envelope without applying forces or waking bodies. Sensors are always ignored. Optionally exclude the chassis and other geometry.

## Import

```ts
import { sampleTireEnvelope } from '@danielsimonjr/physjs';
```

## TypeScript Signatures

```ts
function sampleTireEnvelope(world: World, options: TireEnvelopeOptions, filter?: QueryFilter): TireEnvelopeContact | undefined
```

## See Also

[`sampleTireTread`](sampleTireTread.md) · [`TireEnvelopeContact`](TireEnvelopeContact.md) · [`TireEnvelopeOptions`](TireEnvelopeOptions.md) · [`TireTreadOptions`](TireTreadOptions.md) · [`TireTreadSample`](TireTreadSample.md)

## Reference

- [Public API index](../../../API.md)
- [Tires category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/tire-envelope.ts#L306`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/tire-envelope.ts#L306)

<!-- END GENERATED -->
