[PhysJS Reference](../../index.md) / [Continuum](index.md) / AncfShellCouplingReport

# AncfShellCouplingReport

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/ancf-shell-coupling.ts:48`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/continuum/ancf-shell-coupling.ts#L48)

**Usage**

```ts
interface AncfShellCouplingReport
```

> **Unverified:** no doc comment in source.

## Import

```ts
import type { AncfShellCouplingReport } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface AncfShellCouplingReport
```

## Public Members

<a id="member-points"></a>
- `points: AncfShellContactPoint[]` — Contacts on the accepted shell, including any unbound spheres.
<a id="member-pressureenergy"></a>
- `pressureEnergy: number` — *Unverified: no doc comment*
<a id="member-frictionpower"></a>
- `frictionPower: number` — *Unverified: no doc comment*
<a id="member-dampingpower"></a>
- `dampingPower: number` — *Unverified: no doc comment*
<a id="member-iterations"></a>
- `iterations: number` — *Unverified: no doc comment*
<a id="member-forceresidual"></a>
- `forceResidual: number` — Largest force and torque mismatch on dynamic bodies, N and N m.
<a id="member-torqueresidual"></a>
- `torqueResidual: number` — *Unverified: no doc comment*
<a id="member-loads"></a>
- `loads: ShellBodyLoad[]` — One contact resultant per body, including fixed and kinematic bodies.

## See Also

[`AncfShellBinding`](AncfShellBinding.md) · [`AncfShellCoupling`](AncfShellCoupling.md) · [`AncfShellCouplingOptions`](AncfShellCouplingOptions.md) · [`createAncfShellCoupling`](createAncfShellCoupling.md) · [`restoreAncfShellCoupling`](restoreAncfShellCoupling.md) · [`snapshotAncfShellCoupling`](snapshotAncfShellCoupling.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/ancf-shell-coupling.ts#L48`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/continuum/ancf-shell-coupling.ts#L48)

<!-- END GENERATED -->
