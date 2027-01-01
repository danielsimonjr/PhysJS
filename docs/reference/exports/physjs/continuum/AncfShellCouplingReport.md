[PhysJS Reference](../../index.md) / [Continuum](index.md) / AncfShellCouplingReport

# AncfShellCouplingReport

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/ancf-shell-coupling.ts:48`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/continuum/ancf-shell-coupling.ts#L48)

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
- Source [`functions/src/continuum/ancf-shell-coupling.ts#L48`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/continuum/ancf-shell-coupling.ts#L48)

<!-- END GENERATED -->
