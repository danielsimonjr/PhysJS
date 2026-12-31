[PhysJS Reference](../../index.md) / [Navigation & Geomagnetics](index.md) / GnssSample

# GnssSample

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/navigation.ts:17`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/navigation.ts#L17)

**Usage**

```ts
interface GnssSample
```

Geodetic reading from the navigation sensor.

## Import

```ts
import type { GnssSample } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface GnssSample
```

## Public Members

<a id="member-time"></a>
- `readonly time: number` — *Unverified: no doc comment*
<a id="member-velocityenu"></a>
- `readonly velocityEnu: number[]` — Antenna velocity resolved in the local east, north and up axes at the fix, m/s.
<a id="member-latitude"></a>
- `readonly latitude: number` — *Unverified: no doc comment*
<a id="member-longitude"></a>
- `readonly longitude: number` — *Unverified: no doc comment*
<a id="member-altitude"></a>
- `readonly altitude: number` — *Unverified: no doc comment*

## See Also

[`enuToGeodetic`](enuToGeodetic.md) · [`geodeticToEnu`](geodeticToEnu.md) · [`GnssReference`](GnssReference.md) · [`MagnetometerSample`](MagnetometerSample.md) · [`readGnss`](readGnss.md) · [`readMagnetometer`](readMagnetometer.md)

## Reference

- [Public API index](../../../API.md)
- [Navigation & Geomagnetics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/navigation.ts#L17`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/navigation.ts#L17)

<!-- END GENERATED -->
