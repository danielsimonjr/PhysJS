[PhysJS Reference](../../index.md) / [Continuum](index.md) / ElectrostaticElectrode

# ElectrostaticElectrode

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** type · **Entry:** `.` · **Source:** [`functions/src/continuum/electrostatic.ts:51`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/continuum/electrostatic.ts#L51)

**Usage**

```ts
type ElectrostaticElectrode
```

Ideal equipotential group. Specify voltage (V), or total conductor charge (C) for a floating group.

## Import

```ts
import type { ElectrostaticElectrode } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
type ElectrostaticElectrode = { readonly nodes: readonly number[] } & (
  | { readonly potential: number; readonly charge?: never }
  | { readonly charge: number; readonly potential?: never }
);
```

## See Also

[`appliedElectrostaticCharge`](appliedElectrostaticCharge.md) · [`createElectrostatic`](createElectrostatic.md) · [`createSparseElectrostatic`](createSparseElectrostatic.md) · [`electrodeCapacitance`](electrodeCapacitance.md) · [`Electrostatic`](Electrostatic.md) · [`ElectrostaticElement`](ElectrostaticElement.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/electrostatic.ts#L51`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/continuum/electrostatic.ts#L51)

<!-- END GENERATED -->
