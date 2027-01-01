[PhysJS Reference](../../index.md) / [Continuum](index.md) / SoftMaterial

# SoftMaterial

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/soft-body.ts:39`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/continuum/soft-body.ts#L39)

**Usage**

```ts
interface SoftMaterial
```

Material controls for a soft body.

## Import

```ts
import type { SoftMaterial } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface SoftMaterial
```

## Public Members

<a id="member-edgehertz"></a>
- `readonly edgeHertz?: number` — Natural frequencies in Hz. Zero disables a family of constraints.
<a id="member-bendhertz"></a>
- `readonly bendHertz?: number` — *Unverified: no doc comment*
<a id="member-volumehertz"></a>
- `readonly volumeHertz?: number` — *Unverified: no doc comment*
<a id="member-dampingratio"></a>
- `readonly dampingRatio?: number` — *Unverified: no doc comment*
<a id="member-tensiononly"></a>
- `readonly tensionOnly?: boolean` — Slack edges may shorten without pushing their endpoints apart.
<a id="member-tearstrain"></a>
- `readonly tearStrain?: number` — Relative stretch and force in N. Positive thresholds enable tearing.
<a id="member-tearforce"></a>
- `readonly tearForce?: number` — *Unverified: no doc comment*
<a id="member-tearsmoothing"></a>
- `readonly tearSmoothing?: number` — Exponential filter time constant for normalized breaking load (seconds).
<a id="member-tearsampling"></a>
- `readonly tearSampling?: "rapier" | "end"` — End-of-step sampling (default) or Rapier's initial strain and adjacent peak force.
<a id="member-plasticyield"></a>
- `readonly plasticYield?: number` — Edge plastic flow, relative yield strain, rate per second and relative limit.
<a id="member-plasticcreep"></a>
- `readonly plasticCreep?: number` — *Unverified: no doc comment*
<a id="member-plasticmax"></a>
- `readonly plasticMax?: number` — *Unverified: no doc comment*
<a id="member-plasticflow"></a>
- `readonly plasticFlow?: "both" | "tension" | "compression"` — Restrict permanent changes to tensile or compressive strain.
<a id="member-plasticmodel"></a>
- `readonly plasticModel?: "exponential" | "rapier"` — Exponential relaxation of final strain or Rapier's rate-limited initial return.

## See Also

[`addSoftBody`](addSoftBody.md) · [`attachSoftParticle`](attachSoftParticle.md) · [`detachSoftParticle`](detachSoftParticle.md) · [`isSoftBodyEnabled`](isSoftBodyEnabled.md) · [`isSoftParticleDamaged`](isSoftParticleDamaged.md) · [`isSoftParticleOnSurface`](isSoftParticleOnSurface.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/soft-body.ts#L39`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/continuum/soft-body.ts#L39)

<!-- END GENERATED -->
