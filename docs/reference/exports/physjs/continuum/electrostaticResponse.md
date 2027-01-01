[PhysJS Reference](../../index.md) / [Continuum](index.md) / electrostaticResponse

# electrostaticResponse

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/electrostatic.ts:281`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/continuum/electrostatic.ts#L281)

**Usage**

```ts
electrostaticResponse(s, index)
```

Constant electric field E (V/m), displacement D (C/m²) and stored energy (J).

## Import

```ts
import { electrostaticResponse } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function electrostaticResponse(s: System, index: number): { field: number[]; displacement: number[]; energyDensity: number; energy: number; }
```

## See Also

[`appliedElectrostaticCharge`](appliedElectrostaticCharge.md) · [`createElectrostatic`](createElectrostatic.md) · [`createSparseElectrostatic`](createSparseElectrostatic.md) · [`electrodeCapacitance`](electrodeCapacitance.md) · [`Electrostatic`](Electrostatic.md) · [`ElectrostaticElectrode`](ElectrostaticElectrode.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/electrostatic.ts#L281`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/continuum/electrostatic.ts#L281)

<!-- END GENERATED -->
