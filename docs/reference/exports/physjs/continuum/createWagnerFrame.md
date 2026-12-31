[PhysJS Reference](../../index.md) / [Continuum](index.md) / createWagnerFrame

# createWagnerFrame

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/wagner-frame.ts:110`](https://github.com/danielsimonjr/PhysJS/blob/main/functions/src/continuum/wagner-frame.ts#L110)

**Usage**

```ts
createWagnerFrame(options)
```

> **Unverified:** no doc comment in source.

## Import

```ts
import { createWagnerFrame } from '@danielsimonjr/physjs';
```

## Details

- Source currently has no JSDoc comment; retained as Unverified per documentation policy.
- Verified from functions/src/continuum/wagner-frame.ts: rejects dense Wagner models with more than 256 nodes by throwing RangeError.

## TypeScript Signatures

```ts
function createWagnerFrame(options: WagnerFrameOptions): WagnerFrame
```

## Examples

### Node Count Guard (Dense Model)

Verified behavior from source: passing more than 256 nodes throws a RangeError.

**In[1]:=**
```ts
import { createWagnerFrame } from '@danielsimonjr/physjs';

createWagnerFrame({ nodes: Array.from({ length: 257 }, () => ({ position: [0, 0, 0] })), elements: [] } as any);
```
**Out[1]=**
```text
RangeError: Expected at most 256 nodes in a dense Wagner model
```

## See Also

[`createSparseWagnerFrame`](createSparseWagnerFrame.md) · [`setWagnerFrameLoads`](setWagnerFrameLoads.md) · [`solveSparseWagnerFrame`](solveSparseWagnerFrame.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/wagner-frame.ts#L110`](https://github.com/danielsimonjr/PhysJS/blob/main/functions/src/continuum/wagner-frame.ts#L110)

<!-- END GENERATED -->
