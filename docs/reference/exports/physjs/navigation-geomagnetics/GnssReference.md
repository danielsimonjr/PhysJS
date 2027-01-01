[PhysJS Reference](../../index.md) / [Navigation & Geomagnetics](index.md) / GnssReference

# GnssReference

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/navigation.ts:10`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/navigation.ts#L10)

**Usage**

```ts
interface GnssReference
```

WGS84 geodetic latitude and longitude in degrees. Height above the ellipsoid in metres.

## Import

```ts
import type { GnssReference } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface GnssReference
```

## Public Members

<a id="member-latitude"></a>
- `readonly latitude: number` — *Unverified: no doc comment*
<a id="member-longitude"></a>
- `readonly longitude: number` — *Unverified: no doc comment*
<a id="member-altitude"></a>
- `readonly altitude: number` — *Unverified: no doc comment*

## See Also

[`enuToGeodetic`](enuToGeodetic.md) · [`geodeticToEnu`](geodeticToEnu.md) · [`GnssSample`](GnssSample.md) · [`MagnetometerSample`](MagnetometerSample.md) · [`readGnss`](readGnss.md) · [`readMagnetometer`](readMagnetometer.md)

## Reference

- [Public API index](../../../API.md)
- [Navigation & Geomagnetics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/navigation.ts#L10`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/navigation.ts#L10)

<!-- END GENERATED -->
