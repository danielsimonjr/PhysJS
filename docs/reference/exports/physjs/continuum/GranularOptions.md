[PhysJS Reference](../../index.md) / [Continuum](index.md) / GranularOptions

# GranularOptions

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/granular.ts:56`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/continuum/granular.ts#L56)

**Usage**

```ts
interface GranularOptions
```

Initial conditions and controls for granular particles.

## Import

```ts
import type { GranularOptions } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface GranularOptions
```

## Public Members

<a id="member-positions"></a>
- `readonly positions: readonly (readonly number[])[]` — *Unverified: no doc comment*
<a id="member-velocities"></a>
- `readonly velocities?: readonly (readonly number[])[]` — *Unverified: no doc comment*
<a id="member-spins"></a>
- `readonly spins?: readonly (readonly number[])[]` — *Unverified: no doc comment*
<a id="member-radius"></a>
- `readonly radius?: number` — Uniform particle radius in m. Required unless `radii` is provided.
<a id="member-radii"></a>
- `readonly radii?: readonly number[]` — Per-particle radii in m for polydisperse DEM.
<a id="member-particlemass"></a>
- `readonly particleMass?: number` — Uniform particle mass in kg. Required unless `masses` or `density` is provided.
<a id="member-masses"></a>
- `readonly masses?: readonly number[]` — Per-particle masses in kg.
<a id="member-contactmodel"></a>
- `readonly contactModel?: GranularContactModel` — Normal contact law: `'hooke'` (default) or `'hertz'`.
<a id="member-cohesionmodel"></a>
- `readonly cohesionModel?: GranularCohesionModel` — Cohesion model: `'none'` (default), `'constant'` or `'dmt'`.
<a id="member-materials"></a>
- `readonly materials?: readonly GranularMaterial[]` — Optional per-species material palette indexed by `materialIds`.
<a id="member-materialids"></a>
- `readonly materialIds?: readonly number[]` — Optional material index per particle (length `positions.length`).
<a id="member-gravity"></a>
- `readonly gravity?: readonly number[]` — *Unverified: no doc comment*
<a id="member-bounds"></a>
- `readonly bounds?: { readonly min: readonly number[]; readonly max: readonly number[]; }` — Physical wall planes.
<a id="member-density"></a>
- `readonly density?: number` — Material density in kg/m^3, used to derive particle mass when `masses`/`particleMass` are omitted.
<a id="member-stiffness"></a>
- `readonly stiffness?: number` — Hooke normal contact stiffness in N/m.
<a id="member-damping"></a>
- `readonly damping?: number` — Hooke normal dashpot coefficient in N s/m.
<a id="member-young"></a>
- `readonly young?: number` — Hertz Young's modulus in Pa.
<a id="member-poisson"></a>
- `readonly poisson?: number` — Hertz Poisson's ratio in (-1, 0.5).
<a id="member-restitution"></a>
- `readonly restitution?: number` — Normal coefficient of restitution in [0, 1] for Hertz-Mindlin Tsuji damping.
<a id="member-friction"></a>
- `readonly friction?: number` — Sliding Coulomb friction coefficient.
<a id="member-rollingfriction"></a>
- `readonly rollingFriction?: number` — Rolling resistance coefficient (Chrono constant-torque model).
<a id="member-spinningfriction"></a>
- `readonly spinningFriction?: number` — Spinning (twisting) resistance coefficient.
<a id="member-cohesion"></a>
- `readonly cohesion?: number` — Constant adhesive pull-off force in N (`cohesionModel: 'constant'`).
<a id="member-surfaceenergy"></a>
- `readonly surfaceEnergy?: number` — Interfacial surface energy in J/m^2 (`cohesionModel: 'dmt'`, pull-off `2*pi*R*surfaceEnergy`).
<a id="member-cohesionrange"></a>
- `readonly cohesionRange?: number` — Optional non-negative attractive gap range in m.

## See Also

[`createGranular`](createGranular.md) · [`EffectiveGranularContact`](EffectiveGranularContact.md) · [`grainMaterial`](grainMaterial.md) · [`Granular`](Granular.md) · [`GranularCohesionModel`](GranularCohesionModel.md) · [`GranularContactModel`](GranularContactModel.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/granular.ts#L56`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/continuum/granular.ts#L56)

<!-- END GENERATED -->
