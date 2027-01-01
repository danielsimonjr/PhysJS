[PhysJS Reference](../../index.md) / [Scenarios](index.md) / ScenarioHydraulic

# ScenarioHydraulic

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/scenario.ts:169`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/scenario.ts#L169)

**Usage**

```ts
interface ScenarioHydraulic
```

Named actuator with body references, settings and initial state.

## Import

```ts
import type { ScenarioHydraulic } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface ScenarioHydraulic
```

## Public Members

<a id="member-id"></a>
- `readonly id: string` — *Unverified: no doc comment*
<a id="member-bodya"></a>
- `readonly bodyA: string` — *Unverified: no doc comment*
<a id="member-bodyb"></a>
- `readonly bodyB: string` — *Unverified: no doc comment*
<a id="member-options"></a>
- `readonly options: HydraulicOptions` — *Unverified: no doc comment*
<a id="member-state"></a>
- `readonly state: HydraulicState` — *Unverified: no doc comment*
<a id="member-referencelength"></a>
- `readonly referenceLength: number` — Anchor separation at zero stroke, m.
<a id="member-anchora"></a>
- `readonly anchorA: NumericInput` — Pivots in each body's local frame, metres.
<a id="member-anchorb"></a>
- `readonly anchorB: NumericInput` — *Unverified: no doc comment*

## See Also

[`applyScenarioHydraulic`](applyScenarioHydraulic.md) · [`createScenario`](createScenario.md) · [`getScenarioChain`](getScenarioChain.md) · [`getScenarioVoxelGrid`](getScenarioVoxelGrid.md) · [`LoadedController`](LoadedController.md) · [`LoadedHydraulic`](LoadedHydraulic.md)

## Reference

- [Public API index](../../../API.md)
- [Scenarios category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/scenario.ts#L169`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/scenario.ts#L169)

<!-- END GENERATED -->
