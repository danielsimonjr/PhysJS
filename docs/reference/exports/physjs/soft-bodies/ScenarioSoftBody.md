[PhysJS Reference](../../index.md) / [Soft Bodies](index.md) / ScenarioSoftBody

# ScenarioSoftBody

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/soft-scenario.ts:104`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/soft-scenario.ts#L104)

**Usage**

```ts
interface ScenarioSoftBody
```

Soft body definition in a scenario.

## Import

```ts
import type { ScenarioSoftBody } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface ScenarioSoftBody
```

## Public Members

<a id="member-id"></a>
- `readonly id: string` — *Unverified: no doc comment*
<a id="member-mesh"></a>
- `readonly mesh: ScenarioSoftMesh` — *Unverified: no doc comment*
<a id="member-pendingtears"></a>
- `readonly pendingTears?: SoftTearRequest` — *Unverified: no doc comment*
<a id="member-particleradius"></a>
- `readonly particleRadius?: number` — Override the generator's radius, or use zero for no particle contacts.
<a id="member-attachments"></a>
- `readonly attachments?: readonly { readonly particle: number; readonly body: string; }[]` — *Unverified: no doc comment*
<a id="member-mass"></a>
- `readonly mass?: number` — Specify one mass convention. Default 1 kg per particle.
<a id="member-lineardamping"></a>
- `readonly linearDamping?: number` — *Unverified: no doc comment*
<a id="member-gravityscale"></a>
- `readonly gravityScale?: number` — *Unverified: no doc comment*
<a id="member-enabled"></a>
- `readonly enabled?: boolean` — Pause all particles together, including pinned targets.
<a id="member-particlemass"></a>
- `readonly particleMass?: number` — *Unverified: no doc comment*
<a id="member-masses"></a>
- `readonly masses?: NumericInput` — *Unverified: no doc comment*
<a id="member-pinned"></a>
- `readonly pinned?: readonly number[]` — *Unverified: no doc comment*
<a id="member-material"></a>
- `readonly material?: SoftMaterial` — *Unverified: no doc comment*
<a id="member-elasticity"></a>
- `readonly elasticity?: false | SoftElasticity` — Replace structural and local volume springs with an implicit simplex solve.
<a id="member-shapematching"></a>
- `readonly shapeMatching?: false | SoftSpring` — Resist nonrigid motion relative to the best-fit rest shape.
<a id="member-additionalpgsiterations"></a>
- `readonly additionalPgsIterations?: number` — Extra velocity sweeps for this lattice and its current dynamic island.
<a id="member-cansleep"></a>
- `readonly canSleep?: boolean` — Opt in to whole-lattice rest detection.
<a id="member-selfcontacts"></a>
- `readonly selfContacts?: boolean` — *Unverified: no doc comment*
<a id="member-volumefactor"></a>
- `readonly volumeFactor?: number` — Additional global area or volume constraint on a closed oriented boundary.
<a id="member-volumepreservation"></a>
- `readonly volumePreservation?: boolean` — Set independently of the target multiplier. Defaults to whether the multiplier is positive.
<a id="member-maxvolumecorrectionspeed"></a>
- `readonly maxVolumeCorrectionSpeed?: number` — Limit speeds induced by the global position error alone (m/s).
<a id="member-elementorder"></a>
- `readonly elementOrder?: "edges-first" | "colored"` — Set to colored to schedule cells, folds and edges together. Default edges-first.
<a id="member-collider"></a>
- `readonly collider?: Pick<ColliderDescriptor, "friction" | "restitution" | "contactSkin" | "sensor" | "collisionGroups" | "solverGroups" | "contactForceThreshold" | "hitSpeedThreshold">` — *Unverified: no doc comment*

## See Also

[`ScenarioSoftMesh`](ScenarioSoftMesh.md) · [`getScenarioSoftClusterMesh`](getScenarioSoftClusterMesh.md) · [`ScenarioClusterPiece`](ScenarioClusterPiece.md) · [`scenarioCollisionSkins`](scenarioCollisionSkins.md) · [`ScenarioSkinPiece`](ScenarioSkinPiece.md) · [`ScenarioSoftCluster`](ScenarioSoftCluster.md)

## Reference

- [Public API index](../../../API.md)
- [Soft Bodies category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/soft-scenario.ts#L104`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/soft-scenario.ts#L104)

<!-- END GENERATED -->
