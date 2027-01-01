[PhysJS Reference](../../index.md) / [Continuum](index.md) / SoftCell

# SoftCell

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/soft-body.ts:128`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/continuum/soft-body.ts#L128)

**Usage**

```ts
interface SoftCell
```

Volume element of a soft mesh.

## Import

```ts
import type { SoftCell } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface SoftCell
```

## Public Members

<a id="member-nodes"></a>
- `readonly nodes: readonly number[]` — *Unverified: no doc comment*
<a id="member-restvolume"></a>
- `readonly restVolume: number` — *Unverified: no doc comment*
<a id="member-stiffnessscale"></a>
- `stiffnessScale: number` — Multiplier of Young's modulus in the implicit solve.
<a id="member-tearresistance"></a>
- `tearResistance: number` — Multiplier of the cell's normalized tensile threshold.
<a id="member-stress"></a>
- `stress: number` — Filtered peak tensile strain divided by the threshold.
<a id="member-active"></a>
- `active: boolean` — *Unverified: no doc comment*

## See Also

[`addSoftBody`](addSoftBody.md) · [`attachSoftParticle`](attachSoftParticle.md) · [`detachSoftParticle`](detachSoftParticle.md) · [`isSoftBodyEnabled`](isSoftBodyEnabled.md) · [`isSoftParticleDamaged`](isSoftParticleDamaged.md) · [`isSoftParticleOnSurface`](isSoftParticleOnSurface.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/soft-body.ts#L128`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/continuum/soft-body.ts#L128)

<!-- END GENERATED -->
