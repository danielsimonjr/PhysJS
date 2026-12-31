[PhysJS Reference](../../index.md) / [Hydraulics](index.md) / HydraulicSolveOptions

# HydraulicSolveOptions

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/hydraulic-step.ts:39`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/hydraulic-step.ts#L39)

**Usage**

```ts
interface HydraulicSolveOptions
```

Convergence controls for the coupled hydraulic solve.

## Import

```ts
import type { HydraulicSolveOptions } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface HydraulicSolveOptions
```

## Public Members

<a id="member-links"></a>
- `readonly links?: readonly HydraulicLink<number>[]` — Passive connections between chambers, indexed by drive.
<a id="member-rail"></a>
- `readonly rail?: HydraulicRailDrive` — Optional compliant common inlet shared by all drives.
<a id="member-machines"></a>
- `readonly machines?: readonly HydraulicMachine[]` — Reversible rotary machines sharing the rail, in report order.
<a id="member-torquetolerance"></a>
- `readonly torqueTolerance?: number` — Absolute tolerance on the largest shaft torque mismatch, N m. Default 1e-9.
<a id="member-forcetolerance"></a>
- `readonly forceTolerance?: number` — Absolute tolerance on the largest axial force mismatch, N. Default 1e-7.
<a id="member-maxiterations"></a>
- `readonly maxIterations?: number` — Newton updates allowed before the entire step is rejected. Default 16.
<a id="member-advance"></a>
- `readonly advance?: (world: World, dt: number, hooks?: StepHooks) => void` — Synchronous, repeatable rigid step on a trial world. Defaults to step.

## See Also

[`HydraulicDrive`](HydraulicDrive.md) · [`ScenarioHydraulicSolveOptions`](ScenarioHydraulicSolveOptions.md) · [`stepHydraulicWorld`](stepHydraulicWorld.md) · [`stepScenarioHydraulics`](stepScenarioHydraulics.md)

## Reference

- [Public API index](../../../API.md)
- [Hydraulics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/hydraulic-step.ts#L39`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/hydraulic-step.ts#L39)

<!-- END GENERATED -->
