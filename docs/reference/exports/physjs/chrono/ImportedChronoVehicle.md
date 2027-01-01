[PhysJS Reference](../../index.md) / [chrono](index.md) / ImportedChronoVehicle

# ImportedChronoVehicle

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/chrono-vehicle.ts:92`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/chrono-vehicle.ts#L92)

**Usage**

```ts
interface ImportedChronoVehicle
```

Output of {@link importChronoVehicleJson}, ready for `addBody` + `createVehicle`.

## Import

```ts
import type { ImportedChronoVehicle } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface ImportedChronoVehicle
```

## Public Members

<a id="member-name"></a>
- `readonly name?: string` — *Unverified: no doc comment*
<a id="member-chassis"></a>
- `readonly chassis: ImportedChronoChassis` — *Unverified: no doc comment*
<a id="member-comoffset"></a>
- `readonly comOffset: Triple` — Chassis COM offset `[x_right, y_up, z_fwd]` in m (in Chrono chassis frame).
<a id="member-options"></a>
- `readonly options: VehicleOptions` — *Unverified: no doc comment*
<a id="member-templates"></a>
- `readonly templates: Readonly<Record<string, string>>` — *Unverified: no doc comment*
<a id="member-ignored"></a>
- `readonly ignored: readonly string[]` — *Unverified: no doc comment*
<a id="member-warnings"></a>
- `readonly warnings: readonly string[]` — *Unverified: no doc comment*

## See Also

[`ChronoAxlePair`](ChronoAxlePair.md) · [`ChronoJsonSource`](ChronoJsonSource.md) · [`ChronoVehicleImportOptions`](ChronoVehicleImportOptions.md) · [`ChronoVehicleJsonInput`](ChronoVehicleJsonInput.md) · [`importChronoVehicleJson`](importChronoVehicleJson.md) · [`ImportedChronoChassis`](ImportedChronoChassis.md)

## Reference

- [Public API index](../../../API.md)
- [chrono category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/chrono-vehicle.ts#L92`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/chrono-vehicle.ts#L92)

<!-- END GENERATED -->
