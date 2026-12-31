[PhysJS Reference](../../index.md) / [Navigation & Geomagnetics](index.md) / geodeticToEnu

# geodeticToEnu

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/navigation.ts:98`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/navigation.ts#L98)

**Usage**

```ts
geodeticToEnu(reference, point)
```

East, north and up displacements in metres, measured in the reference tangent frame.

## Import

```ts
import { geodeticToEnu } from '@danielsimonjr/physjs';
```

## TypeScript Signatures

```ts
function geodeticToEnu(reference: GnssReference, point: GnssReference): number[]
```

## See Also

[`enuToGeodetic`](enuToGeodetic.md) · [`GnssReference`](GnssReference.md) · [`GnssSample`](GnssSample.md) · [`MagnetometerSample`](MagnetometerSample.md) · [`readGnss`](readGnss.md) · [`readMagnetometer`](readMagnetometer.md)

## Reference

- [Public API index](../../../API.md)
- [Navigation & Geomagnetics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/navigation.ts#L98`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/navigation.ts#L98)

<!-- END GENERATED -->
