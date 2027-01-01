[PhysJS Reference](../../index.md) / [Continuum](index.md) / SoftCluster

# SoftCluster

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/soft-cluster.ts:24`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/continuum/soft-cluster.ts#L24)

**Usage**

```ts
interface SoftCluster
```

Selection of particles from one soft body.

## Import

```ts
import type { SoftCluster } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface SoftCluster
```

## Public Members

<a id="member-body"></a>
- `readonly body: SoftBody` — *Unverified: no doc comment*
<a id="member-frame"></a>
- `readonly frame?: "cell" | "fit"` — Use the corotated cell frame for exact simplex selections. Defaults to a mass-weighted fit.
<a id="member-particles"></a>
- `readonly particles: readonly number[]` — Unique particle indices on the parent lattice, in selection order.
<a id="member-origin"></a>
- `readonly origin: readonly number[]` — Rest center of mass, including pins. Origin of mesh coordinates.
<a id="member-mass"></a>
- `readonly mass: number` — *Unverified: no doc comment*

## See Also

[`addSoftCluster`](addSoftCluster.md) · [`addSoftClusterMesh`](addSoftClusterMesh.md) · [`getSoftClusterShapeMatching`](getSoftClusterShapeMatching.md) · [`isSoftClusterLive`](isSoftClusterLive.md) · [`removeSoftCluster`](removeSoftCluster.md) · [`removeSoftClusterMesh`](removeSoftClusterMesh.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/soft-cluster.ts#L24`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/continuum/soft-cluster.ts#L24)

<!-- END GENERATED -->
