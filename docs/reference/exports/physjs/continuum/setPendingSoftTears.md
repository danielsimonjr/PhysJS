[PhysJS Reference](../../index.md) / [Continuum](index.md) / setPendingSoftTears

# setPendingSoftTears

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/soft-pending.ts:52`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/continuum/soft-pending.ts#L52)

**Usage**

```ts
setPendingSoftTears(s, request)
```

Replace a body's next-step requests. Pass null to cancel them.

## Import

```ts
import { setPendingSoftTears } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function setPendingSoftTears(s: SoftBody, request: SoftTearRequest | null): void
```

## See Also

[`getPendingSoftTears`](getPendingSoftTears.md) · [`SoftRopeFractureOptions`](SoftRopeFractureOptions.md) · [`SoftTearRequest`](SoftTearRequest.md) · [`AdaptiveMethod`](AdaptiveMethod.md) · [`AdaptiveModel`](AdaptiveModel.md) · [`AdaptiveStepError`](AdaptiveStepError.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/soft-pending.ts#L52`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/continuum/soft-pending.ts#L52)

<!-- END GENERATED -->
