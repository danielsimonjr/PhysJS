[PhysJS Reference](../../index.md) / [Instruments & Sensors](index.md) / readImu

# readImu

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/instruments.ts:97`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/instruments.ts#L97)

**Usage**

```ts
readImu(imu)
```

Average COM and angular accelerations over the interval, using the current lever arm and spin.

## Import

```ts
import { readImu } from '@danielsimonjr/physjs';
```

## TypeScript Signatures

```ts
function readImu(imu: Imu): ImuSample
```

## See Also

[`captureDepth`](captureDepth.md) · [`createImu`](createImu.md) · [`DepthFrame`](DepthFrame.md) · [`DepthOptions`](DepthOptions.md) · [`Imu`](Imu.md) · [`ImuSample`](ImuSample.md)

## Reference

- [Public API index](../../../API.md)
- [Instruments & Sensors category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/instruments.ts#L97`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/instruments.ts#L97)

<!-- END GENERATED -->
