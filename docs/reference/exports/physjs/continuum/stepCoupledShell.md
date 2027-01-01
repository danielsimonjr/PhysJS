[PhysJS Reference](../../index.md) / [Continuum](index.md) / stepCoupledShell

# stepCoupledShell

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/shell-coupling.ts:117`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/continuum/shell-coupling.ts#L117)

**Usage**

```ts
stepCoupledShell(coupling, dt, options)
```

Solve world loads and shell motion together over one step. Only a converged pair of trials updates the two states and their clocks.

## Import

```ts
import { stepCoupledShell } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function stepCoupledShell(coupling: ShellCoupling, dt: number, options?: ShellCouplingOptions): ShellCouplingReport
```

## See Also

[`createShellCoupling`](createShellCoupling.md) · [`ShellBinding`](ShellBinding.md) · [`ShellBodyLoad`](ShellBodyLoad.md) · [`ShellCoupling`](ShellCoupling.md) · [`ShellCouplingOptions`](ShellCouplingOptions.md) · [`ShellCouplingReport`](ShellCouplingReport.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/shell-coupling.ts#L117`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/continuum/shell-coupling.ts#L117)

<!-- END GENERATED -->
