[PhysJS Reference](../../index.md) / [Continuum](index.md) / AncfShellBodyImpulse

# AncfShellBodyImpulse

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/ancf-shell-impact.ts:56`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/continuum/ancf-shell-impact.ts#L56)

**Usage**

```ts
interface AncfShellBodyImpulse
```

> **Unverified:** no doc comment in source.

## Import

```ts
import type { AncfShellBodyImpulse } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface AncfShellBodyImpulse
```

## Public Members

<a id="member-body"></a>
- `body: BodyHandle` — *Unverified: no doc comment*
<a id="member-linear"></a>
- `linear: number[]` — Integral of contact force in world coordinates.
<a id="member-spin"></a>
- `spin: number[]` — Integral of the torque about the instantaneous rigid mass center.
<a id="member-peakforce"></a>
- `peakForce: number` — *Unverified: no doc comment*

## See Also

[`AncfShellImpactError`](AncfShellImpactError.md) · [`AncfShellImpactEvent`](AncfShellImpactEvent.md) · [`AncfShellImpactOptions`](AncfShellImpactOptions.md) · [`AncfShellImpactReport`](AncfShellImpactReport.md) · [`AncfShellPatchImpulse`](AncfShellPatchImpulse.md) · [`stepAdaptiveCoupledAncfShell`](stepAdaptiveCoupledAncfShell.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/ancf-shell-impact.ts#L56`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/continuum/ancf-shell-impact.ts#L56)

<!-- END GENERATED -->
