[PhysJS Reference](../../index.md) / [Vehicles](index.md) / VehicleArmOptions

# VehicleArmOptions

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/vehicle-wishbone.ts:30`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/vehicle-wishbone.ts#L30)

**Usage**

```ts
interface VehicleArmOptions
```

Geometry in the chassis frame at the configured initial hub height.

## Import

```ts
import type { VehicleArmOptions } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface VehicleArmOptions
```

## Public Members

<a id="member-span"></a>
- `readonly span: number` — Horizontal distance from inboard pivot to outer ball in metres.
<a id="member-rise"></a>
- `readonly rise?: number` — Outer ball height minus inboard pivot height in metres. Defaults to zero.
<a id="member-mass"></a>
- `readonly mass: number` — Arm mass in kg, in addition to the upright.
<a id="member-inertia"></a>
- `readonly inertia: readonly number[]` — Principal inertia at the arm midpoint in the initial chassis axes, kg m².

## See Also

[`VehicleArm`](VehicleArm.md) · [`VehicleArmState`](VehicleArmState.md) · [`VehicleWishbone`](VehicleWishbone.md) · [`VehicleWishboneOptions`](VehicleWishboneOptions.md) · [`VehicleWishboneState`](VehicleWishboneState.md)

## Reference

- [Public API index](../../../API.md)
- [Vehicles category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/vehicle-wishbone.ts#L30`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/vehicle-wishbone.ts#L30)

<!-- END GENERATED -->
