[PhysJS Reference](../../index.md) / [chrono](index.md) / ImportedChronoChassis

# ImportedChronoChassis

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/chrono-vehicle.ts:84`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/chrono-vehicle.ts#L84)

**Usage**

```ts
interface ImportedChronoChassis
```

Chassis body descriptor in PhysJS coordinates (`+X` right, `+Y` up, `+Z` forward).

## Import

```ts
import type { ImportedChronoChassis } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface ImportedChronoChassis
```

## Public Members

<a id="member-type"></a>
- `readonly type: "dynamic"` — *Unverified: no doc comment*
<a id="member-mass"></a>
- `readonly mass: number` — *Unverified: no doc comment*
<a id="member-inertia"></a>
- `readonly inertia: Triple` — Principal moments `[Ix_right, Iy_up, Iz_fwd]` in kg m².

## See Also

[`ChronoAxlePair`](ChronoAxlePair.md) · [`ChronoJsonSource`](ChronoJsonSource.md) · [`ChronoVehicleImportOptions`](ChronoVehicleImportOptions.md) · [`ChronoVehicleJsonInput`](ChronoVehicleJsonInput.md) · [`importChronoVehicleJson`](importChronoVehicleJson.md) · [`ImportedChronoVehicle`](ImportedChronoVehicle.md)

## Reference

- [Public API index](../../../API.md)
- [chrono category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/chrono-vehicle.ts#L84`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/chrono-vehicle.ts#L84)

<!-- END GENERATED -->
