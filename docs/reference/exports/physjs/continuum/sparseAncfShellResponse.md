[PhysJS Reference](../../index.md) / [Continuum](index.md) / sparseAncfShellResponse

# sparseAncfShellResponse

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/ancf-shell.ts:445`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/continuum/ancf-shell.ts#L445)

**Usage**

```ts
sparseAncfShellResponse(s, u?, velocity?)
```

Equivalent sparse response with CSR tangents.

## Import

```ts
import { sparseAncfShellResponse } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function sparseAncfShellResponse(s: SparseAncfShell, u?: Float64Array<ArrayBufferLike>, velocity?: Float64Array<ArrayBufferLike>): { internal: Float64Array<ArrayBufferLike>; strainEnergy: number; materialPower: number; kinetic: number; tangent: CsrMatrix; dampingMatrix: CsrMatrix; }
```

## See Also

[`ancfBrickPoint`](ancfBrickPoint.md) · [`AncfShell`](AncfShell.md) · [`AncfShell3423Node`](AncfShell3423Node.md) · [`AncfShell3423Options`](AncfShell3423Options.md) · [`AncfShell3833Node`](AncfShell3833Node.md) · [`AncfShell3833Options`](AncfShell3833Options.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/ancf-shell.ts#L445`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/continuum/ancf-shell.ts#L445)

<!-- END GENERATED -->
