[PhysJS Reference](../../index.md) / [Continuum](index.md) / tearSoftEdges

# tearSoftEdges

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/soft-cut.ts:48`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/continuum/soft-cut.ts#L48)

**Usage**

```ts
tearSoftEdges(s, indices)
```

Remove selected springs, incident cells and facets, and bending links spanning a split.

## Import

```ts
import { tearSoftEdges } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function tearSoftEdges(s: SoftBody, indices: NumericInput): SoftTear
```

## See Also

[`cutSoftBody`](cutSoftBody.md) · [`softBlade`](softBlade.md) · [`softPieces`](softPieces.md) · [`SoftTear`](SoftTear.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/soft-cut.ts#L48`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/continuum/soft-cut.ts#L48)

<!-- END GENERATED -->
