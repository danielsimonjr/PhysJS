[PhysJS Reference](../../index.md) / [Instruments & Sensors](index.md) / ImuSample

# ImuSample

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/instruments.ts:64`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/instruments.ts#L64)

**Usage**

```ts
interface ImuSample
```

Inertial measurement for one sample.

## Import

```ts
import type { ImuSample } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface ImuSample
```

## Public Members

<a id="member-time"></a>
- `readonly time: number` — *Unverified: no doc comment*
<a id="member-interval"></a>
- `readonly interval: number` — *Unverified: no doc comment*
<a id="member-accelerometer"></a>
- `readonly accelerometer: number[]` — Specific force in instrument axes, m/s².
<a id="member-gyroscope"></a>
- `readonly gyroscope: number[]` — Angular velocity in instrument axes, rad/s.

## See Also

[`captureDepth`](captureDepth.md) · [`createImu`](createImu.md) · [`DepthFrame`](DepthFrame.md) · [`DepthOptions`](DepthOptions.md) · [`Imu`](Imu.md) · [`InstrumentMount`](InstrumentMount.md)

## Reference

- [Public API index](../../../API.md)
- [Instruments & Sensors category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/instruments.ts#L64`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/instruments.ts#L64)

<!-- END GENERATED -->
