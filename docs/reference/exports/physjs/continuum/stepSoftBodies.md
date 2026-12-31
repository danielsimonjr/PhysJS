[PhysJS Reference](../../index.md) / [Continuum](index.md) / stepSoftBodies

# stepSoftBodies

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/soft-step.ts:448`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/continuum/soft-step.ts#L448)

**Usage**

```ts
stepSoftBodies(world, bodies, dt, options)
```

Advance the whole world once. Include every soft body in this world in the same call.

## Import

```ts
import { stepSoftBodies } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function stepSoftBodies(world: World, bodies: readonly SoftBody[], dt: number, options?: SoftStepOptions): SoftStepReport
```

## See Also

[`createWasmSoftStepper`](createWasmSoftStepper.md) · [`SoftStepOptions`](SoftStepOptions.md) · [`SoftStepReport`](SoftStepReport.md) · [`AdaptiveMethod`](AdaptiveMethod.md) · [`AdaptiveModel`](AdaptiveModel.md) · [`AdaptiveStepError`](AdaptiveStepError.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/soft-step.ts#L448`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/continuum/soft-step.ts#L448)

<!-- END GENERATED -->
