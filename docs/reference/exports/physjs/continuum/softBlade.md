[PhysJS Reference](../../index.md) / [Continuum](index.md) / softBlade

# softBlade

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/soft-cut.ts:130`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/continuum/soft-cut.ts#L130)

**Usage**

```ts
softBlade(s, blade)
```

Signed distance up to a constant factor and finite segment intersection.

## Import

```ts
import { softBlade } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function softBlade(s: SoftBody, blade: readonly NumericInput[]): { side: (x: number[]) => number; crosses: (x: number[], y: number[], includeTouch?: boolean) => boolean; }
```

## See Also

[`cutSoftBody`](cutSoftBody.md) · [`softPieces`](softPieces.md) · [`SoftTear`](SoftTear.md) · [`tearSoftEdges`](tearSoftEdges.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/soft-cut.ts#L130`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/continuum/soft-cut.ts#L130)

<!-- END GENERATED -->
