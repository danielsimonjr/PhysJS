[PhysJS Reference](../../index.md) / [Dynamics](index.md) / RayVehicle

# RayVehicle

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/dynamics/ray-vehicle.ts:128`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/dynamics/ray-vehicle.ts#L128)

**Usage**

```ts
interface RayVehicle
```

> **Unverified:** no doc comment in source.

## Import

```ts
import type { RayVehicle } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface RayVehicle
```

## Public Members

<a id="member-chassis"></a>
- `readonly chassis: BodyHandle` — *Unverified: no doc comment*
<a id="member-controllerconvention"></a>
- `controllerConvention?: "physjs" | "rapier"` — *Unverified: no doc comment*
<a id="member-upaxis"></a>
- `upAxis: Axis` — *Unverified: no doc comment*
<a id="member-forwardaxis"></a>
- `forwardAxis: Axis` — *Unverified: no doc comment*
<a id="member-speed"></a>
- `speed: number` — Signed magnitude of the pre-update chassis velocity.
<a id="member-wheels"></a>
- `wheels: RayVehicleWheel[]` — *Unverified: no doc comment*

## See Also

[`addRayVehicleWheel`](addRayVehicleWheel.md) · [`createRayVehicle`](createRayVehicle.md) · [`getRayVehicleState`](getRayVehicleState.md) · [`RayVehicleContact`](RayVehicleContact.md) · [`RayVehicleOptions`](RayVehicleOptions.md) · [`RayVehicleState`](RayVehicleState.md)

## Reference

- [Public API index](../../../API.md)
- [Dynamics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/dynamics/ray-vehicle.ts#L128`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/dynamics/ray-vehicle.ts#L128)

<!-- END GENERATED -->
