[PhysJS Reference](../../index.md) / [Dynamics](index.md) / RayVehicleContact

# RayVehicleContact

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/dynamics/ray-vehicle.ts:131`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/dynamics/ray-vehicle.ts#L131)

**Usage**

```ts
interface RayVehicleContact
```

> **Unverified:** no doc comment in source.

## Import

```ts
import type { RayVehicleContact } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface RayVehicleContact
```

## Public Members

<a id="member-hardpoint"></a>
- `readonly hardPoint: number[]` — *Unverified: no doc comment*
<a id="member-point"></a>
- `readonly point: readonly number[]` — Ray end and opposite ray direction on a miss.
<a id="member-normal"></a>
- `readonly normal: readonly number[]` — *Unverified: no doc comment*
<a id="member-hit"></a>
- `readonly hit?: RayHit` — *Unverified: no doc comment*
<a id="member-length"></a>
- `readonly length: number` — *Unverified: no doc comment*
<a id="member-suspensionforce"></a>
- `readonly suspensionForce: number` — Uncapped spring and damper load, N.
<a id="member-normalimpulse"></a>
- `readonly normalImpulse: number` — *Unverified: no doc comment*
<a id="member-forwardimpulse"></a>
- `readonly forwardImpulse: number` — *Unverified: no doc comment*
<a id="member-sideimpulse"></a>
- `readonly sideImpulse: number` — *Unverified: no doc comment*
<a id="member-rotation"></a>
- `readonly rotation: number` — *Unverified: no doc comment*

## See Also

[`addRayVehicleWheel`](addRayVehicleWheel.md) · [`createRayVehicle`](createRayVehicle.md) · [`getRayVehicleState`](getRayVehicleState.md) · [`RayVehicle`](RayVehicle.md) · [`RayVehicleOptions`](RayVehicleOptions.md) · [`RayVehicleState`](RayVehicleState.md)

## Reference

- [Public API index](../../../API.md)
- [Dynamics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/dynamics/ray-vehicle.ts#L131`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/dynamics/ray-vehicle.ts#L131)

<!-- END GENERATED -->
