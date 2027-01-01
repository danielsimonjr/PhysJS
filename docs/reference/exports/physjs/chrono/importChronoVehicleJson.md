[PhysJS Reference](../../index.md) / [chrono](index.md) / importChronoVehicleJson

# importChronoVehicleJson

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/chrono-vehicle.ts:1153`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/chrono-vehicle.ts#L1153)

**Usage**

```ts
importChronoVehicleJson(input, importOptions?)
```

Import a Chrono::Vehicle 10 JSON vehicle bundle (or `WheeledVehicle` JSON with an in-memory `files` map / `resolveFile` callback) into a PhysJS chassis descriptor and `VehicleOptions` ready for `addBody` + `createVehicle`.

## Import

```ts
import { importChronoVehicleJson } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function importChronoVehicleJson(input: ChronoVehicleJsonInput, importOptions?: ChronoVehicleImportOptions): ImportedChronoVehicle
```

## See Also

[`ChronoAxlePair`](ChronoAxlePair.md) · [`ChronoJsonSource`](ChronoJsonSource.md) · [`ChronoVehicleImportOptions`](ChronoVehicleImportOptions.md) · [`ChronoVehicleJsonInput`](ChronoVehicleJsonInput.md) · [`ImportedChronoChassis`](ImportedChronoChassis.md) · [`ImportedChronoVehicle`](ImportedChronoVehicle.md)

## Reference

- [Public API index](../../../API.md)
- [chrono category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/chrono-vehicle.ts#L1153`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/chrono-vehicle.ts#L1153)

<!-- END GENERATED -->
