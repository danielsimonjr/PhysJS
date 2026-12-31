[PhysJS Reference](../../index.md) / [Continuum](index.md) / SpatialBeamBushing

# SpatialBeamBushing

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/beam-bushing.ts:20`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/continuum/beam-bushing.ts#L20)

**Usage**

```ts
interface SpatialBeamBushing
```

Translational XYZ then angular XYZ in the moving attachment axes of node B.

## Import

```ts
import type { SpatialBeamBushing } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface SpatialBeamBushing
```

## Public Members

<a id="member-nodes"></a>
- `readonly nodes: readonly number[]` — Two distinct nodes, A and B, with independent spatial degrees of freedom.
<a id="member-position"></a>
- `readonly position: readonly number[]` — Common attachment position in the reference configuration, world m.
<a id="member-rotation"></a>
- `readonly rotation?: readonly number[]` — Initial attachment frame, scalar-first unit quaternion. Defaults to identity.
<a id="member-stiffness"></a>
- `readonly stiffness: readonly number[] | Matrix` — Six nonnegative diagonal coefficients or a symmetric positive definite 6×6 matrix.
<a id="member-damping"></a>
- `readonly damping?: readonly number[] | Matrix` — Six nonnegative dashpot coefficients or a symmetric positive definite 6×6 matrix.
<a id="member-preload"></a>
- `readonly preload?: readonly number[]` — Force and couple applied to A at the unloaded pose (N and N m).
<a id="member-convention"></a>
- `readonly convention?: "energy" | "chrono-10"` — Use virtual work by default. 'chrono-10' uses the separate native force arms and the uncorrected rotation-vector torque.

## See Also

[`BeamBushingData`](BeamBushingData.md) · [`spatialBeamBushingForces`](spatialBeamBushingForces.md) · [`SpatialBeamBushingResult`](SpatialBeamBushingResult.md) · [`AdaptiveMethod`](AdaptiveMethod.md) · [`AdaptiveModel`](AdaptiveModel.md) · [`AdaptiveStepError`](AdaptiveStepError.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/beam-bushing.ts#L20`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/continuum/beam-bushing.ts#L20)

<!-- END GENERATED -->
