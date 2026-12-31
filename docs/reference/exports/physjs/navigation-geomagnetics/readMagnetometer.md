[PhysJS Reference](../../index.md) / [Navigation & Geomagnetics](index.md) / readMagnetometer

# readMagnetometer

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/navigation.ts:131`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/navigation.ts#L131)

**Usage**

```ts
readMagnetometer(world, mount, fieldWorld)
```

Resolve an imposed, uniform world magnetic field (tesla) in instrument axes.

## Import

```ts
import { readMagnetometer } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function readMagnetometer(world: World, mount: InstrumentMount, fieldWorld: NumericInput): MagnetometerSample
```

## See Also

[`enuToGeodetic`](enuToGeodetic.md) · [`geodeticToEnu`](geodeticToEnu.md) · [`GnssReference`](GnssReference.md) · [`GnssSample`](GnssSample.md) · [`MagnetometerSample`](MagnetometerSample.md) · [`readGnss`](readGnss.md)

## Reference

- [Public API index](../../../API.md)
- [Navigation & Geomagnetics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/navigation.ts#L131`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/navigation.ts#L131)

<!-- END GENERATED -->
