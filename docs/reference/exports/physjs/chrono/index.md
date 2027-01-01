[PhysJS Reference](../../index.md) / chrono

# chrono

<!-- BEGIN GENERATED (api-docs-gen) -->

7 public exports in category **chrono**.

| Export | Kind | Description |
| --- | --- | --- |
| [`ChronoAxlePair`](ChronoAxlePair.md) | type | Single subsystem applied to both axles, a `[front, rear]` tuple, or `{ front, rear? }`. |
| [`ChronoJsonSource`](ChronoJsonSource.md) | type | Chrono JSON input as raw JSON text (with optional C/C++ comments) or a parsed object. |
| [`ChronoVehicleImportOptions`](ChronoVehicleImportOptions.md) | interface | Optional import overrides and servo defaults for {@link importChronoVehicleJson}. |
| [`ChronoVehicleJsonInput`](ChronoVehicleJsonInput.md) | interface | Input bundle or file-map for {@link importChronoVehicleJson}. |
| [`importChronoVehicleJson`](importChronoVehicleJson.md) | function | Import a Chrono::Vehicle 10 JSON vehicle bundle (or `WheeledVehicle` JSON with an in-memory `files` map / `resolveFile` callback) into a Phy |
| [`ImportedChronoChassis`](ImportedChronoChassis.md) | interface | Chassis body descriptor in PhysJS coordinates (`+X` right, `+Y` up, `+Z` forward). |
| [`ImportedChronoVehicle`](ImportedChronoVehicle.md) | interface | Output of {@link importChronoVehicleJson}, ready for `addBody` + `createVehicle`. |

<!-- END GENERATED -->
