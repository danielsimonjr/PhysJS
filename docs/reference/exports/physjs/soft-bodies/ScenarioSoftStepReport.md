[PhysJS Reference](../../index.md) / [Soft Bodies](index.md) / ScenarioSoftStepReport

# ScenarioSoftStepReport

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/soft-scenario-step.ts:12`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/soft-scenario-step.ts#L12)

**Usage**

```ts
interface ScenarioSoftStepReport
```

All named bodies advance together. The report's indices use the order at entry.

## Import

```ts
import type { ScenarioSoftStepReport } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface ScenarioSoftStepReport
```

## Public Members

<a id="member-bodynames"></a>
- `readonly bodyNames: readonly string[]` — *Unverified: no doc comment*
<a id="member-divisions"></a>
- `readonly divisions: readonly { parent: string; pieces: readonly (SoftPiece & { id: string; })[]; }[]` — Owners created by material-preserving fracture. The parent is listed first.
<a id="member-retained"></a>
- `readonly retained: readonly string[]` — Disconnected particles still share an owner because a skin or cluster is bound.
<a id="member-skinpieces"></a>
- `readonly skinPieces?: readonly ScenarioSkinPiece[]` — *Unverified: no doc comment*
<a id="member-clusterpieces"></a>
- `readonly clusterPieces: readonly ScenarioClusterPiece[]` — *Unverified: no doc comment*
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

[`ScenarioSoftStepOptions`](ScenarioSoftStepOptions.md) · [`stepScenarioSoftBodies`](stepScenarioSoftBodies.md) · [`getScenarioSoftClusterMesh`](getScenarioSoftClusterMesh.md) · [`ScenarioClusterPiece`](ScenarioClusterPiece.md) · [`scenarioCollisionSkins`](scenarioCollisionSkins.md) · [`ScenarioSkinPiece`](ScenarioSkinPiece.md)

## Reference

- [Public API index](../../../API.md)
- [Soft Bodies category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/soft-scenario-step.ts#L12`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/soft-scenario-step.ts#L12)

<!-- END GENERATED -->
