[PhysJS Reference](../../index.md) / [Continuum](index.md) / SoftStepReport

# SoftStepReport

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/soft-step.ts:91`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/continuum/soft-step.ts#L91)

**Usage**

```ts
interface SoftStepReport
```

Measurements returned by the soft body step.

## Import

```ts
import type { SoftStepReport } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface SoftStepReport
```

## Public Members

<a id="member-ropesplits"></a>
- `ropeSplits?: (SoftRopeSplit & { body: number; edge: number; })[]` — Successful strand divisions. Indices refer to the strand before each division.
<a id="member-fractures"></a>
- `fractures?: (SoftCellSplit & { body: number; seed: number; })[]` — Accepted seams, in input order, with the index of the initiating element.
<a id="member-elastic"></a>
- `elastic?: SoftElasticReport[]` — Last finite-element solve per participating body, in caller order.
<a id="member-clusterjoints"></a>
- `clusterJoints?: SoftClusterJointReaction[]` — Coupled cluster joint reactions in the same order as the step options.
<a id="member-surfacecontacts"></a>
- `surfaceContacts?: SoftSurfaceContact[]` — One record per boundary reaction row, only when surfaceContacts is enabled.
<a id="member-deformablecontacts"></a>
- `deformableContacts?: SoftDeformableContact[]` — Deformable pairs, including self contact. Only when surfaceContacts.deformable is enabled.
<a id="member-recovery"></a>
- `recovery?: SoftRecoveryReport` — Initial intersections and correction impulses, if recovery was enabled.
<a id="member-iterations"></a>
- `iterations: number` — Largest sweep count among active soft islands, or the base count if none.
<a id="member-constraints"></a>
- `constraints: number` — Mobile elastic rows, excluding rigid contacts and joints.
<a id="member-maxstrain"></a>
- `maxStrain: number` — Largest tensile strain across the active structural edges before tearing.
<a id="member-tears"></a>
- `tears: (SoftTear & { body: number; })[]` — Body indices refer to the input order.

## See Also

[`createWasmSoftStepper`](createWasmSoftStepper.md) · [`SoftStepOptions`](SoftStepOptions.md) · [`stepSoftBodies`](stepSoftBodies.md) · [`AdaptiveMethod`](AdaptiveMethod.md) · [`AdaptiveModel`](AdaptiveModel.md) · [`AdaptiveStepError`](AdaptiveStepError.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/soft-step.ts#L91`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/continuum/soft-step.ts#L91)

<!-- END GENERATED -->
