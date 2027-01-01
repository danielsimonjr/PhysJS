[PhysJS Reference](../../index.md) / [Continuum](index.md) / electrodeCapacitance

# electrodeCapacitance

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/electrostatic.ts:464`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/continuum/electrostatic.ts#L464)

**Usage**

```ts
electrodeCapacitance(s, options)
```

Maxwell capacitance matrix in F for the driven electrodes, with all floating electrode charges and external sources held fixed. Leaves the field unmodified.

## Import

```ts
import { electrodeCapacitance } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function electrodeCapacitance(s: System, options?: SparseSolverOptions): { electrodes: number[]; matrix: number[][]; }
```

## See Also

[`appliedElectrostaticCharge`](appliedElectrostaticCharge.md) · [`createElectrostatic`](createElectrostatic.md) · [`createSparseElectrostatic`](createSparseElectrostatic.md) · [`Electrostatic`](Electrostatic.md) · [`ElectrostaticElectrode`](ElectrostaticElectrode.md) · [`ElectrostaticElement`](ElectrostaticElement.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/electrostatic.ts#L464`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/continuum/electrostatic.ts#L464)

<!-- END GENERATED -->
