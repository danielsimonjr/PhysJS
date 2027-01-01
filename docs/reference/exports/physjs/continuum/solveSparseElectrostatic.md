[PhysJS Reference](../../index.md) / [Continuum](index.md) / solveSparseElectrostatic

# solveSparseElectrostatic

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/electrostatic.ts:455`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/continuum/electrostatic.ts#L455)

**Usage**

```ts
solveSparseElectrostatic(s, options?)
```

Solve the sparse Poisson equations with charge tolerances in C.

## Import

```ts
import { solveSparseElectrostatic } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function solveSparseElectrostatic(s: SparseElectrostatic, options?: SparseSolverOptions): ElectrostaticReport
```

## See Also

[`appliedElectrostaticCharge`](appliedElectrostaticCharge.md) · [`createElectrostatic`](createElectrostatic.md) · [`createSparseElectrostatic`](createSparseElectrostatic.md) · [`electrodeCapacitance`](electrodeCapacitance.md) · [`Electrostatic`](Electrostatic.md) · [`ElectrostaticElectrode`](ElectrostaticElectrode.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/electrostatic.ts#L455`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/continuum/electrostatic.ts#L455)

<!-- END GENERATED -->
