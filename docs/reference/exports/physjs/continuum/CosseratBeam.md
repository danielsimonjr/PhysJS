[PhysJS Reference](../../index.md) / [Continuum](index.md) / CosseratBeam

# CosseratBeam

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/cosserat.ts:41`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/continuum/cosserat.ts#L41)

**Usage**

```ts
interface CosseratBeam
```

Cosserat member, linear at one point unless a spline is requested.

## Import

```ts
import type { CosseratBeam } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface CosseratBeam
```

## Public Members

<a id="member-damping"></a>
- `readonly damping?: CosseratDamping` — Distributed material damping, independent of mass-proportional damping.
<a id="member-fibersection"></a>
- `readonly fiberSection?: CosseratFiberSection` — Integrate axial and shear stresses over triangles in the local Y,Z plane. Define yielding on fiber materials instead of on the six resultants.
<a id="member-rigiditymatrix"></a>
- `readonly rigidityMatrix?: CosseratMatrix` — Override all six elastic rigidities and their couplings in the local axes. Supply shearRigidity on conventional diagonal sections.
<a id="member-endrigiditymatrix"></a>
- `readonly endRigidityMatrix?: CosseratMatrix` — Optional second matrix, linearly interpolated in the original normalized knot coordinate. A two-node member uses its midpoint value.
<a id="member-spline"></a>
- `readonly spline?: BeamSpline` — Use a clamped higher-order control net instead of two endpoints.
<a id="member-plasticity"></a>
- `readonly plasticity?: CosseratPlasticity` — *Unverified: no doc comment*
<a id="member-momentrule"></a>
- `readonly momentRule?: "average" | "variational"` — Exact derivatives of section strain energy by default. 'average' distributes the force couple by basis value as in Chrono 10.
<a id="member-historyrule"></a>
- `readonly historyRule?: "converged" | "velocity-predictor"` — By default only converged states advance the material. Select 'velocity-predictor' to include a free-flight excursion before each converged dynamic substep.

## See Also

[`CosseratDamping`](CosseratDamping.md) · [`CosseratHistory`](CosseratHistory.md) · [`CosseratMatrix`](CosseratMatrix.md) · [`CosseratPlasticity`](CosseratPlasticity.md) · [`CosseratResponse`](CosseratResponse.md) · [`cosseratSectionResponse`](cosseratSectionResponse.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/cosserat.ts#L41`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/continuum/cosserat.ts#L41)

<!-- END GENERATED -->
