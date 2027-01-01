[PhysJS Reference](../../index.md) / [Continuum](index.md) / Granular

# Granular

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/granular.ts:82`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/continuum/granular.ts#L82)

**Usage**

```ts
interface Granular
```

State of a granular particle system.

## Import

```ts
import type { Granular } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface Granular
```

## Public Members

<a id="member-type"></a>
- `readonly type: "granular"` — *Unverified: no doc comment*
<a id="member-position"></a>
- `readonly position: Float64Array<ArrayBufferLike>` — *Unverified: no doc comment*
<a id="member-velocity"></a>
- `readonly velocity: Float64Array<ArrayBufferLike>` — *Unverified: no doc comment*
<a id="member-spin"></a>
- `readonly spin: Float64Array<ArrayBufferLike>` — *Unverified: no doc comment*
<a id="member-radius"></a>
- `readonly radius: number` — Uniform radius (or maximum radius for polydisperse systems).
<a id="member-particlemass"></a>
- `readonly particleMass: number` — Uniform mass (or mass of particle 0 for polydisperse systems).
<a id="member-inertia"></a>
- `readonly inertia: number` — Uniform moment of inertia (or inertia of particle 0 for polydisperse systems).
<a id="member-radii"></a>
- `readonly radii: Float64Array<ArrayBufferLike>` — *Unverified: no doc comment*
<a id="member-masses"></a>
- `readonly masses: Float64Array<ArrayBufferLike>` — *Unverified: no doc comment*
<a id="member-inertias"></a>
- `readonly inertias: Float64Array<ArrayBufferLike>` — *Unverified: no doc comment*
<a id="member-maxradius"></a>
- `readonly maxRadius: number` — *Unverified: no doc comment*
<a id="member-contactmodel"></a>
- `readonly contactModel: GranularContactModel` — *Unverified: no doc comment*
<a id="member-cohesionmodel"></a>
- `readonly cohesionModel: GranularCohesionModel` — *Unverified: no doc comment*
<a id="member-stiffness"></a>
- `readonly stiffness: number` — *Unverified: no doc comment*
<a id="member-damping"></a>
- `readonly damping: number` — *Unverified: no doc comment*
<a id="member-young"></a>
- `readonly young: number` — *Unverified: no doc comment*
<a id="member-poisson"></a>
- `readonly poisson: number` — *Unverified: no doc comment*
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
<a id="member-materials"></a>
- `readonly materials?: readonly ResolvedGranularMaterial[]` — *Unverified: no doc comment*
<a id="member-materialids"></a>
- `readonly materialIds?: Uint32Array<ArrayBufferLike>` — *Unverified: no doc comment*
<a id="member-gravity"></a>
- `readonly gravity: readonly number[]` — *Unverified: no doc comment*
<a id="member-bounds"></a>
- `readonly bounds?: { readonly min: readonly number[]; readonly max: readonly number[]; }` — *Unverified: no doc comment*
<a id="member-time"></a>
- `time: number` — *Unverified: no doc comment*

## See Also

[`createGranular`](createGranular.md) · [`EffectiveGranularContact`](EffectiveGranularContact.md) · [`grainMaterial`](grainMaterial.md) · [`GranularCohesionModel`](GranularCohesionModel.md) · [`GranularContactModel`](GranularContactModel.md) · [`GranularMaterial`](GranularMaterial.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/granular.ts#L82`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/continuum/granular.ts#L82)

<!-- END GENERATED -->
