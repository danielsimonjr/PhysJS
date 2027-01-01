[PhysJS Reference](../../index.md) / [Instruments & Sensors](index.md) / DepthOptions

# DepthOptions

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/instruments.ts:266`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/instruments.ts#L266)

**Usage**

```ts
interface DepthOptions
```

Projection and range settings for a depth image.

## Import

```ts
import type { DepthOptions } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface DepthOptions
```

## Public Members

<a id="member-width"></a>
- `readonly width: number` — *Unverified: no doc comment*
<a id="member-height"></a>
- `readonly height: number` — *Unverified: no doc comment*
<a id="member-verticalfov"></a>
- `readonly verticalFov: number` — Vertical field of view, radians.
<a id="member-near"></a>
- `readonly near?: number` — Axial clipping distances in metres.
<a id="member-far"></a>
- `readonly far: number` — *Unverified: no doc comment*
<a id="member-groups"></a>
- `readonly groups?: InteractionGroups` — *Unverified: no doc comment*

## See Also

[`captureDepth`](captureDepth.md) · [`createImu`](createImu.md) · [`DepthFrame`](DepthFrame.md) · [`Imu`](Imu.md) · [`ImuSample`](ImuSample.md) · [`InstrumentMount`](InstrumentMount.md)

## Reference

- [Public API index](../../../API.md)
- [Instruments & Sensors category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/instruments.ts#L266`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/instruments.ts#L266)

<!-- END GENERATED -->
