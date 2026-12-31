[PhysJS Reference](../../index.md) / [Dynamics](index.md) / applyTorque

# applyTorque

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/dynamics/loads.ts:37`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/dynamics/loads.ts#L37)

**Usage**

```ts
applyTorque(world, handle, load)
```

Adds a world-frame torque, N m (`[tz]` about +z in 2-D). Only dynamic bodies respond.

## Import

```ts
import { applyTorque } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function applyTorque(world: World, handle: BodyHandle, load: NumericInput): void
```

## See Also

[`applyForce`](applyForce.md) · [`LoadAdder`](LoadAdder.md) · [`addPersistentLoad`](addPersistentLoad.md) · [`addRayVehicleWheel`](addRayVehicleWheel.md) · [`applyAngularImpulse`](applyAngularImpulse.md) · [`applyBuoyancy`](applyBuoyancy.md)

## Reference

- [Public API index](../../../API.md)
- [Dynamics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/dynamics/loads.ts#L37`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/dynamics/loads.ts#L37)

<!-- END GENERATED -->
