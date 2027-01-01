[PhysJS Reference](../../index.md) / [Continuum](index.md) / Electrostatic

# Electrostatic

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/electrostatic.ts:74`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/continuum/electrostatic.ts#L74)

**Usage**

```ts
interface Electrostatic
```

Constrained finite-element system. Only the source and drive arrays should be edited between solves.

## Import

```ts
import type { Electrostatic } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface Electrostatic
```

## Public Members

<a id="member-type"></a>
- `readonly type: "electrostatic"` — *Unverified: no doc comment*
<a id="member-rest"></a>
- `readonly rest: Float64Array<ArrayBufferLike>` — *Unverified: no doc comment*
<a id="member-vacuumpermittivity"></a>
- `readonly vacuumPermittivity: number` — *Unverified: no doc comment*
<a id="member-elements"></a>
- `readonly elements: readonly ElementData[]` — *Unverified: no doc comment*
<a id="member-surfaces"></a>
- `readonly surfaces: readonly { readonly nodes: readonly number[]; readonly area: number; }[]` — *Unverified: no doc comment*
<a id="member-electrodes"></a>
- `readonly electrodes: readonly { readonly nodes: readonly number[]; readonly mode: "driven" | "floating"; }[]` — *Unverified: no doc comment*
<a id="member-group"></a>
- `readonly group: Int32Array<ArrayBufferLike>` — Group index per vertex. Electrode groups precede independent vertices.
<a id="member-reference"></a>
- `readonly reference: Int32Array<ArrayBufferLike>` — Index of a driven reference electrode in each group's connected component.
<a id="member-free"></a>
- `readonly free: readonly number[]` — *Unverified: no doc comment*
<a id="member-operator"></a>
- `readonly operator: ScalarMatrix` — Group capacitance operator divided by vacuumPermittivity, in m.
<a id="member-drivenpotential"></a>
- `readonly drivenPotential: Float64Array<ArrayBufferLike>` — Voltages on driven groups. Leave floating entries zero.
<a id="member-floatingcharge"></a>
- `readonly floatingCharge: Float64Array<ArrayBufferLike>` — Total charges on floating groups in C. Leave driven entries zero.
<a id="member-nodecharge"></a>
- `readonly nodeCharge: Float64Array<ArrayBufferLike>` — External concentrated charges in C.
<a id="member-volumechargedensity"></a>
- `readonly volumeChargeDensity: Float64Array<ArrayBufferLike>` — Element and exterior face sources in C/m³ and C/m² respectively.
<a id="member-surfacechargedensity"></a>
- `readonly surfaceChargeDensity: Float64Array<ArrayBufferLike>` — *Unverified: no doc comment*
<a id="member-potential"></a>
- `readonly potential: Float64Array<ArrayBufferLike>` — Last accepted nodal potentials in V.
<a id="member-relativepotential"></a>
- `readonly relativePotential: Float64Array<ArrayBufferLike>` — Potentials relative to each component's voltage reference. Retains small differences even when the absolute values round to a common voltage.
<a id="member-reaction"></a>
- `readonly reaction: Float64Array<ArrayBufferLike>` — Individual conductor charges in C at electrode vertices, zero elsewhere.

## See Also

[`appliedElectrostaticCharge`](appliedElectrostaticCharge.md) · [`createElectrostatic`](createElectrostatic.md) · [`createSparseElectrostatic`](createSparseElectrostatic.md) · [`electrodeCapacitance`](electrodeCapacitance.md) · [`ElectrostaticElectrode`](ElectrostaticElectrode.md) · [`ElectrostaticElement`](ElectrostaticElement.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/electrostatic.ts#L74`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/continuum/electrostatic.ts#L74)

<!-- END GENERATED -->
