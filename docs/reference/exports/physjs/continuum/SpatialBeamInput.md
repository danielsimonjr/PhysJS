[PhysJS Reference](../../index.md) / [Continuum](index.md) / SpatialBeamInput

# SpatialBeamInput

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/spatial-beam.ts:204`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/continuum/spatial-beam.ts#L204)

**Usage**

```ts
interface SpatialBeamInput
```

Mixed conventional, Cosserat and fully populated beam elements.

## Import

```ts
import type { SpatialBeamInput } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface SpatialBeamInput
```

## Public Members

<a id="member-elements"></a>
- `readonly elements: readonly (FpmSpatialElement | SpatialBeamElement)[]` — *Unverified: no doc comment*
<a id="member-rotaryrule"></a>
- `readonly rotaryRule?: "chrono-10" | "world"` — Angular balance for centered lumped nodes. Defaults to world angular momentum. 'chrono-10' uses body spin and implicit gyroscopic torque.
<a id="member-bushings"></a>
- `readonly bushings?: readonly SpatialBeamBushing[]` — Optional six-axis springs and dampers connecting offset material frames.
<a id="member-sliders"></a>
- `readonly sliders?: readonly SpatialBeamSlider[]` — Frictionless sliding supports on spline members.
<a id="member-faceties"></a>
- `readonly faceTies?: readonly SpatialFaceTie[]` — Attach points at signed offsets from moving triangles.
<a id="member-wrenches"></a>
- `readonly wrenches?: readonly SpatialBeamWrench[]` — Point or line wrenches on Cosserat members.
<a id="member-nodes"></a>
- `readonly nodes: readonly SpatialBeamNode[]` — *Unverified: no doc comment*
<a id="member-checkpoint"></a>
- `readonly checkpoint?: SpatialBeamCheckpoint` — Optional state transfer from an identical reference model, dense or sparse.
<a id="member-gravity"></a>
- `readonly gravity?: readonly number[]` — *Unverified: no doc comment*
<a id="member-masslumping"></a>
- `readonly massLumping?: "endpoint" | "linear"` — Tapered mass and rotary inertia lumping. 'linear' integrates the linear shares of both nodes (default). 'endpoint' uses trapezoidal quadrature.
<a id="member-damping"></a>
- `readonly damping?: number` — Mass-proportional damping in 1/s.

## See Also

[`createSparseSpatialBeam`](createSparseSpatialBeam.md) · [`createSpatialBeam`](createSpatialBeam.md) · [`solveSparseSpatialBeam`](solveSparseSpatialBeam.md) · [`solveSpatialBeam`](solveSpatialBeam.md) · [`SparseSpatialBeam`](SparseSpatialBeam.md) · [`sparseSpatialBeamResponse`](sparseSpatialBeamResponse.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/spatial-beam.ts#L204`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/continuum/spatial-beam.ts#L204)

<!-- END GENERATED -->
