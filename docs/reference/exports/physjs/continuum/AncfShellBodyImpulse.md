[PhysJS Reference](../../index.md) / [Continuum](index.md) / AncfShellBodyImpulse

# AncfShellBodyImpulse

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/ancf-shell-impact.ts:56`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/continuum/ancf-shell-impact.ts#L56)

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
- Source [`functions/src/continuum/ancf-shell-impact.ts#L56`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/continuum/ancf-shell-impact.ts#L56)

<!-- END GENERATED -->
