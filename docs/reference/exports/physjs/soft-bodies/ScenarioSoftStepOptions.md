[PhysJS Reference](../../index.md) / [Soft Bodies](index.md) / ScenarioSoftStepOptions

# ScenarioSoftStepOptions

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/soft-scenario-step.ts:25`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/soft-scenario-step.ts#L25)

**Usage**

```ts
interface ScenarioSoftStepOptions
```

> **Unverified:** no doc comment in source.

## Import

```ts
import type { ScenarioSoftStepOptions } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface ScenarioSoftStepOptions
```

## Public Members

<a id="member-splitskins"></a>
- `readonly splitSkins?: boolean` — Transfer named mesh and refined surface bindings to separated bodies.
<a id="member-advance"></a>
- `readonly advance?: (world: World, bodies: readonly SoftBody[], dt: number, options?: SoftStepOptions) => SoftStepReport` — *Unverified: no doc comment*
<a id="member-splitclusters"></a>
- `readonly splitClusters?: boolean | "joint-frames"` — Rebind particle subsets, cluster meshes and eligible joints on fracture. Use 'joint-frames' to transfer orientation constraints and live axis controls too.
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

[`ScenarioSoftStepReport`](ScenarioSoftStepReport.md) · [`stepScenarioSoftBodies`](stepScenarioSoftBodies.md) · [`getScenarioSoftClusterMesh`](getScenarioSoftClusterMesh.md) · [`ScenarioClusterPiece`](ScenarioClusterPiece.md) · [`scenarioCollisionSkins`](scenarioCollisionSkins.md) · [`ScenarioSkinPiece`](ScenarioSkinPiece.md)

## Reference

- [Public API index](../../../API.md)
- [Soft Bodies category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/soft-scenario-step.ts#L25`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/soft-scenario-step.ts#L25)

<!-- END GENERATED -->
