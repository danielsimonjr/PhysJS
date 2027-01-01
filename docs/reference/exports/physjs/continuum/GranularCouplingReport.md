[PhysJS Reference](../../index.md) / [Continuum](index.md) / GranularCouplingReport

# GranularCouplingReport

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/coupling.ts:138`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/continuum/coupling.ts#L138)

**Usage**

```ts
interface GranularCouplingReport
```

Summary of a synchronized granular-rigid coupled step.

## Import

```ts
import type { GranularCouplingReport } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface GranularCouplingReport
```

## Public Members

<a id="member-contacts"></a>
- `readonly contacts: number` — *Unverified: no doc comment*
<a id="member-loads"></a>
- `readonly loads: readonly GranularBoundaryLoad[]` — *Unverified: no doc comment*

## See Also

[`coupleFluid`](coupleFluid.md) · [`coupleGranular`](coupleGranular.md) · [`GranularBoundaryLoad`](GranularBoundaryLoad.md) · [`GranularCouplingOptions`](GranularCouplingOptions.md) · [`stepCoupledGranular`](stepCoupledGranular.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/coupling.ts#L138`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/continuum/coupling.ts#L138)

<!-- END GENERATED -->
