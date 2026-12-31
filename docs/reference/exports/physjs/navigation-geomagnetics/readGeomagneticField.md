[PhysJS Reference](../../index.md) / [Navigation & Geomagnetics](index.md) / readGeomagneticField

# readGeomagneticField

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/geomagnetic.ts:147`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/geomagnetic.ts#L147)

**Usage**

```ts
readGeomagneticField(world, mount, source)
```

Resolve the local magnetic field through ECEF into the fixed world and then the mount.

## Import

```ts
import { readGeomagneticField } from '@danielsimonjr/physjs';
```

## TypeScript Signatures

```ts
function readGeomagneticField(world: World, mount: InstrumentMount, source: GeographicMagneticField): MagnetometerSample
```

## See Also

[`GeographicMagneticField`](GeographicMagneticField.md) · [`geomagneticField`](geomagneticField.md) · [`MagneticElements`](MagneticElements.md) · [`MagneticModel`](MagneticModel.md)

## Reference

- [Public API index](../../../API.md)
- [Navigation & Geomagnetics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/geomagnetic.ts#L147`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/geomagnetic.ts#L147)

<!-- END GENERATED -->
