[PhysJS Reference](../../index.md) / [Navigation & Geomagnetics](index.md) / readGnss

# readGnss

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/navigation.ts:111`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/navigation.ts#L111)

**Usage**

```ts
readGnss(world, mount, reference, positionErrorEnu)
```

Sample the antenna position and rigid point velocity. Optional ENU position error in metres.

## Import

```ts
import { readGnss } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function readGnss(world: World, mount: InstrumentMount, reference: GnssReference, positionErrorEnu?: NumericInput): GnssSample
```

## See Also

[`enuToGeodetic`](enuToGeodetic.md) · [`geodeticToEnu`](geodeticToEnu.md) · [`GnssReference`](GnssReference.md) · [`GnssSample`](GnssSample.md) · [`MagnetometerSample`](MagnetometerSample.md) · [`readMagnetometer`](readMagnetometer.md)

## Reference

- [Public API index](../../../API.md)
- [Navigation & Geomagnetics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/navigation.ts#L111`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/navigation.ts#L111)

<!-- END GENERATED -->
