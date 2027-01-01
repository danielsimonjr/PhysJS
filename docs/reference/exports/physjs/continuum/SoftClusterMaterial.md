[PhysJS Reference](../../index.md) / [Continuum](index.md) / SoftClusterMaterial

# SoftClusterMaterial

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/soft-cluster.ts:136`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/continuum/soft-cluster.ts#L136)

**Usage**

```ts
interface SoftClusterMaterial
```

Regional material edits affect only elements wholly inside the selection.

## Import

```ts
import type { SoftClusterMaterial } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface SoftClusterMaterial
```

## Public Members

<a id="member-stiffnessscale"></a>
- `readonly stiffnessScale?: number` — Multiplier for the Young modulus of implicit cells. Zero removes their elastic response.
<a id="member-tearresistance"></a>
- `readonly tearResistance?: number` — Relative threshold for tensile loading of edges and cells.
<a id="member-edgesoftness"></a>
- `readonly edgeSoftness?: false | SoftSpring` — Override spring parameters. False restores the body defaults.

## See Also

[`addSoftCluster`](addSoftCluster.md) · [`addSoftClusterMesh`](addSoftClusterMesh.md) · [`getSoftClusterShapeMatching`](getSoftClusterShapeMatching.md) · [`isSoftClusterLive`](isSoftClusterLive.md) · [`removeSoftCluster`](removeSoftCluster.md) · [`removeSoftClusterMesh`](removeSoftClusterMesh.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/soft-cluster.ts#L136`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/continuum/soft-cluster.ts#L136)

<!-- END GENERATED -->
