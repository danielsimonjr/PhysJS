[PhysJS Reference](../../index.md) / [Instruments & Sensors](index.md) / scanLidar

# scanLidar

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/instruments.ts:236`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/instruments.ts#L236)

**Usage**

```ts
scanLidar(world, mount, options)
```

Cast the lidar scan rays and collect their returns.

## Import

```ts
import { scanLidar } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function scanLidar(world: World, mount: InstrumentMount, options: ScanOptions): ScanFrame<LidarReturn>
```

## See Also

[`captureDepth`](captureDepth.md) · [`createImu`](createImu.md) · [`DepthFrame`](DepthFrame.md) · [`DepthOptions`](DepthOptions.md) · [`Imu`](Imu.md) · [`ImuSample`](ImuSample.md)

## Reference

- [Public API index](../../../API.md)
- [Instruments & Sensors category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/instruments.ts#L236`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/instruments.ts#L236)

<!-- END GENERATED -->
