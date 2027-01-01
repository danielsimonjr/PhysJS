[PhysJS Reference](../../index.md) / [Continuum](index.md) / coupleFluid

# coupleFluid

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/coupling.ts:30`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/continuum/coupling.ts#L30)

**Usage**

```ts
coupleFluid(world, fluid, particleRadius, groups)
```

Resolve discrete no-penetration contact between fluid particles and rigid colliders. Momentum exchange uses the rigid body's full point velocity and its inverse inertia in the world frame. Neither clock is advanced.

## Import

```ts
import { coupleFluid } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function coupleFluid(world: World, fluid: Fluid, particleRadius: number, groups?: InteractionGroups): number
```

## See Also

[`coupleGranular`](coupleGranular.md) · [`GranularBoundaryLoad`](GranularBoundaryLoad.md) · [`GranularCouplingOptions`](GranularCouplingOptions.md) · [`GranularCouplingReport`](GranularCouplingReport.md) · [`stepCoupledGranular`](stepCoupledGranular.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/coupling.ts#L30`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/continuum/coupling.ts#L30)

<!-- END GENERATED -->
