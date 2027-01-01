[PhysJS Reference](../../index.md) / [Continuum](index.md) / setPendingSoftTears

# setPendingSoftTears

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/soft-pending.ts:52`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/continuum/soft-pending.ts#L52)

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
- Source [`functions/src/continuum/soft-pending.ts#L52`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/continuum/soft-pending.ts#L52)

<!-- END GENERATED -->
