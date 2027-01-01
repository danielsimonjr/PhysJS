[PhysJS Reference](../../index.md) / [Continuum](index.md) / ElectrostaticReport

# ElectrostaticReport

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/electrostatic.ts:317`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/continuum/electrostatic.ts#L317)

**Usage**

```ts
interface ElectrostaticReport
```

Physical charge balance and conductor readings for a static field solution.

## Import

```ts
import type { ElectrostaticReport } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface ElectrostaticReport
```

## Public Members

<a id="member-energy"></a>
- `readonly energy: number` — Total dielectric field energy in J.
<a id="member-appliedcharge"></a>
- `readonly appliedCharge: number` — Prescribed charge in C, excluding conductor charges.
<a id="member-electrodes"></a>
- `readonly electrodes: readonly { readonly potential: number; readonly charge: number; }[]` — Electrode potentials in V and net conductor charges in C, in declaration order.
<a id="member-balance"></a>
- `readonly balance: number` — Applied plus conductor charge in C.
<a id="member-residual"></a>
- `readonly residual: number` — Free equations including floating group charge residuals, 2-norm in C.
<a id="member-linear"></a>
- `readonly linear?: SparseSolveReport` — Iteration report with residual, right hand side norm and tolerance in C.

## See Also

[`appliedElectrostaticCharge`](appliedElectrostaticCharge.md) · [`createElectrostatic`](createElectrostatic.md) · [`createSparseElectrostatic`](createSparseElectrostatic.md) · [`electrodeCapacitance`](electrodeCapacitance.md) · [`Electrostatic`](Electrostatic.md) · [`ElectrostaticElectrode`](ElectrostaticElectrode.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/electrostatic.ts#L317`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/continuum/electrostatic.ts#L317)

<!-- END GENERATED -->
