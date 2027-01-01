[PhysJS Reference](../../index.md) / [Continuum](index.md) / ShellContactResponse

# ShellContactResponse

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/shell-contact.ts:72`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/continuum/shell-contact.ts#L72)

**Usage**

```ts
interface ShellContactResponse
```

> **Unverified:** no doc comment in source.

## Import

```ts
import type { ShellContactResponse } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface ShellContactResponse
```

## Public Members

<a id="member-candidates"></a>
- `candidates: number` — Panel pairs passing the box and topology filters.
<a id="member-elastic"></a>
- `elastic: number` — Stored normal and tangential energy in J, included in shell elastic energy.
<a id="member-frictiondissipation"></a>
- `frictionDissipation: number` — Cumulative loss in J including this trial and released stations.
<a id="member-dampingdissipation"></a>
- `dampingDissipation: number` — *Unverified: no doc comment*
<a id="member-points"></a>
- `points: ShellContactPoint[]` — *Unverified: no doc comment*

## See Also

[`ShellContactPoint`](ShellContactPoint.md) · [`ShellSelfContact`](ShellSelfContact.md) · [`AdaptiveMethod`](AdaptiveMethod.md) · [`AdaptiveModel`](AdaptiveModel.md) · [`AdaptiveStepError`](AdaptiveStepError.md) · [`AdaptiveStepOptions`](AdaptiveStepOptions.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/shell-contact.ts#L72`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/continuum/shell-contact.ts#L72)

<!-- END GENERATED -->
