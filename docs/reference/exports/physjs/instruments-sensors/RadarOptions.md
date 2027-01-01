[PhysJS Reference](../../index.md) / [Instruments & Sensors](index.md) / RadarOptions

# RadarOptions

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/instruments.ts:130`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/instruments.ts#L130)

**Usage**

```ts
interface RadarOptions
```

Radar sampling and detection settings.

## Import

```ts
import type { RadarOptions } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface RadarOptions
```

## Public Members

<a id="member-carrierhz"></a>
- `readonly carrierHz: number` — Transmit frequency in Hz for the monostatic Doppler approximation.
<a id="member-azimuths"></a>
- `readonly azimuths: NumericInput` — In radians from +Z toward +X, one entry per column.
<a id="member-elevations"></a>
- `readonly elevations?: NumericInput` — In radians above the XZ plane, one entry per row. Defaults to [0].
<a id="member-minrange"></a>
- `readonly minRange?: number` — *Unverified: no doc comment*
<a id="member-maxrange"></a>
- `readonly maxRange: number` — *Unverified: no doc comment*
<a id="member-groups"></a>
- `readonly groups?: InteractionGroups` — *Unverified: no doc comment*

## See Also

[`captureDepth`](captureDepth.md) · [`createImu`](createImu.md) · [`DepthFrame`](DepthFrame.md) · [`DepthOptions`](DepthOptions.md) · [`Imu`](Imu.md) · [`ImuSample`](ImuSample.md)

## Reference

- [Public API index](../../../API.md)
- [Instruments & Sensors category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/instruments.ts#L130`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/instruments.ts#L130)

<!-- END GENERATED -->
