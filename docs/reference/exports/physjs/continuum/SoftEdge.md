[PhysJS Reference](../../index.md) / [Continuum](index.md) / SoftEdge

# SoftEdge

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/soft-body.ts:107`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/continuum/soft-body.ts#L107)

**Usage**

```ts
interface SoftEdge
```

Connection with a rest length between soft particles.

## Import

```ts
import type { SoftEdge } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface SoftEdge
```

## Public Members

<a id="member-a"></a>
- `readonly a: number` — *Unverified: no doc comment*
<a id="member-b"></a>
- `readonly b: number` — *Unverified: no doc comment*
<a id="member-bend"></a>
- `readonly bend: boolean` — *Unverified: no doc comment*
<a id="member-originallength"></a>
- `readonly originalLength: number` — *Unverified: no doc comment*
<a id="member-restlength"></a>
- `restLength: number` — *Unverified: no doc comment*
<a id="member-hertz"></a>
- `hertz: number | null` — Per-edge override. Null follows the material.
<a id="member-dampingratio"></a>
- `dampingRatio: number | null` — *Unverified: no doc comment*
<a id="member-tearresistance"></a>
- `tearResistance: number` — Positive multiplier of both breaking thresholds.
<a id="member-stress"></a>
- `stress: number` — Last normalized breaking load after smoothing, dimensionless.
<a id="member-impulse"></a>
- `impulse: number` — Last signed impulse in N s, positive for tension.
<a id="member-retainedimpulse"></a>
- `retainedImpulse: number` — Impulse after the plastic rest-length correction, in N s.
<a id="member-active"></a>
- `active: boolean` — *Unverified: no doc comment*

## See Also

[`addSoftBody`](addSoftBody.md) · [`attachSoftParticle`](attachSoftParticle.md) · [`detachSoftParticle`](detachSoftParticle.md) · [`isSoftBodyEnabled`](isSoftBodyEnabled.md) · [`isSoftParticleDamaged`](isSoftParticleDamaged.md) · [`isSoftParticleOnSurface`](isSoftParticleOnSurface.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/soft-body.ts#L107`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/continuum/soft-body.ts#L107)

<!-- END GENERATED -->
