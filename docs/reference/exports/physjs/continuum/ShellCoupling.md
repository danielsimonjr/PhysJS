[PhysJS Reference](../../index.md) / [Continuum](index.md) / ShellCoupling

# ShellCoupling

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/shell-coupling.ts:28`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/continuum/shell-coupling.ts#L28)

**Usage**

```ts
interface ShellCoupling
```

Fixed offsets are measured in the authored body frame when bound.

## Import

```ts
import type { ShellCoupling } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface ShellCoupling
```

## Public Members

<a id="member-world"></a>
- `readonly world: World` — *Unverified: no doc comment*
<a id="member-shell"></a>
- `readonly shell: Model` — *Unverified: no doc comment*
<a id="member-bindings"></a>
- `readonly bindings: readonly (ShellBinding & { readonly offset: readonly number[]; readonly rotation: readonly number[]; })[]` — *Unverified: no doc comment*

## See Also

[`createShellCoupling`](createShellCoupling.md) · [`ShellBinding`](ShellBinding.md) · [`ShellBodyLoad`](ShellBodyLoad.md) · [`ShellCouplingOptions`](ShellCouplingOptions.md) · [`ShellCouplingReport`](ShellCouplingReport.md) · [`stepCoupledShell`](stepCoupledShell.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/shell-coupling.ts#L28`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/continuum/shell-coupling.ts#L28)

<!-- END GENERATED -->
