[PhysJS Reference](../../index.md) / [Continuum](index.md) / SoftBodyOptions

# SoftBodyOptions

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/soft-body.ts:65`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/continuum/soft-body.ts#L65)

**Usage**

```ts
interface SoftBodyOptions
```

Particle and constraint inputs for a soft body.

## Import

```ts
import type { SoftBodyOptions } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface SoftBodyOptions
```

## Public Members

<a id="member-mass"></a>
- `readonly mass?: number` — Specify one mass convention. Default 1 kg per particle.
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
<a id="member-enabled"></a>
- `readonly enabled?: boolean` — Pause all particles together, including pinned targets.
<a id="member-additionalpgsiterations"></a>
- `readonly additionalPgsIterations?: number` — Extra velocity sweeps for this lattice and its current dynamic island.
<a id="member-cansleep"></a>
- `readonly canSleep?: boolean` — Opt in to whole-lattice rest detection.
<a id="member-selfcontacts"></a>
- `readonly selfContacts?: boolean` — *Unverified: no doc comment*
<a id="member-lineardamping"></a>
- `readonly linearDamping?: number` — *Unverified: no doc comment*
<a id="member-gravityscale"></a>
- `readonly gravityScale?: number` — *Unverified: no doc comment*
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
<a id="member-positions"></a>
- `readonly positions: readonly NumericInput[]` — Particle positions in world coordinates.
<a id="member-edges"></a>
- `readonly edges?: readonly NumericInput[]` — Endpoints of structural springs. Cell edges are included automatically.
<a id="member-edgeoverrides"></a>
- `readonly edgeOverrides?: readonly SoftEdgeOverride[]` — Individual spring coefficients and strength multipliers.
<a id="member-bendedges"></a>
- `readonly bendEdges?: readonly NumericInput[]` — Additional springs between second neighbours.
<a id="member-dihedrals"></a>
- `readonly dihedrals?: readonly NumericInput[]` — Shared edge, then the opposite particle of each incident triangle.
<a id="member-cells"></a>
- `readonly cells?: readonly NumericInput[]` — Triangles in 2D or tetrahedra in 3D.
<a id="member-surface"></a>
- `readonly surface?: readonly NumericInput[]` — Oriented segments in 2D or triangles in 3D, for bodies without cells.
<a id="member-particleradius"></a>
- `readonly particleRadius?: number` — Collision radius in metres. Zero disables particle colliders.

## See Also

[`addSoftBody`](addSoftBody.md) · [`attachSoftParticle`](attachSoftParticle.md) · [`detachSoftParticle`](detachSoftParticle.md) · [`isSoftBodyEnabled`](isSoftBodyEnabled.md) · [`isSoftParticleDamaged`](isSoftParticleDamaged.md) · [`isSoftParticleOnSurface`](isSoftParticleOnSurface.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/soft-body.ts#L65`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/continuum/soft-body.ts#L65)

<!-- END GENERATED -->
