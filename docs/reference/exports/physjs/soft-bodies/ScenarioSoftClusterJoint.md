[PhysJS Reference](../../index.md) / [Soft Bodies](index.md) / ScenarioSoftClusterJoint

# ScenarioSoftClusterJoint

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** type · **Entry:** `.` · **Source:** [`functions/src/soft-cluster-scenario.ts:544`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/soft-cluster-scenario.ts#L544)

**Usage**

```ts
type ScenarioSoftClusterJoint
```

One end is a particle selection. The second is either a rigid instance or a selection.

## Import

```ts
import type { ScenarioSoftClusterJoint } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
type ScenarioSoftClusterJoint = {
  readonly id: string;
  readonly cluster: string;
} & (
  | { readonly body: string; readonly targetCluster?: never }
  | { readonly targetCluster: string; readonly body?: never }
) &
  SoftClusterJointOptions;
```

## See Also

[`getScenarioSoftClusterMesh`](getScenarioSoftClusterMesh.md) · [`ScenarioClusterPiece`](ScenarioClusterPiece.md) · [`ScenarioSoftCluster`](ScenarioSoftCluster.md) · [`ScenarioSoftClusterMesh`](ScenarioSoftClusterMesh.md)

## Reference

- [Public API index](../../../API.md)
- [Soft Bodies category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/soft-cluster-scenario.ts#L544`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/soft-cluster-scenario.ts#L544)

<!-- END GENERATED -->
