[PhysJS Reference](../../index.md) / [Continuum](index.md) / ShellSlidingPoint

# ShellSlidingPoint

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/shell-sliding.ts:22`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/continuum/shell-sliding.ts#L22)

**Usage**

```ts
interface ShellSlidingPoint
```

Projection and dry friction at a released upper material point.

## Import

```ts
import type { ShellSlidingPoint } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface ShellSlidingPoint
```

## Public Members

<a id="member-panel"></a>
- `readonly panel: number | null` — Current lower panel and its natural coordinates. No panel outside the selected faces.
<a id="member-coordinates"></a>
- `readonly coordinates?: number[]` — *Unverified: no doc comment*
<a id="member-state"></a>
- `readonly state: "open" | "outside" | "slip" | "smooth" | "stick"` — *Unverified: no doc comment*
<a id="member-frictiondissipation"></a>
- `readonly frictionDissipation: number` — Cumulative friction loss per reference area in J/m², including the trial.

## See Also

[`ShellSliding`](ShellSliding.md) · [`AdaptiveMethod`](AdaptiveMethod.md) · [`AdaptiveModel`](AdaptiveModel.md) · [`AdaptiveStepError`](AdaptiveStepError.md) · [`AdaptiveStepOptions`](AdaptiveStepOptions.md) · [`AdaptiveStepReport`](AdaptiveStepReport.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/shell-sliding.ts#L22`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/continuum/shell-sliding.ts#L22)

<!-- END GENERATED -->
