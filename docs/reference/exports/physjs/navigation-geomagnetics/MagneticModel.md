[PhysJS Reference](../../index.md) / [Navigation & Geomagnetics](index.md) / MagneticModel

# MagneticModel

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** type · **Entry:** `.` · **Source:** [`functions/src/geomagnetic.ts:16`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/geomagnetic.ts#L16)

**Usage**

```ts
type MagneticModel
```

Model inputs for a geomagnetic field calculation.

## Import

```ts
import type { MagneticModel } from '@danielsimonjr/physjs';
```

## TypeScript Signatures

```ts
type MagneticModel =
  { readonly type: 'wmm2025'; readonly decimalYear: number } | { readonly type: 'dipole' };
```

## See Also

[`GeographicMagneticField`](GeographicMagneticField.md) · [`geomagneticField`](geomagneticField.md) · [`MagneticElements`](MagneticElements.md) · [`readGeomagneticField`](readGeomagneticField.md)

## Reference

- [Public API index](../../../API.md)
- [Navigation & Geomagnetics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/geomagnetic.ts#L16`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/geomagnetic.ts#L16)

<!-- END GENERATED -->
