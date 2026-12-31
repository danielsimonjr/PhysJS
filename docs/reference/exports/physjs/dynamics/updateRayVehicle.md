[PhysJS Reference](../../index.md) / [Dynamics](index.md) / updateRayVehicle

# updateRayVehicle

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/dynamics/ray-vehicle.ts:235`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/dynamics/ray-vehicle.ts#L235)

**Usage**

```ts
updateRayVehicle(world, car, dt, filter)
```

Apply wheel impulses to the chassis before stepping the world.

## Import

```ts
import { updateRayVehicle } from '@danielsimonjr/physjs';
```

## TypeScript Signatures

```ts
function updateRayVehicle(world: World, car: RayVehicle, dt: number, filter?: Omit<QueryFilter, "excludeBody">): RayVehicleContact[]
```

## See Also

[`addRayVehicleWheel`](addRayVehicleWheel.md) · [`createRayVehicle`](createRayVehicle.md) · [`getRayVehicleState`](getRayVehicleState.md) · [`RayVehicle`](RayVehicle.md) · [`RayVehicleContact`](RayVehicleContact.md) · [`RayVehicleOptions`](RayVehicleOptions.md)

## Reference

- [Public API index](../../../API.md)
- [Dynamics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/dynamics/ray-vehicle.ts#L235`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/dynamics/ray-vehicle.ts#L235)

<!-- END GENERATED -->
