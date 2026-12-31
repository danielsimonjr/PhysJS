[PhysJS Reference](../../index.md) / [Continuum](index.md) / AncfShellImpactOptions

# AncfShellImpactOptions

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/ancf-shell-impact.ts:24`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/continuum/ancf-shell-impact.ts#L24)

**Usage**

```ts
interface AncfShellImpactOptions
```

Fixed-step coupling settings plus bounds for adaptive impact localization.

## Import

```ts
import type { AncfShellImpactOptions } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface AncfShellImpactOptions
```

## Public Members

<a id="member-maxstep"></a>
- `readonly maxStep?: number` — Maximum free-flight step in seconds. Defaults to the requested interval.
<a id="member-contactstep"></a>
- `readonly contactStep?: number` — Maximum step in contact. Defaults to the smaller of maxStep and dt/32.
<a id="member-eventtolerance"></a>
- `readonly eventTolerance?: number` — Maximum time bracket for a change of patch activity. Defaults to contactStep/32.
<a id="member-maxdepthchange"></a>
- `readonly maxDepthChange?: number` — Optional maximum change in a patch's positive penetration per step, in metres.
<a id="member-minstep"></a>
- `readonly minStep?: number` — Minimum permitted subdivision, in seconds.
<a id="member-maxattempts"></a>
- `readonly maxAttempts?: number` — Combined budget for accepted and rejected steps. Default 4096.
<a id="member-advance"></a>
- `readonly advance?: (world: World, dt: number, hooks?: StepHooks) => void` — Use step (default) or createWasmStepper() for each private rigid trial.
<a id="member-maxiterations"></a>
- `readonly maxIterations?: number` — Force iteration controls. Defaults to 24 passes and relaxation 1.
<a id="member-relaxation"></a>
- `readonly relaxation?: number` — *Unverified: no doc comment*
<a id="member-relativetolerance"></a>
- `readonly relativeTolerance?: number` — Relative tolerance and absolute floors in N and N m.
<a id="member-forcetolerance"></a>
- `readonly forceTolerance?: number` — *Unverified: no doc comment*
<a id="member-torquetolerance"></a>
- `readonly torqueTolerance?: number` — *Unverified: no doc comment*
<a id="member-newton"></a>
- `readonly newton?: Omit<SparseSpatialSolverOptions, "steps">` — Inner shell solve options. Use linear only for sparse shells.

## See Also

[`AncfShellBodyImpulse`](AncfShellBodyImpulse.md) · [`AncfShellImpactError`](AncfShellImpactError.md) · [`AncfShellImpactEvent`](AncfShellImpactEvent.md) · [`AncfShellImpactReport`](AncfShellImpactReport.md) · [`AncfShellPatchImpulse`](AncfShellPatchImpulse.md) · [`stepAdaptiveCoupledAncfShell`](stepAdaptiveCoupledAncfShell.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/ancf-shell-impact.ts#L24`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/continuum/ancf-shell-impact.ts#L24)

<!-- END GENERATED -->
