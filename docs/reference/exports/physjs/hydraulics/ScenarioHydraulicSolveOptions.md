[PhysJS Reference](../../index.md) / [Hydraulics](index.md) / ScenarioHydraulicSolveOptions

# ScenarioHydraulicSolveOptions

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/hydraulic-step.ts:290`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/hydraulic-step.ts#L290)

**Usage**

```ts
interface ScenarioHydraulicSolveOptions
```

> **Unverified:** no doc comment in source.

## Import

```ts
import type { ScenarioHydraulicSolveOptions } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface ScenarioHydraulicSolveOptions
```

## Public Members

<a id="member-railcommand"></a>
- `readonly railCommand?: number` — Signed inlet spool command. Required only when the scenario has a rail.
<a id="member-machinesettings"></a>
- `readonly machineSettings?: Readonly<Record<string, number>>` — Per-step signed displacement overrides by machine ID, in [-1,1].
<a id="member-advance"></a>
- `readonly advance?: (world: World, dt: number, hooks?: StepHooks) => void` — Synchronous, repeatable rigid step on a trial world. Defaults to step.
<a id="member-maxiterations"></a>
- `readonly maxIterations?: number` — Newton updates allowed before the entire step is rejected. Default 16.
<a id="member-forcetolerance"></a>
- `readonly forceTolerance?: number` — Absolute tolerance on the largest axial force mismatch, N. Default 1e-7.
<a id="member-torquetolerance"></a>
- `readonly torqueTolerance?: number` — Absolute tolerance on the largest shaft torque mismatch, N m. Default 1e-9.

## See Also

[`HydraulicDrive`](HydraulicDrive.md) · [`HydraulicSolveOptions`](HydraulicSolveOptions.md) · [`stepHydraulicWorld`](stepHydraulicWorld.md) · [`stepScenarioHydraulics`](stepScenarioHydraulics.md)

## Reference

- [Public API index](../../../API.md)
- [Hydraulics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/hydraulic-step.ts#L290`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/hydraulic-step.ts#L290)

<!-- END GENERATED -->
