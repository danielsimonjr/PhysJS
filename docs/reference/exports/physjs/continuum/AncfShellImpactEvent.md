[PhysJS Reference](../../index.md) / [Continuum](index.md) / AncfShellImpactEvent

# AncfShellImpactEvent

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/ancf-shell-impact.ts:38`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/continuum/ancf-shell-impact.ts#L38)

**Usage**

```ts
interface AncfShellImpactEvent
```

> **Unverified:** no doc comment in source.

## Import

```ts
import type { AncfShellImpactEvent } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface AncfShellImpactEvent
```

## Public Members

<a id="member-type"></a>
- `type: "begin" | "end"` — *Unverified: no doc comment*
<a id="member-lower"></a>
- `lower: number` — Elapsed seconds bracketing this transition on the accepted trajectory.
<a id="member-upper"></a>
- `upper: number` — *Unverified: no doc comment*
<a id="member-point"></a>
- `point: AncfShellContactPoint` — The active endpoint of the bracket.

## See Also

[`AncfShellBodyImpulse`](AncfShellBodyImpulse.md) · [`AncfShellImpactError`](AncfShellImpactError.md) · [`AncfShellImpactOptions`](AncfShellImpactOptions.md) · [`AncfShellImpactReport`](AncfShellImpactReport.md) · [`AncfShellPatchImpulse`](AncfShellPatchImpulse.md) · [`stepAdaptiveCoupledAncfShell`](stepAdaptiveCoupledAncfShell.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/ancf-shell-impact.ts#L38`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/continuum/ancf-shell-impact.ts#L38)

<!-- END GENERATED -->
