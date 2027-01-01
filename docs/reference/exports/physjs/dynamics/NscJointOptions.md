[PhysJS Reference](../../index.md) / [Dynamics](index.md) / NscJointOptions

# NscJointOptions

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/dynamics/nsc.ts:15`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/dynamics/nsc.ts#L15)

**Usage**

```ts
interface NscJointOptions
```

Scalar hard constraints sharing the contact iteration budget. Lock projects anchor error on A's moving marker and hinge tilt on quaternion coordinates. Direction projects world offsets and axis dots.

## Import

```ts
import type { NscJointOptions } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface NscJointOptions
```

## Public Members

<a id="member-model"></a>
- `readonly model: "direction" | "lock"` — Lock accepts a spherical or hinge joint. Direction accepts a universal or hinge.
<a id="member-framea"></a>
- `readonly frameA?: readonly number[]` — Unit marker quaternion [w,x,y,z] in A's body frame. For a hinge its local Z must coincide with the hinge axis. Universal axes come from the joint.

## See Also

[`NscContactOptions`](NscContactOptions.md) · [`addPersistentLoad`](addPersistentLoad.md) · [`addRayVehicleWheel`](addRayVehicleWheel.md) · [`applyAngularImpulse`](applyAngularImpulse.md) · [`applyBuoyancy`](applyBuoyancy.md) · [`applyDrag`](applyDrag.md)

## Reference

- [Public API index](../../../API.md)
- [Dynamics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/dynamics/nsc.ts#L15`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/dynamics/nsc.ts#L15)

<!-- END GENERATED -->
