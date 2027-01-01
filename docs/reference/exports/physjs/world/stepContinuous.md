[PhysJS Reference](../../index.md) / [World](index.md) / stepContinuous

# stepContinuous

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/continuous.ts:893`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/world/continuous.ts#L893)

**Usage**

```ts
stepContinuous(world, dt, options)
```

Adaptive translational and rotational CCD with deterministic substeps. Each accepted substep counts in world.steps.

## Import

```ts
import { stepContinuous } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function stepContinuous(world: World, dt: number, options?: ContinuousOptions): number
```

## See Also

[`ContinuousImpact`](ContinuousImpact.md) · [`ContinuousOptions`](ContinuousOptions.md) · [`ActiveContact`](ActiveContact.md) · [`addBody`](addBody.md) · [`addChain`](addChain.md) · [`addCollider`](addCollider.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/continuous.ts#L893`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/world/continuous.ts#L893)

<!-- END GENERATED -->
