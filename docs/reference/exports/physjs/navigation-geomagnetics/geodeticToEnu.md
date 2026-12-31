[PhysJS Reference](../../index.md) / [Navigation & Geomagnetics](index.md) / geodeticToEnu

# geodeticToEnu

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/navigation.ts:98`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/navigation.ts#L98)

**Usage**

```ts
geodeticToEnu(reference, point)
```

East, north and up displacements in metres, measured in the reference tangent frame.

## Import

```ts
import { geodeticToEnu } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function geodeticToEnu(reference: GnssReference, point: GnssReference): number[]
```

## See Also

[`enuToGeodetic`](enuToGeodetic.md) · [`GnssReference`](GnssReference.md) · [`GnssSample`](GnssSample.md) · [`MagnetometerSample`](MagnetometerSample.md) · [`readGnss`](readGnss.md) · [`readMagnetometer`](readMagnetometer.md)

## Reference

- [Public API index](../../../API.md)
- [Navigation & Geomagnetics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/navigation.ts#L98`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/navigation.ts#L98)

<!-- END GENERATED -->
