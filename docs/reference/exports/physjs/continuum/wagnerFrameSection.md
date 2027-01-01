[PhysJS Reference](../../index.md) / [Continuum](index.md) / wagnerFrameSection

# wagnerFrameSection

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/wagner-frame.ts:314`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/continuum/wagner-frame.ts#L314)

**Usage**

```ts
wagnerFrameSection(s, index, t, sectorialCoordinate)
```

Material section and statically equilibrated resultants at fractional reference distance t. The sectorial coordinate is in square metres.

## Import

```ts
import { wagnerFrameSection } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function wagnerFrameSection(s: Model, index: number, t: number, sectorialCoordinate?: number): WagnerSectionResult
```

## See Also

[`createSparseWagnerFrame`](createSparseWagnerFrame.md) · [`createWagnerFrame`](createWagnerFrame.md) · [`setWagnerFrameLoads`](setWagnerFrameLoads.md) · [`solveSparseWagnerFrame`](solveSparseWagnerFrame.md) · [`solveWagnerFrame`](solveWagnerFrame.md) · [`SparseWagnerFrame`](SparseWagnerFrame.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/wagner-frame.ts#L314`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/continuum/wagner-frame.ts#L314)

<!-- END GENERATED -->
