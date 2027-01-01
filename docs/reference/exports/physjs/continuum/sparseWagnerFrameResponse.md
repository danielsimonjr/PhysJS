[PhysJS Reference](../../index.md) / [Continuum](index.md) / sparseWagnerFrameResponse

# sparseWagnerFrameResponse

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/wagner-frame.ts:214`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/continuum/wagner-frame.ts#L214)

**Usage**

```ts
sparseWagnerFrameResponse(s, u)
```

> **Unverified:** no doc comment in source.

## Import

```ts
import { sparseWagnerFrameResponse } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function sparseWagnerFrameResponse(s: SparseWagnerFrame, u?: Float64Array<ArrayBufferLike>): { tangent: CsrMatrix; internal: Float64Array<ArrayBufferLike>; elastic: number; }
```

## See Also

[`createSparseWagnerFrame`](createSparseWagnerFrame.md) · [`createWagnerFrame`](createWagnerFrame.md) · [`setWagnerFrameLoads`](setWagnerFrameLoads.md) · [`solveSparseWagnerFrame`](solveSparseWagnerFrame.md) · [`solveWagnerFrame`](solveWagnerFrame.md) · [`SparseWagnerFrame`](SparseWagnerFrame.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/wagner-frame.ts#L214`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/continuum/wagner-frame.ts#L214)

<!-- END GENERATED -->
