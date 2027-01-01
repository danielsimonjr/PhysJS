[PhysJS Reference](../../index.md) / [Continuum](index.md) / AncfShellImpactReport

# AncfShellImpactReport

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/ancf-shell-impact.ts:64`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/continuum/ancf-shell-impact.ts#L64)

**Usage**

```ts
interface AncfShellImpactReport
```

> **Unverified:** no doc comment in source.

## Import

```ts
import type { AncfShellImpactReport } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface AncfShellImpactReport
```

## Public Members

<a id="member-accepted"></a>
- `accepted: number` — *Unverified: no doc comment*
<a id="member-rejected"></a>
- `rejected: number` — *Unverified: no doc comment*
<a id="member-sweepfailures"></a>
- `sweepFailures: number` — Rejected attempts that could not certify swept clearance.
<a id="member-solverfailures"></a>
- `solverFailures: number` — Other failed implicit solves or inadmissible trial states.
<a id="member-steps"></a>
- `steps: number[]` — Accepted substep durations in seconds, in integration order.
<a id="member-events"></a>
- `events: AncfShellImpactEvent[]` — *Unverified: no doc comment*
<a id="member-maxcontacts"></a>
- `maxContacts: number` — Maximum simultaneous active patches, including unbound spheres.
<a id="member-bodies"></a>
- `bodies: AncfShellBodyImpulse[]` — *Unverified: no doc comment*
<a id="member-patches"></a>
- `patches: AncfShellPatchImpulse[]` — *Unverified: no doc comment*
<a id="member-frictionloss"></a>
- `frictionLoss: number` — Integrated shell contact dissipation, in joules.
<a id="member-dampingloss"></a>
- `dampingLoss: number` — *Unverified: no doc comment*
<a id="member-last"></a>
- `last: AncfShellCouplingReport` — Coupled endpoint loads and contacts of the last accepted step only.

## See Also

[`AncfShellBodyImpulse`](AncfShellBodyImpulse.md) · [`AncfShellImpactError`](AncfShellImpactError.md) · [`AncfShellImpactEvent`](AncfShellImpactEvent.md) · [`AncfShellImpactOptions`](AncfShellImpactOptions.md) · [`AncfShellPatchImpulse`](AncfShellPatchImpulse.md) · [`stepAdaptiveCoupledAncfShell`](stepAdaptiveCoupledAncfShell.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/ancf-shell-impact.ts#L64`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/continuum/ancf-shell-impact.ts#L64)

<!-- END GENERATED -->
