[PhysJS Reference](../../index.md) / [Soft Bodies](index.md) / ScenarioSoftClusterMesh

# ScenarioSoftClusterMesh

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/soft-cluster-scenario.ts:60`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/soft-cluster-scenario.ts#L60)

**Usage**

```ts
interface ScenarioSoftClusterMesh
```

Named mesh definition within a scenario cluster.

## Import

```ts
import type { ScenarioSoftClusterMesh } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface ScenarioSoftClusterMesh
```

## Public Members

<a id="member-id"></a>
- `readonly id: string` — Unique within this cluster.
<a id="member-binding"></a>
- `readonly binding: DirectSkinOptions | SoftSkinOptions` — Vertices in the cluster's rest frame, or particle indices on the parent body.
<a id="member-enabled"></a>
- `readonly enabled?: boolean` — *Unverified: no doc comment*
<a id="member-selfcontacts"></a>
- `readonly selfContacts?: boolean` — Override the owning lattice's self-contact setting for this mesh.
<a id="member-radius"></a>
- `readonly radius?: number` — Per-side stand-off, defaults to the step radius.
<a id="member-friction"></a>
- `readonly friction?: number` — *Unverified: no doc comment*
<a id="member-restitution"></a>
- `readonly restitution?: number` — *Unverified: no doc comment*
<a id="member-collisiongroups"></a>
- `readonly collisionGroups?: InteractionGroups` — *Unverified: no doc comment*
<a id="member-solvergroups"></a>
- `readonly solverGroups?: InteractionGroups` — *Unverified: no doc comment*

## See Also

[`getScenarioSoftClusterMesh`](getScenarioSoftClusterMesh.md) · [`ScenarioClusterPiece`](ScenarioClusterPiece.md) · [`ScenarioSoftCluster`](ScenarioSoftCluster.md) · [`ScenarioSoftClusterJoint`](ScenarioSoftClusterJoint.md)

## Reference

- [Public API index](../../../API.md)
- [Soft Bodies category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/soft-cluster-scenario.ts#L60`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/soft-cluster-scenario.ts#L60)

<!-- END GENERATED -->
