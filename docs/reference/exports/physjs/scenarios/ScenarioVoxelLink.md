[PhysJS Reference](../../index.md) / [Scenarios](index.md) / ScenarioVoxelLink

# ScenarioVoxelLink

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/scenario.ts:268`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/scenario.ts#L268)

**Usage**

```ts
interface ScenarioVoxelLink
```

Join grids after their instance poses have been resolved.

## Import

```ts
import type { ScenarioVoxelLink } from '@danielsimonjr/physjs';
```

## TypeScript Signatures

```ts
interface ScenarioVoxelLink
```

## Public Members

<a id="member-instancea"></a>
- `readonly instanceA: string` — *Unverified: no doc comment*
<a id="member-grida"></a>
- `readonly gridA: string` — *Unverified: no doc comment*
<a id="member-instanceb"></a>
- `readonly instanceB: string` — *Unverified: no doc comment*
<a id="member-gridb"></a>
- `readonly gridB: string` — *Unverified: no doc comment*
<a id="member-mode"></a>
- `readonly mode?: "surface" | "lattice"` — Defaults to whole-cell lattice links. Surface links use the live poses.
<a id="member-shift"></a>
- `readonly shift?: NumericInput` — *Unverified: no doc comment*

## See Also

[`applyScenarioHydraulic`](applyScenarioHydraulic.md) · [`createScenario`](createScenario.md) · [`getScenarioChain`](getScenarioChain.md) · [`getScenarioVoxelGrid`](getScenarioVoxelGrid.md) · [`LoadedController`](LoadedController.md) · [`LoadedHydraulic`](LoadedHydraulic.md)

## Reference

- [Public API index](../../../API.md)
- [Scenarios category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/scenario.ts#L268`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/scenario.ts#L268)

<!-- END GENERATED -->
