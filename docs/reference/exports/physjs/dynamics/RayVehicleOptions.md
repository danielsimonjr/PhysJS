[PhysJS Reference](../../index.md) / [Dynamics](index.md) / RayVehicleOptions

# RayVehicleOptions

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/dynamics/ray-vehicle.ts:60`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/dynamics/ray-vehicle.ts#L60)

**Usage**

```ts
interface RayVehicleOptions
```

> **Unverified:** no doc comment in source.

## Import

```ts
import type { RayVehicleOptions } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface RayVehicleOptions
```

## Public Members

<a id="member-controllerconvention"></a>
- `readonly controllerConvention?: "physjs" | "rapier"` — Rapier 3D interior ray normals and chassis waking. Defaults to PhysJS.
<a id="member-upaxis"></a>
- `readonly upAxis?: Axis` — *Unverified: no doc comment*
<a id="member-forwardaxis"></a>
- `readonly forwardAxis?: Axis` — *Unverified: no doc comment*
<a id="member-wheels"></a>
- `readonly wheels?: readonly RayVehicleWheelOptions[]` — *Unverified: no doc comment*

## See Also

[`addRayVehicleWheel`](addRayVehicleWheel.md) · [`createRayVehicle`](createRayVehicle.md) · [`getRayVehicleState`](getRayVehicleState.md) · [`RayVehicle`](RayVehicle.md) · [`RayVehicleContact`](RayVehicleContact.md) · [`RayVehicleState`](RayVehicleState.md)

## Reference

- [Public API index](../../../API.md)
- [Dynamics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/dynamics/ray-vehicle.ts#L60`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/dynamics/ray-vehicle.ts#L60)

<!-- END GENERATED -->
