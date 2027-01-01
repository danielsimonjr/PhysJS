[PhysJS Reference](../../index.md) / [Continuum](index.md) / SparseModeError

# SparseModeError

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** class · **Entry:** `.` · **Source:** [`functions/src/continuum/sparse-modes.ts:38`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/continuum/sparse-modes.ts#L38)

**Usage**

```ts
new SparseModeError(report)
```

Failure of the sparse vibration mode solver.

## Import

```ts
import { SparseModeError } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
class SparseModeError
new SparseModeError(report: SparseModeReport): SparseModeError
```

## Public Members

<a id="member-report"></a>
- `readonly report: SparseModeReport` — *Unverified: no doc comment*
<a id="member-name"></a>
- `name: string` — *Unverified: no doc comment*
<a id="member-message"></a>
- `message: string` — *Unverified: no doc comment*
<a id="member-stack"></a>
- `stack?: string` — *Unverified: no doc comment*
<a id="member-cause"></a>
- `cause?: unknown` — The cause of the error.

## See Also

[`SparseModeOptions`](SparseModeOptions.md) · [`SparseModeReport`](SparseModeReport.md) · [`sparseStructureModes`](sparseStructureModes.md) · [`AdaptiveMethod`](AdaptiveMethod.md) · [`AdaptiveModel`](AdaptiveModel.md) · [`AdaptiveStepError`](AdaptiveStepError.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/sparse-modes.ts#L38`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/continuum/sparse-modes.ts#L38)

<!-- END GENERATED -->
