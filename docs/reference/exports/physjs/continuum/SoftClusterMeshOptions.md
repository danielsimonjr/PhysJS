[PhysJS Reference](../../index.md) / [Continuum](index.md) / SoftClusterMeshOptions

# SoftClusterMeshOptions

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/soft-cluster.ts:36`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/continuum/soft-cluster.ts#L36)

**Usage**

```ts
interface SoftClusterMeshOptions
```

Controls for collision and self contact on a cluster mesh.

## Import

```ts
import type { SoftClusterMeshOptions } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface SoftClusterMeshOptions
```

## Public Members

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

[`addSoftCluster`](addSoftCluster.md) · [`addSoftClusterMesh`](addSoftClusterMesh.md) · [`getSoftClusterShapeMatching`](getSoftClusterShapeMatching.md) · [`isSoftClusterLive`](isSoftClusterLive.md) · [`removeSoftCluster`](removeSoftCluster.md) · [`removeSoftClusterMesh`](removeSoftClusterMesh.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/soft-cluster.ts#L36`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/continuum/soft-cluster.ts#L36)

<!-- END GENERATED -->
