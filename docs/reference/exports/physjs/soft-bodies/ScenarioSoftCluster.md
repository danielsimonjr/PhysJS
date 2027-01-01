[PhysJS Reference](../../index.md) / [Soft Bodies](index.md) / ScenarioSoftCluster

# ScenarioSoftCluster

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/soft-cluster-scenario.ts:68`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/soft-cluster-scenario.ts#L68)

**Usage**

```ts
interface ScenarioSoftCluster
```

Particle selection and meshes for a named soft body cluster.

## Import

```ts
import type { ScenarioSoftCluster } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface ScenarioSoftCluster
```

## Public Members

<a id="member-proxy"></a>
- `readonly proxy?: string` — Name of an enabled kinematic-velocity instance whose colliders and joints follow this selection.
<a id="member-id"></a>
- `readonly id: string` — *Unverified: no doc comment*
<a id="member-body"></a>
- `readonly body: string` — Name in softBodies.
<a id="member-particles"></a>
- `readonly particles: NumericInput` — *Unverified: no doc comment*
<a id="member-frame"></a>
- `readonly frame?: "fit" | "cell"` — Select a cell's corotated axes when the selection exactly matches one simplex.
<a id="member-pinned"></a>
- `readonly pinned?: boolean` — Optional group pin override, applied in declaration order.
<a id="member-material"></a>
- `readonly material?: SoftClusterMaterial` — *Unverified: no doc comment*
<a id="member-shapematching"></a>
- `readonly shapeMatching?: false | SoftSpring` — *Unverified: no doc comment*
<a id="member-target"></a>
- `readonly target?: { readonly position: NumericInput; readonly rotation?: NumericInput; }` — Initial one-step target of an entirely pinned selection.
<a id="member-meshes"></a>
- `readonly meshes?: readonly ScenarioSoftClusterMesh[]` — *Unverified: no doc comment*

## See Also

[`getScenarioSoftClusterMesh`](getScenarioSoftClusterMesh.md) · [`ScenarioClusterPiece`](ScenarioClusterPiece.md) · [`ScenarioSoftClusterJoint`](ScenarioSoftClusterJoint.md) · [`ScenarioSoftClusterMesh`](ScenarioSoftClusterMesh.md)

## Reference

- [Public API index](../../../API.md)
- [Soft Bodies category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/soft-cluster-scenario.ts#L68`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/soft-cluster-scenario.ts#L68)

<!-- END GENERATED -->
