[PhysJS Reference](../../index.md) / [Continuum](index.md) / EffectiveGranularContact

# EffectiveGranularContact

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/granular.ts:412`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/continuum/granular.ts#L412)

**Usage**

```ts
interface EffectiveGranularContact
```

Effective pair material parameters between two grains, or a grain and a rigid wall (`b === undefined`).

## Import

```ts
import type { EffectiveGranularContact } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface EffectiveGranularContact
```

## Public Members

<a id="member-stiffness"></a>
- `readonly stiffness: number` — *Unverified: no doc comment*
<a id="member-damping"></a>
- `readonly damping: number` — *Unverified: no doc comment*
<a id="member-youngstar"></a>
- `readonly youngStar: number` — *Unverified: no doc comment*
<a id="member-restitution"></a>
- `readonly restitution: number` — *Unverified: no doc comment*
<a id="member-friction"></a>
- `readonly friction: number` — *Unverified: no doc comment*
<a id="member-rollingfriction"></a>
- `readonly rollingFriction: number` — *Unverified: no doc comment*
<a id="member-spinningfriction"></a>
- `readonly spinningFriction: number` — *Unverified: no doc comment*
<a id="member-cohesion"></a>
- `readonly cohesion: number` — *Unverified: no doc comment*
<a id="member-surfaceenergy"></a>
- `readonly surfaceEnergy: number` — *Unverified: no doc comment*
<a id="member-cohesionrange"></a>
- `readonly cohesionRange: number` — *Unverified: no doc comment*

## See Also

[`createGranular`](createGranular.md) · [`grainMaterial`](grainMaterial.md) · [`Granular`](Granular.md) · [`GranularCohesionModel`](GranularCohesionModel.md) · [`GranularContactModel`](GranularContactModel.md) · [`GranularMaterial`](GranularMaterial.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/granular.ts#L412`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/continuum/granular.ts#L412)

<!-- END GENERATED -->
