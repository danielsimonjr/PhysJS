[PhysJS Reference](../../index.md) / [Vehicles](index.md) / VehicleAntiRollOptions

# VehicleAntiRollOptions

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/vehicle-axle.ts:39`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/vehicle-axle.ts#L39)

**Usage**

```ts
interface VehicleAntiRollOptions
```

Two coaxial cranks on chassis +X bearings, linked by a torsion spring.

## Import

```ts
import type { VehicleAntiRollOptions } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface VehicleAntiRollOptions
```

## Public Members

<a id="member-lever"></a>
- `readonly lever: number` — Pivot to tip along +Z, m.
<a id="member-drop"></a>
- `readonly drop: number` — Initial height of each tip above its suspension attachment, m.
<a id="member-mass"></a>
- `readonly mass: number` — One crank's mass (kg) and principal moments (kg m²) at its midpoint.
<a id="member-inertia"></a>
- `readonly inertia: readonly number[]` — *Unverified: no doc comment*
<a id="member-stiffness"></a>
- `readonly stiffness: number` — Twist stiffness in N m/rad and viscous damping in N m s/rad.
<a id="member-damping"></a>
- `readonly damping: number` — *Unverified: no doc comment*
<a id="member-pickup"></a>
- `readonly pickup?: number` — Fraction from lower pivot, rear arm pivot or axle centre to outer joint in (0,1]. Omit to load the hub centre.

## See Also

[`VehicleAntiRollArm`](VehicleAntiRollArm.md) · [`VehicleAntiRollArmState`](VehicleAntiRollArmState.md) · [`VehicleAntiRollState`](VehicleAntiRollState.md) · [`VehicleAxles`](VehicleAxles.md) · [`VehicleShockOptions`](VehicleShockOptions.md) · [`VehicleShockState`](VehicleShockState.md)

## Reference

- [Public API index](../../../API.md)
- [Vehicles category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/vehicle-axle.ts#L39`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/vehicle-axle.ts#L39)

<!-- END GENERATED -->
