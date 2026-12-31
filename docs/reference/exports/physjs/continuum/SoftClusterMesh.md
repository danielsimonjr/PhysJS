[PhysJS Reference](../../index.md) / [Continuum](index.md) / SoftClusterMesh

# SoftClusterMesh

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/soft-cluster.ts:49`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/continuum/soft-cluster.ts#L49)

**Usage**

```ts
interface SoftClusterMesh
```

Collision mesh in a slot of a soft cluster.

## Import

```ts
import type { SoftClusterMesh } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface SoftClusterMesh
```

## Public Members

<a id="member-cluster"></a>
- `readonly cluster: SoftCluster` — *Unverified: no doc comment*
<a id="member-index"></a>
- `readonly index: number` — Slot within this cluster. Removed slots are never reused.
<a id="member-skin"></a>
- `readonly skin: SoftSkin` — *Unverified: no doc comment*
<a id="member-enabled"></a>
- `readonly enabled: boolean` — *Unverified: no doc comment*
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
- Source [`functions/src/continuum/soft-cluster.ts#L49`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/continuum/soft-cluster.ts#L49)

<!-- END GENERATED -->
