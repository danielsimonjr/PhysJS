[PhysJS Reference](../../index.md) / [Instruments & Sensors](index.md) / LidarReturn

# LidarReturn

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/instruments.ts:136`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/instruments.ts#L136)

**Usage**

```ts
interface LidarReturn
```

Measurement along a lidar ray.

## Import

```ts
import type { LidarReturn } from '@danielsimonjr/physjs';
```

## TypeScript Signatures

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
- Source [`functions/src/instruments.ts#L136`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/instruments.ts#L136)

<!-- END GENERATED -->
