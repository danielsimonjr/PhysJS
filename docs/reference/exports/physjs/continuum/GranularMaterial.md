[PhysJS Reference](../../index.md) / [Continuum](index.md) / GranularMaterial

# GranularMaterial

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/granular.ts:12`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/continuum/granular.ts#L12)

**Usage**

```ts
interface GranularMaterial
```

Material parameters for a granular species or default granular phase.

## Import

```ts
import type { GranularMaterial } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface GranularMaterial
```

## Public Members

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
- Source [`functions/src/continuum/granular.ts#L12`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/continuum/granular.ts#L12)

<!-- END GENERATED -->
