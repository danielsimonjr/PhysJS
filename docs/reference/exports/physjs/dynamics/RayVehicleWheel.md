[PhysJS Reference](../../index.md) / [Dynamics](index.md) / RayVehicleWheel

# RayVehicleWheel

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/dynamics/ray-vehicle.ts:113`](https://github.com/danielsimonjr/PhysJS/blob/692fe3a3fb4c068cbb22aa6f403f54d03be84a4b/functions/src/dynamics/ray-vehicle.ts#L113)

**Usage**

```ts
interface RayVehicleWheel
```

> **Unverified:** no doc comment in source.

## Import

```ts
import type { RayVehicleWheel } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface RayVehicleWheel
```

## Public Members

<a id="member-options"></a>
- `options: { maxTravel: number; stiffness: number; compression: number; relaxation: number; maxForce: number; frictionSlip: number; sideStiffness: number; steering: number; engineForce: number; brake: number; anchor: number[]; direction: number[]; axle: number[]; restLength: number; radius: number; }` — *Unverified: no doc comment*
<a id="member-rotation"></a>
- `rotation: number` — Accumulated rolling angle, radians.
<a id="member-deltarotation"></a>
- `deltaRotation: number` — Rotation to carry into the next airborne frame.

## See Also

[`addRayVehicleWheel`](addRayVehicleWheel.md) · [`createRayVehicle`](createRayVehicle.md) · [`getRayVehicleState`](getRayVehicleState.md) · [`RayVehicle`](RayVehicle.md) · [`RayVehicleContact`](RayVehicleContact.md) · [`RayVehicleOptions`](RayVehicleOptions.md)

## Reference

- [Public API index](../../../API.md)
- [Dynamics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/dynamics/ray-vehicle.ts#L113`](https://github.com/danielsimonjr/PhysJS/blob/692fe3a3fb4c068cbb22aa6f403f54d03be84a4b/functions/src/dynamics/ray-vehicle.ts#L113)

<!-- END GENERATED -->
