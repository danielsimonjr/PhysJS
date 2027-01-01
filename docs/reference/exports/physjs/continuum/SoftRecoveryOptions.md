[PhysJS Reference](../../index.md) / [Continuum](index.md) / SoftRecoveryOptions

# SoftRecoveryOptions

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/soft-surface.ts:34`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/continuum/soft-surface.ts#L34)

**Usage**

```ts
interface SoftRecoveryOptions
```

Controls for overlap correction and self contact during recovery.

## Import

```ts
import type { SoftRecoveryOptions } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface SoftRecoveryOptions
```

## Public Members

<a id="member-overlapconstraints"></a>
- `readonly overlapConstraints?: boolean` — Use coupled pressure on closed surfaces. Disable to keep only feature contacts and self-contact filtering. Default true.
<a id="member-overlapselfregions"></a>
- `readonly overlapSelfRegions?: boolean` — Allow two disconnected regions of the same soft body to recover. Requires selfContacts and nonadjacent supports. Default true.
<a id="member-overlapskinvolume"></a>
- `readonly overlapSkinVolume?: boolean` — Include both surface radii or a surface radius and rigid contact skin in patch pressure. Default false.
<a id="member-overlapkeptdepth"></a>
- `readonly overlapKeptDepth?: number` — Fraction of the summed radii left at rest. Default 0.
<a id="member-overlappredictiondistance"></a>
- `readonly overlapPredictionDistance?: number` — Extra sampling distance in metres for a skin patch. Default 0.02.
<a id="member-overlapmultivolume"></a>
- `readonly overlapMultiVolume?: boolean` — Split the pressure on a closed soft pair into local constraints.
<a id="member-overlapsplit"></a>
- `readonly overlapSplit?: number` — Number of bins along each tangent axis. Default 3.
<a id="member-pairresponse"></a>
- `readonly pairResponse?: "rapier-normal" | "rapier-gradient" | "balanced"` — Closed soft pairs only. Rapier modes distribute a clipped patch to its vertices and can impart a net impulse. Default balanced.
<a id="member-rigidresponse"></a>
- `readonly rigidResponse?: "rapier-normal" | "rapier-gradient" | "balanced"` — Patch response for half-spaces, balls, capsules, cylinders, cones and convex polytopes. Default balanced.
<a id="member-patchconstraints"></a>
- `readonly patchConstraints?: "keep" | "stand-down" | "along-normal"` — Handle local contact rows that oppose a rigid pressure patch. The default suppresses those rows. Balanced recovery is unaffected.
<a id="member-overlapconstraintpace"></a>
- `readonly overlapConstraintPace?: number` — Scale pace for the pressure bias in keep mode. Default 1.
<a id="member-maxpatchspeed"></a>
- `readonly maxPatchSpeed?: number` — Override the patch bias cap in m/s. Defaults to pace times overlapConstraintPace in keep mode and 3 in the other modes.
<a id="member-rigid"></a>
- `readonly rigid?: boolean` — Also recover against supported solid rigid colliders. Default true.
<a id="member-pace"></a>
- `readonly pace?: number` — Maximum target separation speed (m/s) for an overlap. Default 0.5.
<a id="member-correction"></a>
- `readonly correction?: number` — Fraction of linearized intrusion to correct per step in (0, 1]. Default 0.2.
<a id="member-selfstanddown"></a>
- `readonly selfStandDown?: boolean` — Suppress self contact on crossed facets and inverted cells. Default true.

## See Also

[`SoftSurfaceContact`](SoftSurfaceContact.md) · [`SoftSurfaceContactOptions`](SoftSurfaceContactOptions.md) · [`SoftSurfaceLocation`](SoftSurfaceLocation.md) · [`AdaptiveMethod`](AdaptiveMethod.md) · [`AdaptiveModel`](AdaptiveModel.md) · [`AdaptiveStepError`](AdaptiveStepError.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/soft-surface.ts#L34`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/continuum/soft-surface.ts#L34)

<!-- END GENERATED -->
