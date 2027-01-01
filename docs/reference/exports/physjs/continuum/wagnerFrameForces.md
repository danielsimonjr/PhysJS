[PhysJS Reference](../../index.md) / [Continuum](index.md) / wagnerFrameForces

# wagnerFrameForces

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/wagner-frame.ts:556`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/continuum/wagner-frame.ts#L556)

**Usage**

```ts
wagnerFrameForces(s)
```

Local end forces including Wagner terms and subtracting distributed loads.

## Import

```ts
import { wagnerFrameForces } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function wagnerFrameForces(s: Model): Float64Array<ArrayBufferLike>[]
```

## See Also

[`createSparseWagnerFrame`](createSparseWagnerFrame.md) · [`createWagnerFrame`](createWagnerFrame.md) · [`setWagnerFrameLoads`](setWagnerFrameLoads.md) · [`solveSparseWagnerFrame`](solveSparseWagnerFrame.md) · [`solveWagnerFrame`](solveWagnerFrame.md) · [`SparseWagnerFrame`](SparseWagnerFrame.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/wagner-frame.ts#L556`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/continuum/wagner-frame.ts#L556)

<!-- END GENERATED -->
