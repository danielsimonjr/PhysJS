[PhysJS Reference](../../index.md) / [Instruments & Sensors](index.md) / DepthFrame

# DepthFrame

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/instruments.ts:278`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/instruments.ts#L278)

**Usage**

```ts
interface DepthFrame
```

Depth measurements for one image.

## Import

```ts
import type { DepthFrame } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface DepthFrame
```

## Public Members

<a id="member-time"></a>
- `readonly time: number` — *Unverified: no doc comment*
<a id="member-width"></a>
- `readonly width: number` — *Unverified: no doc comment*
<a id="member-height"></a>
- `readonly height: number` — *Unverified: no doc comment*
<a id="member-depth"></a>
- `readonly depth: Float64Array<ArrayBufferLike>` — Row-major optical-axis distance in metres. Missing pixels are Infinity.
<a id="member-colliders"></a>
- `readonly colliders: Float64Array<ArrayBufferLike>` — Corresponding collider handles, -1 for missed rays.

## See Also

[`captureDepth`](captureDepth.md) · [`createImu`](createImu.md) · [`DepthOptions`](DepthOptions.md) · [`Imu`](Imu.md) · [`ImuSample`](ImuSample.md) · [`InstrumentMount`](InstrumentMount.md)

## Reference

- [Public API index](../../../API.md)
- [Instruments & Sensors category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/instruments.ts#L278`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/instruments.ts#L278)

<!-- END GENERATED -->
