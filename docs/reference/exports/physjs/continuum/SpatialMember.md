[PhysJS Reference](../../index.md) / [Continuum](index.md) / SpatialMember

# SpatialMember

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/spatial-element.ts:14`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/continuum/spatial-element.ts#L14)

**Usage**

```ts
interface SpatialMember
```

Member connecting spatial nodes.

## Import

```ts
import type { SpatialMember } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface SpatialMember
```

## Public Members

<a id="member-nodes"></a>
- `readonly nodes: readonly number[]` — *Unverified: no doc comment*
<a id="member-chord"></a>
- `readonly chord: number[]` — Undeformed chord and local X, Y, Z directions in world space.
<a id="member-axes"></a>
- `readonly axes: number[][]` — *Unverified: no doc comment*
<a id="member-length"></a>
- `readonly length: number` — *Unverified: no doc comment*
<a id="member-stiffness"></a>
- `readonly stiffness: number[]` — EA/L, GJ/L, EIy/L, EIz/L at the start.
<a id="member-transverse"></a>
- `readonly transverse?: BeamShear` — Shear data at the start.
<a id="member-corotation"></a>
- `readonly corotation?: "chrono-10"` — Optional direct transformation of local end actions.
<a id="member-profile"></a>
- `readonly profile?: BeamProfile` — *Unverified: no doc comment*
<a id="member-dynamics"></a>
- `readonly dynamics?: FpmDynamics` — *Unverified: no doc comment*
<a id="member-fpmplastic"></a>
- `readonly fpmPlastic?: FpmPlasticLaw` — *Unverified: no doc comment*
<a id="member-cosserat"></a>
- `readonly cosserat?: CosseratLaw` — *Unverified: no doc comment*
<a id="member-spline"></a>
- `readonly spline?: SplineSpan` — Local support of one higher-order spline span.

## See Also

[`SpatialMemberResult`](SpatialMemberResult.md) · [`AdaptiveMethod`](AdaptiveMethod.md) · [`AdaptiveModel`](AdaptiveModel.md) · [`AdaptiveStepError`](AdaptiveStepError.md) · [`AdaptiveStepOptions`](AdaptiveStepOptions.md) · [`AdaptiveStepReport`](AdaptiveStepReport.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/spatial-element.ts#L14`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/continuum/spatial-element.ts#L14)

<!-- END GENERATED -->
