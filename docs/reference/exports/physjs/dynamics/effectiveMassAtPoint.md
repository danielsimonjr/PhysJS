[PhysJS Reference](../../index.md) / [Dynamics](index.md) / effectiveMassAtPoint

# effectiveMassAtPoint

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/dynamics/mass-properties.ts:74`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/dynamics/mass-properties.ts#L74)

**Usage**

```ts
effectiveMassAtPoint(world, body, point, direction)
```

Effective mass in kg seen by an impulse along a world direction at a world point. Returns Infinity if the point cannot move in that direction. Accounts for the moment arm about the mass centre. Excludes external joints.

## Import

```ts
import { effectiveMassAtPoint } from '@danielsimonjr/physjs';
```

## TypeScript Signatures

```ts
function effectiveMassAtPoint(world: World, body: BodyHandle, point: NumericInput, direction: NumericInput): number
```

## See Also

[`BodyMassProperties`](BodyMassProperties.md) · [`getBodyMassProperties`](getBodyMassProperties.md) · [`addPersistentLoad`](addPersistentLoad.md) · [`addRayVehicleWheel`](addRayVehicleWheel.md) · [`applyAngularImpulse`](applyAngularImpulse.md) · [`applyBuoyancy`](applyBuoyancy.md)

## Reference

- [Public API index](../../../API.md)
- [Dynamics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/dynamics/mass-properties.ts#L74`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/dynamics/mass-properties.ts#L74)

<!-- END GENERATED -->
