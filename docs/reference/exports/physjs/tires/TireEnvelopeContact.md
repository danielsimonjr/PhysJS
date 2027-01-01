[PhysJS Reference](../../index.md) / [Tires](index.md) / TireEnvelopeContact

# TireEnvelopeContact

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/tire-envelope.ts:18`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/tire-envelope.ts#L18)

**Usage**

```ts
interface TireEnvelopeContact
```

> **Unverified:** no doc comment in source.

## Import

```ts
import type { TireEnvelopeContact } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface TireEnvelopeContact
```

## Public Members

<a id="member-center"></a>
- `readonly center: readonly number[]` — Solved hub centre and terrain frame, in world coordinates.
<a id="member-forward"></a>
- `readonly forward: readonly number[]` — *Unverified: no doc comment*
<a id="member-lateral"></a>
- `readonly lateral: readonly number[]` — *Unverified: no doc comment*
<a id="member-camber"></a>
- `readonly camber: number` — *Unverified: no doc comment*
<a id="member-area"></a>
- `readonly area: number` — Overlap area (m²) and equivalent radial compression (m).
<a id="member-depth"></a>
- `readonly depth: number` — *Unverified: no doc comment*
<a id="member-hit"></a>
- `readonly hit: RayHit` — Contact point and normal on the support with the largest overlap.
<a id="member-supports"></a>
- `readonly supports: readonly { readonly hit: RayHit; readonly weight: number; }[]` — Overlap shares sum to unity across distinct supporting bodies.

## See Also

[`sampleTireEnvelope`](sampleTireEnvelope.md) · [`sampleTireTread`](sampleTireTread.md) · [`TireEnvelopeOptions`](TireEnvelopeOptions.md) · [`TireTreadOptions`](TireTreadOptions.md) · [`TireTreadSample`](TireTreadSample.md)

## Reference

- [Public API index](../../../API.md)
- [Tires category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/tire-envelope.ts#L18`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/tire-envelope.ts#L18)

<!-- END GENERATED -->
