[PhysJS Reference](../../index.md) / [Continuum](index.md) / AncfCableCouplingReport

# AncfCableCouplingReport

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/ancf-coupling.ts:54`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/continuum/ancf-coupling.ts#L54)

**Usage**

```ts
interface AncfCableCouplingReport
```

> **Unverified:** no doc comment in source.

## Import

```ts
import type { AncfCableCouplingReport } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface AncfCableCouplingReport
```

## Public Members

<a id="member-framereactions"></a>
- `frameReactions?: AncfCableLinkReaction[]` — Link reactions on the cable in world axes. Body loads include the opposite reaction, its moment arm, and any bound probe contacts.
<a id="member-iterations"></a>
- `iterations: number` — *Unverified: no doc comment*
<a id="member-forceresidual"></a>
- `forceResidual: number` — Largest force and torque mismatch on dynamic bodies, N and N m.
<a id="member-torqueresidual"></a>
- `torqueResidual: number` — *Unverified: no doc comment*
<a id="member-loads"></a>
- `loads: ShellBodyLoad[]` — One contact resultant per body, including fixed and kinematic bodies.

## See Also

[`AncfCableBinding`](AncfCableBinding.md) · [`AncfCableCoupling`](AncfCableCoupling.md) · [`AncfCableCouplingOptions`](AncfCableCouplingOptions.md) · [`createAncfCableCoupling`](createAncfCableCoupling.md) · [`createAncfCableFrameCoupling`](createAncfCableFrameCoupling.md) · [`stepCoupledAncfCable`](stepCoupledAncfCable.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/ancf-coupling.ts#L54`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/continuum/ancf-coupling.ts#L54)

<!-- END GENERATED -->
