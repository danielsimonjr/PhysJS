[PhysJS Reference](../../index.md) / [Vehicles](index.md) / VehicleTieRod

# VehicleTieRod

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/vehicle-steering.ts:84`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/vehicle-steering.ts#L84)

**Usage**

```ts
interface VehicleTieRod
```

> **Unverified:** no doc comment in source.

## Import

```ts
import type { VehicleTieRod } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface VehicleTieRod
```

## Public Members

<a id="member-joint"></a>
- `readonly joint: JointHandle` — *Unverified: no doc comment*
<a id="member-kingpin"></a>
- `readonly kingpin: readonly number[]` — A point on the kingpin line, in carrier coordinates.
<a id="member-upper"></a>
- `readonly upper?: Vec` — Optional chassis-local upper end of a moving MacPherson steering axis.

## See Also

[`VehicleSteeringOptions`](VehicleSteeringOptions.md) · [`VehicleSteeringRack`](VehicleSteeringRack.md) · [`VehicleSteeringState`](VehicleSteeringState.md) · [`VehicleTieRodState`](VehicleTieRodState.md)

## Reference

- [Public API index](../../../API.md)
- [Vehicles category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/vehicle-steering.ts#L84`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/vehicle-steering.ts#L84)

<!-- END GENERATED -->
