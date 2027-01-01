[PhysJS Reference](../../index.md) / [Scenarios](index.md) / ScenarioAsset

# ScenarioAsset

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/scenario.ts:125`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/scenario.ts#L125)

**Usage**

```ts
interface ScenarioAsset
```

Reusable asset in a scenario description.

## Import

```ts
import type { ScenarioAsset } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface ScenarioAsset
```

## Public Members

<a id="member-id"></a>
- `readonly id: string` — *Unverified: no doc comment*
<a id="member-body"></a>
- `readonly body: BodyDescriptor` — *Unverified: no doc comment*
<a id="member-axislocks"></a>
- `readonly axisLocks?: AxisLocks` — Initial constraints in world coordinates for dynamic instances.
<a id="member-persistentload"></a>
- `readonly persistentLoad?: PersistentLoad` — Constant force and torque. Instance values replace asset values.
<a id="member-kinematictarget"></a>
- `readonly kinematicTarget?: KinematicOriginTarget` — Prescribe the authored pose for the first enabled step.
<a id="member-additionalmass"></a>
- `readonly additionalMass?: number | ColliderMassProperties` — Extra mass or complete inertial properties in the authored frame.
<a id="member-solver"></a>
- `readonly solver?: BodySolverOptions` — *Unverified: no doc comment*
<a id="member-colliders"></a>
- `readonly colliders?: readonly ColliderDescriptor[]` — *Unverified: no doc comment*
<a id="member-chains"></a>
- `readonly chains?: readonly ScenarioChain[]` — Chain IDs are local to this asset. Every instance owns separate segments.
<a id="member-voxelgrids"></a>
- `readonly voxelGrids?: readonly ScenarioVoxelGrid[]` — *Unverified: no doc comment*

## See Also

[`applyScenarioHydraulic`](applyScenarioHydraulic.md) · [`createScenario`](createScenario.md) · [`getScenarioChain`](getScenarioChain.md) · [`getScenarioVoxelGrid`](getScenarioVoxelGrid.md) · [`LoadedController`](LoadedController.md) · [`LoadedHydraulic`](LoadedHydraulic.md)

## Reference

- [Public API index](../../../API.md)
- [Scenarios category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/scenario.ts#L125`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/scenario.ts#L125)

<!-- END GENERATED -->
