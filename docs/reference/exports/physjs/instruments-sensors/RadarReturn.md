[PhysJS Reference](../../index.md) / [Instruments & Sensors](index.md) / RadarReturn

# RadarReturn

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/instruments.ts:147`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/instruments.ts#L147)

**Usage**

```ts
interface RadarReturn
```

Radar measurement of a detected target.

## Import

```ts
import type { RadarReturn } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface RadarReturn
```

## Public Members

<a id="member-relativevelocity"></a>
- `readonly relativeVelocity: number[]` — Target material point velocity minus instrument velocity, expressed in instrument axes.
<a id="member-radialvelocity"></a>
- `readonly radialVelocity: number` — Range rate in m/s, positive for recession.
<a id="member-dopplerhz"></a>
- `readonly dopplerHz: number` — Shift in Hz, positive for approach.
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
- Source [`functions/src/instruments.ts#L147`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/instruments.ts#L147)

<!-- END GENERATED -->
