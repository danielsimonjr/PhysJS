[PhysJS Reference](../../index.md) / [Tires](index.md) / TireTreadOptions

# TireTreadOptions

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/tire-envelope.ts:327`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/tire-envelope.ts#L327)

**Usage**

```ts
interface TireTreadOptions
```

> **Unverified:** no doc comment in source.

## Import

```ts
import type { TireTreadOptions } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface TireTreadOptions
```

## Public Members

<a id="member-width"></a>
- `readonly width: number` — Physical width of the tread along the positive spin axis (m).
<a id="member-strips"></a>
- `readonly strips: number` — Number of equal-width strips sampled at their midpoints.
<a id="member-center"></a>
- `readonly center: NumericInput` — *Unverified: no doc comment*
<a id="member-axle"></a>
- `readonly axle: NumericInput` — Positive spin axis. A +X axle rolls toward +Z on level ground.
<a id="member-radius"></a>
- `readonly radius: number` — *Unverified: no doc comment*

## See Also

[`sampleTireEnvelope`](sampleTireEnvelope.md) · [`sampleTireTread`](sampleTireTread.md) · [`TireEnvelopeContact`](TireEnvelopeContact.md) · [`TireEnvelopeOptions`](TireEnvelopeOptions.md) · [`TireTreadSample`](TireTreadSample.md)

## Reference

- [Public API index](../../../API.md)
- [Tires category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/tire-envelope.ts#L327`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/tire-envelope.ts#L327)

<!-- END GENERATED -->
