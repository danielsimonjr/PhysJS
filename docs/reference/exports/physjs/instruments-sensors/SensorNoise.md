[PhysJS Reference](../../index.md) / [Instruments & Sensors](index.md) / SensorNoise

# SensorNoise

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/sensor-noise.ts:7`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/sensor-noise.ts#L7)

**Usage**

```ts
interface SensorNoise
```

Noise controls for a sensor reading.

## Import

```ts
import type { SensorNoise } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface SensorNoise<T = number | NumericInput>
```

## Public Members

<a id="member-bias"></a>
- `readonly bias?: T` — Constant additive offset in measurement units.
<a id="member-standarddeviation"></a>
- `readonly standardDeviation?: T` — Independent Gaussian noise standard deviation per reading.
<a id="member-randomwalk"></a>
- `readonly randomWalk?: T` — Brownian bias standard deviation in measurement units per sqrt(second).

## See Also

[`captureDepth`](captureDepth.md) · [`createImu`](createImu.md) · [`DepthFrame`](DepthFrame.md) · [`DepthOptions`](DepthOptions.md) · [`Imu`](Imu.md) · [`ImuSample`](ImuSample.md)

## Reference

- [Public API index](../../../API.md)
- [Instruments & Sensors category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/sensor-noise.ts#L7`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/sensor-noise.ts#L7)

<!-- END GENERATED -->
