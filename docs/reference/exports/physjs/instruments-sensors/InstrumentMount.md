[PhysJS Reference](../../index.md) / [Instruments & Sensors](index.md) / InstrumentMount

# InstrumentMount

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/instruments.ts:31`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/instruments.ts#L31)

**Usage**

```ts
interface InstrumentMount
```

Pose of an instrument relative to its host.

## Import

```ts
import type { InstrumentMount } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface InstrumentMount
```

## Public Members

<a id="member-body"></a>
- `readonly body: BodyHandle` — *Unverified: no doc comment*
<a id="member-offset"></a>
- `readonly offset?: NumericInput` — Origin in body coordinates, metres.
<a id="member-rotation"></a>
- `readonly rotation?: NumericInput` — Rotation from instrument coordinates to body coordinates, wxyz.

## See Also

[`captureDepth`](captureDepth.md) · [`createImu`](createImu.md) · [`DepthFrame`](DepthFrame.md) · [`DepthOptions`](DepthOptions.md) · [`Imu`](Imu.md) · [`ImuSample`](ImuSample.md)

## Reference

- [Public API index](../../../API.md)
- [Instruments & Sensors category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/instruments.ts#L31`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/instruments.ts#L31)

<!-- END GENERATED -->
