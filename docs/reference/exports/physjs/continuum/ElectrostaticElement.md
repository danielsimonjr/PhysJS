[PhysJS Reference](../../index.md) / [Continuum](index.md) / ElectrostaticElement

# ElectrostaticElement

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** type · **Entry:** `.` · **Source:** [`functions/src/continuum/electrostatic.ts:34`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/continuum/electrostatic.ts#L34)

**Usage**

```ts
type ElectrostaticElement
```

Linear dielectric. Supply either absolute permittivity in F/m or relative permittivity. A tensor is symmetric positive definite and expressed in fixed world axes.

## Import

```ts
import type { ElectrostaticElement } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
type ElectrostaticElement = {
  readonly nodes: readonly number[];
  /** Free volume charge density in C/m³. */
  readonly chargeDensity?: number;
} & (
  | { readonly permittivity: number | ScalarMatrix; readonly relativePermittivity?: never }
  | { readonly relativePermittivity: number | ScalarMatrix; readonly permittivity?: never }
);
```

## See Also

[`appliedElectrostaticCharge`](appliedElectrostaticCharge.md) · [`createElectrostatic`](createElectrostatic.md) · [`createSparseElectrostatic`](createSparseElectrostatic.md) · [`electrodeCapacitance`](electrodeCapacitance.md) · [`Electrostatic`](Electrostatic.md) · [`ElectrostaticElectrode`](ElectrostaticElectrode.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/electrostatic.ts#L34`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/continuum/electrostatic.ts#L34)

<!-- END GENERATED -->
