[PhysJS Reference](../../index.md) / [Continuum](index.md) / ShellSphereResponse

# ShellSphereResponse

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/shell-sphere.ts:67`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/continuum/shell-sphere.ts#L67)

**Usage**

```ts
interface ShellSphereResponse
```

> **Unverified:** no doc comment in source.

## Import

```ts
import type { ShellSphereResponse } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface ShellSphereResponse
```

## Public Members

<a id="member-points"></a>
- `points: ShellSpherePoint[]` — *Unverified: no doc comment*
<a id="member-elastic"></a>
- `elastic: number` — Stored normal and tangential energy in J, included in shell elastic energy.
<a id="member-candidates"></a>
- `candidates: number` — Panel pairs passing the box and topology filters.
<a id="member-frictiondissipation"></a>
- `frictionDissipation: number` — Cumulative loss in J including this trial and released stations.
<a id="member-dampingdissipation"></a>
- `dampingDissipation: number` — *Unverified: no doc comment*

## See Also

[`ShellSphere`](ShellSphere.md) · [`ShellSphereContact`](ShellSphereContact.md) · [`ShellSpherePoint`](ShellSpherePoint.md) · [`AdaptiveMethod`](AdaptiveMethod.md) · [`AdaptiveModel`](AdaptiveModel.md) · [`AdaptiveStepError`](AdaptiveStepError.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/shell-sphere.ts#L67`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/continuum/shell-sphere.ts#L67)

<!-- END GENERATED -->
