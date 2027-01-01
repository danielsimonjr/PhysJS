[PhysJS Reference](../../index.md) / [Vehicles](index.md) / DifferentialLocks

# DifferentialLocks

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/vehicle-driveline.ts:60`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/vehicle-driveline.ts#L60)

**Usage**

```ts
interface DifferentialLocks
```

Commanded clutch capacity fractions. Omitted commands release the lock for this step.

## Import

```ts
import type { DifferentialLocks } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface DifferentialLocks
```

## Public Members

<a id="member-front"></a>
- `readonly front?: number` — *Unverified: no doc comment*
<a id="member-rear"></a>
- `readonly rear?: number` — *Unverified: no doc comment*
<a id="member-center"></a>
- `readonly center?: number` — *Unverified: no doc comment*

## See Also

[`ConicalGearState`](ConicalGearState.md) · [`DrivenAxleOptions`](DrivenAxleOptions.md) · [`ShaftDrivelineInput`](ShaftDrivelineInput.md) · [`ShaftDrivelineOptions`](ShaftDrivelineOptions.md) · [`ShaftDrivelineResult`](ShaftDrivelineResult.md) · [`ShaftDrivelineStand`](ShaftDrivelineStand.md)

## Reference

- [Public API index](../../../API.md)
- [Vehicles category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/vehicle-driveline.ts#L60`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/vehicle-driveline.ts#L60)

<!-- END GENERATED -->
