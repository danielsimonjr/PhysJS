[PhysJS Reference](../../index.md) / [FMI](index.md) / fmi3IntermediateReferences

# fmi3IntermediateReferences

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/fmi/intermediate.ts:66`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/fmi/intermediate.ts#L66)

**Usage**

```ts
fmi3IntermediateReferences(model, names)
```

Select the required intermediate variables before instantiating a co-simulation unit.

## Import

```ts
import { fmi3IntermediateReferences } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function fmi3IntermediateReferences(model: Fmi3Description, names: readonly string[]): Uint32Array<ArrayBuffer>
```

## See Also

[`Fmi3IntermediateBinding`](Fmi3IntermediateBinding.md) · [`Fmi3IntermediatePoint`](Fmi3IntermediatePoint.md) · [`Fmi3IntermediateResponse`](Fmi3IntermediateResponse.md) · [`Fmi3IntermediateSample`](Fmi3IntermediateSample.md) · [`Fmi3IntermediateUpdate`](Fmi3IntermediateUpdate.md)

## Reference

- [Public API index](../../../API.md)
- [FMI category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/fmi/intermediate.ts#L66`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/fmi/intermediate.ts#L66)

<!-- END GENERATED -->
