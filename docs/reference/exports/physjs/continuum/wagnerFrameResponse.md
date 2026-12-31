[PhysJS Reference](../../index.md) / [Continuum](index.md) / wagnerFrameResponse

# wagnerFrameResponse

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/wagner-frame.ts:210`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/continuum/wagner-frame.ts#L210)

**Usage**

```ts
wagnerFrameResponse(s, u)
```

Internal resultants, strain energy and full tangent in world coordinates.

## Import

```ts
import { wagnerFrameResponse } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function wagnerFrameResponse(s: WagnerFrame, u?: Float64Array<ArrayBufferLike>): { tangent: number[][]; internal: Float64Array<ArrayBufferLike>; elastic: number; }
```

## See Also

[`createSparseWagnerFrame`](createSparseWagnerFrame.md) · [`createWagnerFrame`](createWagnerFrame.md) · [`setWagnerFrameLoads`](setWagnerFrameLoads.md) · [`solveSparseWagnerFrame`](solveSparseWagnerFrame.md) · [`solveWagnerFrame`](solveWagnerFrame.md) · [`SparseWagnerFrame`](SparseWagnerFrame.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/wagner-frame.ts#L210`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/continuum/wagner-frame.ts#L210)

<!-- END GENERATED -->
