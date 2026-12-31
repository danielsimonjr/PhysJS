[PhysJS Reference](../../index.md) / [Instruments & Sensors](index.md) / scanRadar

# scanRadar

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/instruments.ts:245`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/instruments.ts#L245)

**Usage**

```ts
scanRadar(world, mount, options)
```

Sample the scene for radar returns.

## Import

```ts
import { scanRadar } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function scanRadar(world: World, mount: InstrumentMount, options: RadarOptions): ScanFrame<RadarReturn>
```

## See Also

[`captureDepth`](captureDepth.md) · [`createImu`](createImu.md) · [`DepthFrame`](DepthFrame.md) · [`DepthOptions`](DepthOptions.md) · [`Imu`](Imu.md) · [`ImuSample`](ImuSample.md)

## Reference

- [Public API index](../../../API.md)
- [Instruments & Sensors category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/instruments.ts#L245`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/instruments.ts#L245)

<!-- END GENERATED -->
