[PhysJS Reference](../../index.md) / [Dynamics](index.md) / LoadAdder

# LoadAdder

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** type · **Entry:** `.` · **Source:** [`functions/src/dynamics/loads.ts:19`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/dynamics/loads.ts#L19)

**Usage**

```ts
type LoadAdder
```

Adds a load to a body's accumulator for the next step.

## Import

```ts
import type { LoadAdder } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
type LoadAdder = (world: World, handle: BodyHandle, load: NumericInput) => void;
```

## See Also

[`applyForce`](applyForce.md) · [`applyTorque`](applyTorque.md) · [`addPersistentLoad`](addPersistentLoad.md) · [`addRayVehicleWheel`](addRayVehicleWheel.md) · [`applyAngularImpulse`](applyAngularImpulse.md) · [`applyBuoyancy`](applyBuoyancy.md)

## Reference

- [Public API index](../../../API.md)
- [Dynamics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/dynamics/loads.ts#L19`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/dynamics/loads.ts#L19)

<!-- END GENERATED -->
