[PhysJS Reference](../../index.md) / [Continuum](index.md) / AncfShellCouplingOptions

# AncfShellCouplingOptions

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/ancf-shell-coupling.ts:44`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/continuum/ancf-shell-coupling.ts#L44)

**Usage**

```ts
interface AncfShellCouplingOptions
```

> **Unverified:** no doc comment in source.

## Import

```ts
import type { AncfShellCouplingOptions } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface AncfShellCouplingOptions
```

## Public Members

<a id="member-advance"></a>
- `readonly advance?: (world: World, dt: number, hooks?: StepHooks) => void` — Use step (default) or createWasmStepper() for each private rigid trial.
<a id="member-maxiterations"></a>
- `readonly maxIterations?: number` — Force iteration controls. Defaults to 24 passes and relaxation 1.
<a id="member-relaxation"></a>
- `readonly relaxation?: number` — *Unverified: no doc comment*
<a id="member-relativetolerance"></a>
- `readonly relativeTolerance?: number` — Relative tolerance and absolute floors in N and N m.
<a id="member-forcetolerance"></a>
- `readonly forceTolerance?: number` — *Unverified: no doc comment*
<a id="member-torquetolerance"></a>
- `readonly torqueTolerance?: number` — *Unverified: no doc comment*
<a id="member-newton"></a>
- `readonly newton?: Omit<SparseSpatialSolverOptions, "steps">` — Inner shell solve options. Use linear only for sparse shells.

## See Also

[`AncfShellBinding`](AncfShellBinding.md) · [`AncfShellCoupling`](AncfShellCoupling.md) · [`AncfShellCouplingReport`](AncfShellCouplingReport.md) · [`createAncfShellCoupling`](createAncfShellCoupling.md) · [`restoreAncfShellCoupling`](restoreAncfShellCoupling.md) · [`snapshotAncfShellCoupling`](snapshotAncfShellCoupling.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/ancf-shell-coupling.ts#L44`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/continuum/ancf-shell-coupling.ts#L44)

<!-- END GENERATED -->
