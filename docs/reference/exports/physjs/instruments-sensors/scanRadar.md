[PhysJS Reference](../../index.md) / [Instruments & Sensors](index.md) / scanRadar

# scanRadar

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/instruments.ts:245`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/instruments.ts#L245)

**Usage**

```ts
scanRadar(world, mount, options)
```

Sample the scene for radar returns.

## Import

```ts
import { scanRadar } from '@danielsimonjr/physjs';
```

## TypeScript Signatures

```ts
function scanRadar(world: World, mount: InstrumentMount, options: RadarOptions): ScanFrame<RadarReturn>
```

## See Also

[`captureDepth`](captureDepth.md) · [`createImu`](createImu.md) · [`DepthFrame`](DepthFrame.md) · [`DepthOptions`](DepthOptions.md) · [`Imu`](Imu.md) · [`ImuSample`](ImuSample.md)

## Reference

- [Public API index](../../../API.md)
- [Instruments & Sensors category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/instruments.ts#L245`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/instruments.ts#L245)

<!-- END GENERATED -->
