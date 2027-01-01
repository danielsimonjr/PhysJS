[PhysJS Reference](../../index.md) / [Instruments & Sensors](index.md) / LidarReturn

# LidarReturn

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/instruments.ts:136`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/instruments.ts#L136)

**Usage**

```ts
interface LidarReturn
```

Measurement along a lidar ray.

## Import

```ts
import type { LidarReturn } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface LidarReturn
```

## Public Members

<a id="member-body"></a>
- `readonly body: BodyHandle` — *Unverified: no doc comment*
<a id="member-collider"></a>
- `readonly collider: ColliderHandle` — *Unverified: no doc comment*
<a id="member-range"></a>
- `readonly range: number` — *Unverified: no doc comment*
<a id="member-point"></a>
- `readonly point: number[]` — Hit position relative to the instrument, in instrument axes.
<a id="member-normal"></a>
- `readonly normal: number[]` — Surface normal in instrument axes.

## See Also

[`captureDepth`](captureDepth.md) · [`createImu`](createImu.md) · [`DepthFrame`](DepthFrame.md) · [`DepthOptions`](DepthOptions.md) · [`Imu`](Imu.md) · [`ImuSample`](ImuSample.md)

## Reference

- [Public API index](../../../API.md)
- [Instruments & Sensors category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/instruments.ts#L136`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/instruments.ts#L136)

<!-- END GENERATED -->
