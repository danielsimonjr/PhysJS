[PhysJS Reference](../../index.md) / [Continuum](index.md) / ElectrostaticOptions

# ElectrostaticOptions

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/electrostatic.ts:57`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/continuum/electrostatic.ts#L57)

**Usage**

```ts
interface ElectrostaticOptions
```

Static dielectric Poisson problem. Unspecified exterior faces are insulating.

## Import

```ts
import type { ElectrostaticOptions } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface ElectrostaticOptions
```

## Public Members

<a id="member-nodes"></a>
- `readonly nodes: readonly ElectrostaticNode[]` — *Unverified: no doc comment*
<a id="member-elements"></a>
- `readonly elements: readonly ElectrostaticElement[]` — *Unverified: no doc comment*
<a id="member-electrodes"></a>
- `readonly electrodes: readonly ElectrostaticElectrode[]` — *Unverified: no doc comment*
<a id="member-surfaces"></a>
- `readonly surfaces?: readonly ElectrostaticSurface[]` — *Unverified: no doc comment*
<a id="member-vacuumpermittivity"></a>
- `readonly vacuumPermittivity?: number` — Conversion factor in F/m for relative permittivity, default MathTS electricConstant.

## See Also

[`appliedElectrostaticCharge`](appliedElectrostaticCharge.md) · [`createElectrostatic`](createElectrostatic.md) · [`createSparseElectrostatic`](createSparseElectrostatic.md) · [`electrodeCapacitance`](electrodeCapacitance.md) · [`Electrostatic`](Electrostatic.md) · [`ElectrostaticElectrode`](ElectrostaticElectrode.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/electrostatic.ts#L57`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/continuum/electrostatic.ts#L57)

<!-- END GENERATED -->
