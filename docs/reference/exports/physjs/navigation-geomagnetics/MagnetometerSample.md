[PhysJS Reference](../../index.md) / [Navigation & Geomagnetics](index.md) / MagnetometerSample

# MagnetometerSample

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/navigation.ts:24`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/navigation.ts#L24)

**Usage**

```ts
interface MagnetometerSample
```

Magnetic field measurement at the sensor.

## Import

```ts
import type { MagnetometerSample } from '@danielsimonjr/physjs';
```

## TypeScript Signatures

```ts
interface MagnetometerSample
```

## Public Members

<a id="member-time"></a>
- `readonly time: number` — *Unverified: no doc comment*
<a id="member-magneticfield"></a>
- `readonly magneticField: number[]` — Magnetic flux density in instrument axes, tesla.

## See Also

[`enuToGeodetic`](enuToGeodetic.md) · [`geodeticToEnu`](geodeticToEnu.md) · [`GnssReference`](GnssReference.md) · [`GnssSample`](GnssSample.md) · [`readGnss`](readGnss.md) · [`readMagnetometer`](readMagnetometer.md)

## Reference

- [Public API index](../../../API.md)
- [Navigation & Geomagnetics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/navigation.ts#L24`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/navigation.ts#L24)

<!-- END GENERATED -->
