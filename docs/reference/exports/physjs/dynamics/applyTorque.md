[PhysJS Reference](../../index.md) / [Dynamics](index.md) / applyTorque

# applyTorque

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/dynamics/loads.ts:56`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/dynamics/loads.ts#L56)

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

[`applyForce`](applyForce.md) · [`getForce`](getForce.md) · [`getTorque`](getTorque.md) · [`LoadAdder`](LoadAdder.md) · [`resetForces`](resetForces.md) · [`resetTorques`](resetTorques.md)

## Reference

- [Public API index](../../../API.md)
- [Dynamics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/dynamics/loads.ts#L56`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/dynamics/loads.ts#L56)

<!-- END GENERATED -->
