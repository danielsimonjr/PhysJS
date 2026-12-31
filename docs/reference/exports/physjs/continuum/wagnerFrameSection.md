[PhysJS Reference](../../index.md) / [Continuum](index.md) / wagnerFrameSection

# wagnerFrameSection

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/wagner-frame.ts:314`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/continuum/wagner-frame.ts#L314)

**Usage**

```ts
wagnerFrameSection(s, index, t, sectorialCoordinate)
```

Material section and statically equilibrated resultants at fractional reference distance t. The sectorial coordinate is in square metres.

## Import

```ts
import { wagnerFrameSection } from '@danielsimonjr/physjs';
```

## TypeScript Signatures

```ts
function wagnerFrameSection(s: Model, index: number, t: number, sectorialCoordinate?: number): WagnerSectionResult
```

## See Also

[`createSparseWagnerFrame`](createSparseWagnerFrame.md) · [`createWagnerFrame`](createWagnerFrame.md) · [`setWagnerFrameLoads`](setWagnerFrameLoads.md) · [`solveSparseWagnerFrame`](solveSparseWagnerFrame.md) · [`solveWagnerFrame`](solveWagnerFrame.md) · [`SparseWagnerFrame`](SparseWagnerFrame.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/wagner-frame.ts#L314`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/continuum/wagner-frame.ts#L314)

<!-- END GENERATED -->
