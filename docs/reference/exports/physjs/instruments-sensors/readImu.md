[PhysJS Reference](../../index.md) / [Instruments & Sensors](index.md) / readImu

# readImu

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/instruments.ts:97`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/instruments.ts#L97)

**Usage**

```ts
readImu(imu)
```

Average COM and angular accelerations over the interval, using the current lever arm and spin.

## Import

```ts
import { readImu } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function readImu(imu: Imu): ImuSample
```

## See Also

[`captureDepth`](captureDepth.md) · [`createImu`](createImu.md) · [`DepthFrame`](DepthFrame.md) · [`DepthOptions`](DepthOptions.md) · [`Imu`](Imu.md) · [`ImuSample`](ImuSample.md)

## Reference

- [Public API index](../../../API.md)
- [Instruments & Sensors category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/instruments.ts#L97`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/instruments.ts#L97)

<!-- END GENERATED -->
