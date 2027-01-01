[PhysJS Reference](../../index.md) / [Continuum](index.md) / spatialBeamSplineLoad

# spatialBeamSplineLoad

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/spline-element.ts:315`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/continuum/spline-element.ts#L315)

**Usage**

```ts
spatialBeamSplineLoad(model, element, t, load)
```

Project a point force and couple (six world components) onto the active controls in member node order. Evaluate at the current pose, without mutating the model. This is not a follower-load tangent.

## Import

```ts
import { spatialBeamSplineLoad } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function spatialBeamSplineLoad(model: Model, element: number, t: number, load: readonly number[]): number[]
```

## See Also

[`spatialBeamSplineFrame`](spatialBeamSplineFrame.md) · [`SplineFrame`](SplineFrame.md) · [`SplineStation`](SplineStation.md) · [`AdaptiveMethod`](AdaptiveMethod.md) · [`AdaptiveModel`](AdaptiveModel.md) · [`AdaptiveStepError`](AdaptiveStepError.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/spline-element.ts#L315`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/continuum/spline-element.ts#L315)

<!-- END GENERATED -->
