[PhysJS Reference](../../index.md) / [Soil & Terramechanics](index.md) / SoilContactShear

# SoilContactShear

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/soil-wheel.ts:5`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/soil-wheel.ts#L5)

**Usage**

```ts
interface SoilContactShear
```

Alternate shear law over the specified fraction of the contact area.

## Import

```ts
import type { SoilContactShear } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface SoilContactShear
```

## Public Members

<a id="member-arearatio"></a>
- `readonly areaRatio: number` — Fraction of soil touching the solid tread, from zero to one.
<a id="member-cohesion"></a>
- `readonly cohesion: number` — Interface cohesion in Pa.
<a id="member-frictionangle"></a>
- `readonly frictionAngle: number` — Interface friction angle in radians.
<a id="member-shearlength"></a>
- `readonly shearLength: number` — Janosi displacement scale in m.

## See Also

[`SoilWheel`](SoilWheel.md) · [`applySoil`](applySoil.md) · [`BulldozingOptions`](BulldozingOptions.md) · [`createSoil`](createSoil.md) · [`PrescribedFootprint`](PrescribedFootprint.md) · [`previewSoil`](previewSoil.md)

## Reference

- [Public API index](../../../API.md)
- [Soil & Terramechanics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/soil-wheel.ts#L5`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/soil-wheel.ts#L5)

<!-- END GENERATED -->
