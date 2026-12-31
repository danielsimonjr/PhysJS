[PhysJS Reference](../../index.md) / [Instruments & Sensors](index.md) / Imu

# Imu

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/instruments.ts:74`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/instruments.ts#L74)

**Usage**

```ts
interface Imu
```

State of an inertial measurement unit.

## Import

```ts
import type { Imu } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface Imu
```

## Public Members

<a id="member-world"></a>
- `readonly world: World` — *Unverified: no doc comment*
<a id="member-body"></a>
- `readonly body: BodyHandle` — *Unverified: no doc comment*
<a id="member-local"></a>
- `readonly local: Pose` — *Unverified: no doc comment*
<a id="member-time"></a>
- `time: number` — *Unverified: no doc comment*
<a id="member-velocity"></a>
- `velocity: number[]` — *Unverified: no doc comment*
<a id="member-spin"></a>
- `spin: number[]` — *Unverified: no doc comment*

## See Also

[`captureDepth`](captureDepth.md) · [`createImu`](createImu.md) · [`DepthFrame`](DepthFrame.md) · [`DepthOptions`](DepthOptions.md) · [`ImuSample`](ImuSample.md) · [`InstrumentMount`](InstrumentMount.md)

## Reference

- [Public API index](../../../API.md)
- [Instruments & Sensors category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/instruments.ts#L74`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/instruments.ts#L74)

<!-- END GENERATED -->
