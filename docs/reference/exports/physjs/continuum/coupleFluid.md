[PhysJS Reference](../../index.md) / [Continuum](index.md) / coupleFluid

# coupleFluid

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/coupling.ts:20`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/continuum/coupling.ts#L20)

**Usage**

```ts
coupleFluid(world, fluid, particleRadius, groups)
```

Resolve discrete no-penetration contact between fluid particles and rigid colliders. Momentum exchange uses the rigid body's full point velocity and its inverse inertia in the world frame. Neither clock is advanced.

## Import

```ts
import { coupleFluid } from '@danielsimonjr/physjs';
```

## TypeScript Signatures

```ts
function coupleFluid(world: World, fluid: Fluid, particleRadius: number, groups?: InteractionGroups): number
```

## See Also

[`AdaptiveMethod`](AdaptiveMethod.md) · [`AdaptiveModel`](AdaptiveModel.md) · [`AdaptiveStepError`](AdaptiveStepError.md) · [`AdaptiveStepOptions`](AdaptiveStepOptions.md) · [`AdaptiveStepReport`](AdaptiveStepReport.md) · [`addSoftBody`](addSoftBody.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/coupling.ts#L20`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/continuum/coupling.ts#L20)

<!-- END GENERATED -->
