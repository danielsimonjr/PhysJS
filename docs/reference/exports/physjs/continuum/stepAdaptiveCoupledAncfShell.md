[PhysJS Reference](../../index.md) / [Continuum](index.md) / stepAdaptiveCoupledAncfShell

# stepAdaptiveCoupledAncfShell

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/ancf-shell-impact.ts:178`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/continuum/ancf-shell-impact.ts#L178)

**Usage**

```ts
stepAdaptiveCoupledAncfShell(c, dt, options)
```

Advance a complete interval, subdividing missed sweeps, geometric contact transitions, large depth changes and failed implicit trials. The controller localizes compliant impacts and does not apply a separate restitution impulse.

## Import

```ts
import { stepAdaptiveCoupledAncfShell } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function stepAdaptiveCoupledAncfShell(c: AncfShellCoupling, dt: number, options?: AncfShellImpactOptions): AncfShellImpactReport
```

## See Also

[`AncfShellBodyImpulse`](AncfShellBodyImpulse.md) · [`AncfShellImpactError`](AncfShellImpactError.md) · [`AncfShellImpactEvent`](AncfShellImpactEvent.md) · [`AncfShellImpactOptions`](AncfShellImpactOptions.md) · [`AncfShellImpactReport`](AncfShellImpactReport.md) · [`AncfShellPatchImpulse`](AncfShellPatchImpulse.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/ancf-shell-impact.ts#L178`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/continuum/ancf-shell-impact.ts#L178)

<!-- END GENERATED -->
