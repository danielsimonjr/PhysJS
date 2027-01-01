[PhysJS Reference](../../index.md) / [chrono](index.md) / ChronoVehicleJsonInput

# ChronoVehicleJsonInput

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/chrono-vehicle.ts:41`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/chrono-vehicle.ts#L41)

**Usage**

```ts
interface ChronoVehicleJsonInput
```

Input bundle or file-map for {@link importChronoVehicleJson}.

## Import

```ts
import type { ChronoVehicleJsonInput } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface ChronoVehicleJsonInput
```

## Public Members

<a id="member-vehicle"></a>
- `readonly vehicle: ChronoJsonSource` — Top-level Chrono `WheeledVehicle` JSON.
<a id="member-files"></a>
- `readonly files?: Readonly<Record<string, ChronoJsonSource>>` — Optional in-memory path table for Chrono `"Input File"` / `"Property File"` lookups.
<a id="member-resolvefile"></a>
- `readonly resolveFile?: (path: string) => ChronoJsonSource` — Optional custom resolver invoked when a referenced path is absent from `files`.
<a id="member-chassis"></a>
- `readonly chassis?: ChronoJsonSource` — Direct subsystem overrides (bypass `"Input File"` path lookup when provided).
<a id="member-suspensions"></a>
- `readonly suspensions?: ChronoAxlePair<ChronoJsonSource>` — *Unverified: no doc comment*
<a id="member-steering"></a>
- `readonly steering?: ChronoJsonSource` — *Unverified: no doc comment*
<a id="member-antiroll"></a>
- `readonly antiRoll?: ChronoAxlePair<ChronoJsonSource>` — *Unverified: no doc comment*
<a id="member-wheels"></a>
- `readonly wheels?: ChronoAxlePair<ChronoJsonSource>` — *Unverified: no doc comment*
<a id="member-brakes"></a>
- `readonly brakes?: ChronoAxlePair<ChronoJsonSource>` — *Unverified: no doc comment*
<a id="member-tires"></a>
- `readonly tires?: ChronoAxlePair<ChronoJsonSource>` — *Unverified: no doc comment*
<a id="member-driveline"></a>
- `readonly driveline?: ChronoJsonSource` — *Unverified: no doc comment*
<a id="member-engine"></a>
- `readonly engine?: ChronoJsonSource` — *Unverified: no doc comment*
<a id="member-transmission"></a>
- `readonly transmission?: ChronoJsonSource` — *Unverified: no doc comment*

## See Also

[`ChronoAxlePair`](ChronoAxlePair.md) · [`ChronoJsonSource`](ChronoJsonSource.md) · [`ChronoVehicleImportOptions`](ChronoVehicleImportOptions.md) · [`importChronoVehicleJson`](importChronoVehicleJson.md) · [`ImportedChronoChassis`](ImportedChronoChassis.md) · [`ImportedChronoVehicle`](ImportedChronoVehicle.md)

## Reference

- [Public API index](../../../API.md)
- [chrono category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/chrono-vehicle.ts#L41`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/chrono-vehicle.ts#L41)

<!-- END GENERATED -->
