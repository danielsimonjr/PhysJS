[PhysJS Reference](../../index.md) / [Continuum](index.md) / sparseAncfShellResponse

# sparseAncfShellResponse

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/ancf-shell.ts:445`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/continuum/ancf-shell.ts#L445)

**Usage**

```ts
sparseAncfShellResponse(s, u, velocity)
```

Equivalent sparse response with CSR tangents.

## Import

```ts
import { sparseAncfShellResponse } from '@danielsimonjr/physjs';
```

## TypeScript Signatures

```ts
function sparseAncfShellResponse(s: SparseAncfShell, u?: Float64Array<ArrayBufferLike>, velocity?: Float64Array<ArrayBufferLike>): { tangent: CsrMatrix; dampingMatrix: CsrMatrix; kinetic: number; internal: Float64Array<ArrayBufferLike>; strainEnergy: number; materialPower: number; }
```

## See Also

[`ancfBrickPoint`](ancfBrickPoint.md) · [`AncfShell`](AncfShell.md) · [`AncfShell3423Node`](AncfShell3423Node.md) · [`AncfShell3423Options`](AncfShell3423Options.md) · [`AncfShell3833Node`](AncfShell3833Node.md) · [`AncfShell3833Options`](AncfShell3833Options.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/ancf-shell.ts#L445`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/continuum/ancf-shell.ts#L445)

<!-- END GENERATED -->
