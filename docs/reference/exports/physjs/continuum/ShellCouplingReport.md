[PhysJS Reference](../../index.md) / [Continuum](index.md) / ShellCouplingReport

# ShellCouplingReport

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/shell-coupling.ts:56`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/continuum/shell-coupling.ts#L56)

**Usage**

```ts
interface ShellCouplingReport
```

> **Unverified:** no doc comment in source.

## Import

```ts
import type { ShellCouplingReport } from '@danielsimonjr/physjs';
```

## TypeScript Signatures

```ts
interface ShellCouplingReport
```

## Public Members

<a id="member-iterations"></a>
- `iterations: number` — *Unverified: no doc comment*
<a id="member-forceresidual"></a>
- `forceResidual: number` — Largest force and torque mismatch on dynamic bodies, N and N m.
<a id="member-torqueresidual"></a>
- `torqueResidual: number` — *Unverified: no doc comment*
<a id="member-loads"></a>
- `loads: ShellBodyLoad[]` — One contact resultant per body, including fixed and kinematic bodies.

## See Also

[`createShellCoupling`](createShellCoupling.md) · [`ShellBinding`](ShellBinding.md) · [`ShellBodyLoad`](ShellBodyLoad.md) · [`ShellCoupling`](ShellCoupling.md) · [`ShellCouplingOptions`](ShellCouplingOptions.md) · [`stepCoupledShell`](stepCoupledShell.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/shell-coupling.ts#L56`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/continuum/shell-coupling.ts#L56)

<!-- END GENERATED -->
