[PhysJS Reference](../../index.md) / [Instruments & Sensors](index.md) / createImu

# createImu

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/instruments.ts:84`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/instruments.ts#L84)

**Usage**

```ts
createImu(world, mount)
```

Seed the finite difference at the current world time. Recreate after restoring a snapshot.

## Import

```ts
import { createImu } from '@danielsimonjr/physjs';
```

## TypeScript Signatures

```ts
function createImu(world: World, mount: InstrumentMount): Imu
```

## See Also

[`captureDepth`](captureDepth.md) · [`DepthFrame`](DepthFrame.md) · [`DepthOptions`](DepthOptions.md) · [`Imu`](Imu.md) · [`ImuSample`](ImuSample.md) · [`InstrumentMount`](InstrumentMount.md)

## Reference

- [Public API index](../../../API.md)
- [Instruments & Sensors category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/instruments.ts#L84`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/instruments.ts#L84)

<!-- END GENERATED -->
