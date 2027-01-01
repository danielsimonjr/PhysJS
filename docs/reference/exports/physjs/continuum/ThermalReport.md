[PhysJS Reference](../../index.md) / [Continuum](index.md) / ThermalReport

# ThermalReport

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/thermal.ts:423`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/continuum/thermal.ts#L423)

**Usage**

```ts
interface ThermalReport
```

Global heat balance. Positive power adds heat to the domain.

## Import

```ts
import type { ThermalReport } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface ThermalReport
```

## Public Members

<a id="member-residual"></a>
- `readonly residual: number` — Free nodal residual 2-norm in W.
<a id="member-appliedpower"></a>
- `readonly appliedPower: number` — Sum of nodal, volumetric and prescribed surface inputs in W.
<a id="member-convectionpower"></a>
- `readonly convectionPower: number` — *Unverified: no doc comment*
<a id="member-reactionpower"></a>
- `readonly reactionPower: number` — *Unverified: no doc comment*
<a id="member-storagepower"></a>
- `readonly storagePower: number` — *Unverified: no doc comment*
<a id="member-balance"></a>
- `readonly balance: number` — Storage rate minus applied, convective and reaction powers in W.
<a id="member-energy"></a>
- `readonly energy: number` — End sensible heat in J relative to zero on the chosen temperature scale.
<a id="member-linear"></a>
- `readonly linear?: SparseSolveReport` — *Unverified: no doc comment*

## See Also

[`createSparseThermal`](createSparseThermal.md) · [`createThermal`](createThermal.md) · [`solveSparseThermal`](solveSparseThermal.md) · [`solveThermal`](solveThermal.md) · [`SparseThermal`](SparseThermal.md) · [`stepSparseThermal`](stepSparseThermal.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/thermal.ts#L423`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/continuum/thermal.ts#L423)

<!-- END GENERATED -->
