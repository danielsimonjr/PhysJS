[PhysJS Reference](../../index.md) / [Continuum](index.md) / ShellCouplingOptions

# ShellCouplingOptions

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/shell-coupling.ts:37`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/continuum/shell-coupling.ts#L37)

**Usage**

```ts
interface ShellCouplingOptions
```

> **Unverified:** no doc comment in source.

## Import

```ts
import type { ShellCouplingOptions } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface ShellCouplingOptions
```

## Public Members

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

[`createShellCoupling`](createShellCoupling.md) · [`ShellBinding`](ShellBinding.md) · [`ShellBodyLoad`](ShellBodyLoad.md) · [`ShellCoupling`](ShellCoupling.md) · [`ShellCouplingReport`](ShellCouplingReport.md) · [`stepCoupledShell`](stepCoupledShell.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/shell-coupling.ts#L37`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/continuum/shell-coupling.ts#L37)

<!-- END GENERATED -->
