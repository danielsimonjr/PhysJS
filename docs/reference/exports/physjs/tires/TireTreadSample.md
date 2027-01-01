[PhysJS Reference](../../index.md) / [Tires](index.md) / TireTreadSample

# TireTreadSample

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/tire-envelope.ts:335`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/tire-envelope.ts#L335)

**Usage**

```ts
interface TireTreadSample
```

One geometrically loaded strip. Other strips are absent from the result.

## Import

```ts
import type { TireTreadSample } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface TireTreadSample
```

## Public Members

<a id="member-index"></a>
- `readonly index: number` — Zero-based index from the negative toward the positive spin axis.
<a id="member-offset"></a>
- `readonly offset: number` — Signed distance from the wheel centre along the axle (m).
<a id="member-envelope"></a>
- `readonly envelope: TireEnvelopeContact` — *Unverified: no doc comment*

## See Also

[`sampleTireEnvelope`](sampleTireEnvelope.md) · [`sampleTireTread`](sampleTireTread.md) · [`TireEnvelopeContact`](TireEnvelopeContact.md) · [`TireEnvelopeOptions`](TireEnvelopeOptions.md) · [`TireTreadOptions`](TireTreadOptions.md)

## Reference

- [Public API index](../../../API.md)
- [Tires category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/tire-envelope.ts#L335`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/tire-envelope.ts#L335)

<!-- END GENERATED -->
