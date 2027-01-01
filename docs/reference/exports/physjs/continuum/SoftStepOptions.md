[PhysJS Reference](../../index.md) / [Continuum](index.md) / SoftStepOptions

# SoftStepOptions

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/soft-step.ts:76`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/continuum/soft-step.ts#L76)

**Usage**

```ts
interface SoftStepOptions
```

Controls for a soft body time step.

## Import

```ts
import type { SoftStepOptions } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface SoftStepOptions
```

## Public Members

<a id="member-ropefracture"></a>
- `readonly ropeFracture?: SoftRopeFractureOptions` — Preserve material when structural links on open strands exceed the threshold.
<a id="member-cellfracture"></a>
- `readonly cellFracture?: SoftFractureOptions` — Open tensile seams on implicit bodies instead of deleting overstretched edges.
<a id="member-clusterjoints"></a>
- `readonly clusterJoints?: readonly SoftClusterJoint[]` — Live joints to solve with the selected lattices. Independent of surface contacts.
<a id="member-surfacecontacts"></a>
- `readonly surfaceContacts?: boolean | SoftSurfaceContactOptions` — Couple live segments and triangles to rigid colliders and optionally each other. Off by default.
<a id="member-iterations"></a>
- `readonly iterations?: number` — Number of coupled sweeps, defaults to the world's solver iterations.
<a id="member-hooks"></a>
- `readonly hooks?: StepHooks` — *Unverified: no doc comment*

## See Also

[`createWasmSoftStepper`](createWasmSoftStepper.md) · [`SoftStepReport`](SoftStepReport.md) · [`stepSoftBodies`](stepSoftBodies.md) · [`AdaptiveMethod`](AdaptiveMethod.md) · [`AdaptiveModel`](AdaptiveModel.md) · [`AdaptiveStepError`](AdaptiveStepError.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/soft-step.ts#L76`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/continuum/soft-step.ts#L76)

<!-- END GENERATED -->
