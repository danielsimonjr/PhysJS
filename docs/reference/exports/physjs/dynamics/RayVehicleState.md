[PhysJS Reference](../../index.md) / [Dynamics](index.md) / RayVehicleState

# RayVehicleState

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/dynamics/ray-vehicle.ts:120`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/dynamics/ray-vehicle.ts#L120)

**Usage**

```ts
interface RayVehicleState
```

> **Unverified:** no doc comment in source.

## Import

```ts
import type { RayVehicleState } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface RayVehicleState
```

## Public Members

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

[`addRayVehicleWheel`](addRayVehicleWheel.md) · [`createRayVehicle`](createRayVehicle.md) · [`getRayVehicleState`](getRayVehicleState.md) · [`RayVehicle`](RayVehicle.md) · [`RayVehicleContact`](RayVehicleContact.md) · [`RayVehicleOptions`](RayVehicleOptions.md)

## Reference

- [Public API index](../../../API.md)
- [Dynamics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/dynamics/ray-vehicle.ts#L120`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/dynamics/ray-vehicle.ts#L120)

<!-- END GENERATED -->
