[PhysJS Reference](../../index.md) / [Continuum](index.md) / SoftBody

# SoftBody

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/soft-body.ts:141`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/continuum/soft-body.ts#L141)

**Usage**

```ts
interface SoftBody
```

Geometry and material state reside here. Motion resides in the world's particle bodies.

## Import

```ts
import type { SoftBody } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface SoftBody
```

## Public Members

<a id="member-additionalpgsiterations"></a>
- `additionalPgsIterations?: number` — Current extra velocity sweeps. Use setSoftBodyAdditionalPgsIterations to change this.
<a id="member-pendingpgsiterations"></a>
- `pendingPgsIterations?: number` — Applied after the next active step.
<a id="member-cansleep"></a>
- `readonly canSleep?: boolean` — *Unverified: no doc comment*
<a id="member-world"></a>
- `readonly world: World` — *Unverified: no doc comment*
<a id="member-particles"></a>
- `readonly particles: readonly BodyHandle[]` — *Unverified: no doc comment*
<a id="member-colliders"></a>
- `readonly colliders: readonly ColliderHandle[]` — *Unverified: no doc comment*
<a id="member-surfacematerial"></a>
- `readonly surfaceMaterial?: Pick<ColliderDescriptor, "collisionGroups" | "contactForceThreshold" | "contactSkin" | "friction" | "hitSpeedThreshold" | "restitution" | "sensor" | "solverGroups"> | undefined` — Boundary defaults for a lattice without particle colliders.
<a id="member-masses"></a>
- `readonly masses: readonly number[]` — *Unverified: no doc comment*
<a id="member-rest"></a>
- `readonly rest: readonly number[][]` — *Unverified: no doc comment*
<a id="member-edges"></a>
- `readonly edges: readonly SoftEdge[]` — *Unverified: no doc comment*
<a id="member-cells"></a>
- `readonly cells: readonly SoftCell[]` — *Unverified: no doc comment*
<a id="member-dihedrals"></a>
- `readonly dihedrals: readonly { readonly nodes: readonly number[]; readonly restAngle: number; active: boolean; }[]` — Unsigned rest angles (radians) around an edge shared by two triangles.
<a id="member-attachments"></a>
- `readonly attachments: Map<number, JointHandle>` — *Unverified: no doc comment*
<a id="member-shapematching"></a>
- `shapeMatching: false | SoftSpring` — *Unverified: no doc comment*
<a id="member-material"></a>
- `material: Required<SoftMaterial>` — *Unverified: no doc comment*
<a id="member-elasticity"></a>
- `elasticity: false | Required<SoftElasticity>` — *Unverified: no doc comment*
<a id="member-selfcontacts"></a>
- `selfContacts: boolean` — *Unverified: no doc comment*
<a id="member-surface"></a>
- `surface: readonly number[][]` — *Unverified: no doc comment*
<a id="member-edgesurface"></a>
- `readonly edgeSurface?: boolean` — A strand keeps using its active structural edges. A torn sheet never becomes a strand.
<a id="member-restvolume"></a>
- `restVolume: number` — Absolute rest measure of the intact closed boundary.
<a id="member-volumepreservation"></a>
- `volumePreservation?: boolean` — A separate enable flag retains the target while the constraint is inactive.
<a id="member-maxvolumecorrectionspeed"></a>
- `readonly maxVolumeCorrectionSpeed?: number` — *Unverified: no doc comment*
<a id="member-elementorder"></a>
- `readonly elementOrder?: "colored" | "edges-first"` — *Unverified: no doc comment*
<a id="member-volumefactor"></a>
- `volumeFactor: number` — Without the separate flag, zero disables the additional global constraint.
<a id="member-topologyversion"></a>
- `topologyVersion: number` — *Unverified: no doc comment*

## See Also

[`addSoftBody`](addSoftBody.md) · [`attachSoftParticle`](attachSoftParticle.md) · [`detachSoftParticle`](detachSoftParticle.md) · [`isSoftBodyEnabled`](isSoftBodyEnabled.md) · [`isSoftParticleDamaged`](isSoftParticleDamaged.md) · [`isSoftParticleOnSurface`](isSoftParticleOnSurface.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/soft-body.ts#L141`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/continuum/soft-body.ts#L141)

<!-- END GENERATED -->
