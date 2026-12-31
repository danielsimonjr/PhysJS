[PhysJS Reference](../../index.md) / [Navigation & Geomagnetics](index.md) / enuToGeodetic

# enuToGeodetic

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/navigation.ts:92`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/navigation.ts#L92)

**Usage**

```ts
enuToGeodetic(reference, enu)
```

Convert metres along a fixed reference tangent plane to an ellipsoidal fix.

## Import

```ts
import { enuToGeodetic } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function enuToGeodetic(reference: GnssReference, enu: NumericInput): GnssReference
```

## See Also

[`geodeticToEnu`](geodeticToEnu.md) · [`GnssReference`](GnssReference.md) · [`GnssSample`](GnssSample.md) · [`MagnetometerSample`](MagnetometerSample.md) · [`readGnss`](readGnss.md) · [`readMagnetometer`](readMagnetometer.md)

## Reference

- [Public API index](../../../API.md)
- [Navigation & Geomagnetics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/navigation.ts#L92`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/navigation.ts#L92)

<!-- END GENERATED -->
