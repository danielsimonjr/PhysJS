[PhysJS Reference](../../index.md) / [Continuum](index.md) / GranularCouplingOptions

# GranularCouplingOptions

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/coupling.ts:104`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/continuum/coupling.ts#L104)

**Usage**

```ts
interface GranularCouplingOptions
```

Options for two-way rigid-body granular DEM coupling.

## Import

```ts
import type { GranularCouplingOptions } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface GranularCouplingOptions
```

## Public Members

<a id="member-groups"></a>
- `readonly groups?: InteractionGroups` — *Unverified: no doc comment*
<a id="member-mode"></a>
- `readonly mode?: "impulse" | "penalty"` — `'impulse'` (default): discrete no-penetration normal/friction/rolling impulse exchange. `'penalty'` (requires `dt`): soft-sphere DEM force law (`hooke`/`hertz` + cohesion + friction + rolling) applied over `dt` as equal-and-opposite linear and angular impulses.
<a id="member-dt"></a>
- `readonly dt?: number` — Coupling step duration in s (required when `mode === 'penalty'`).
<a id="member-projectposition"></a>
- `readonly projectPosition?: boolean` — Project overlapping grains outside colliders. Default `true` in `'impulse'`, `false` in `'penalty'`.
<a id="member-restitution"></a>
- `readonly restitution?: number` — Override collider/grain restitution in [0, 1].
<a id="member-friction"></a>
- `readonly friction?: number` — Override sliding Coulomb friction coefficient (>= 0).
<a id="member-rollingfriction"></a>
- `readonly rollingFriction?: number` — Override rolling resistance coefficient (>= 0).
<a id="member-spinningfriction"></a>
- `readonly spinningFriction?: number` — Override spinning resistance coefficient (>= 0).
<a id="member-cohesion"></a>
- `readonly cohesion?: number` — Override constant cohesion force in N (>= 0).
<a id="member-surfaceenergy"></a>
- `readonly surfaceEnergy?: number` — Override DMT surface energy in J/m^2 (>= 0).

## See Also

[`coupleFluid`](coupleFluid.md) · [`coupleGranular`](coupleGranular.md) · [`GranularBoundaryLoad`](GranularBoundaryLoad.md) · [`GranularCouplingReport`](GranularCouplingReport.md) · [`stepCoupledGranular`](stepCoupledGranular.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/coupling.ts#L104`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/continuum/coupling.ts#L104)

<!-- END GENERATED -->
