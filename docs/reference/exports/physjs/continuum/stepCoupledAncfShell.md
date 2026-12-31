[PhysJS Reference](../../index.md) / [Continuum](index.md) / stepCoupledAncfShell

# stepCoupledAncfShell

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/ancf-shell-coupling.ts:201`](https://github.com/danielsimonjr/PhysJS/blob/main/functions/src/continuum/ancf-shell-coupling.ts#L201)

**Usage**

```ts
stepCoupledAncfShell(c, dt, options)
```

Solve one coupled step. All passes start from the same state and only the converged pair consumes applied loads, targets or solver history.

## Import

```ts
import { stepCoupledAncfShell } from '@danielsimonjr/physjs';
```

## TypeScript Signatures

```ts
function stepCoupledAncfShell(c: AncfShellCoupling, dt: number, options?: AncfShellCouplingOptions): AncfShellCouplingReport
```

## See Also

[`AncfShellBinding`](AncfShellBinding.md) · [`AncfShellCoupling`](AncfShellCoupling.md) · [`AncfShellCouplingOptions`](AncfShellCouplingOptions.md) · [`AncfShellCouplingReport`](AncfShellCouplingReport.md) · [`createAncfShellCoupling`](createAncfShellCoupling.md) · [`restoreAncfShellCoupling`](restoreAncfShellCoupling.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/ancf-shell-coupling.ts#L201`](https://github.com/danielsimonjr/PhysJS/blob/main/functions/src/continuum/ancf-shell-coupling.ts#L201)

<!-- END GENERATED -->
